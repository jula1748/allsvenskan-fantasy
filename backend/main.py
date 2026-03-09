from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db, SessionLocal, engine
from models import Base, Team, Player, Fixture, Gameweek, TransferPlan
from planner import compute_squad_states, get_difficulty, get_fixture_for_team_gw

app = FastAPI(title="Allsvenskan Fantasy API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

API_BASE = "https://fantasy.allsvenskan.se/api"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}

POSITION_NAMES = {1: "GK", 2: "DEF", 3: "MID", 4: "FWD"}


# ── Helpers ─────────────────────────────────────────────────────────────────

def get_total_teams(db: Session) -> int:
    return db.query(Team).count() or 16


# ── Fixtures ─────────────────────────────────────────────────────────────────

@app.get("/fixtures")
def list_fixtures(gw_from: Optional[int] = None, gw_to: Optional[int] = None, db: Session = Depends(get_db)):
    """
    Return fixtures enriched with difficulty ratings.
    Optionally filter by gameweek range.
    """
    q = db.query(Fixture)
    if gw_from:
        q = q.filter(Fixture.gameweek_id >= gw_from)
    if gw_to:
        q = q.filter(Fixture.gameweek_id <= gw_to)
    fixtures = q.all()

    total_teams = get_total_teams(db)
    result = []
    for f in fixtures:
        home_pos = f.home_team.league_position or 8
        away_pos = f.away_team.league_position or 8
        result.append(
            {
                "id": f.id,
                "gw": f.gameweek_id,
                "home_team": {"id": f.home_team_id, "name": f.home_team.name, "short": f.home_team.short_name},
                "away_team": {"id": f.away_team_id, "name": f.away_team.name, "short": f.away_team.short_name},
                "kickoff_time": f.kickoff_time,
                "finished": f.finished,
                # difficulty from the home team's perspective (home team faces away_team)
                "home_difficulty": get_difficulty(away_pos, total_teams),
                # difficulty from the away team's perspective
                "away_difficulty": get_difficulty(home_pos, total_teams),
            }
        )
    return result


@app.get("/fixture-grid")
def fixture_grid(gw_from: Optional[int] = None, gw_to: Optional[int] = None, db: Session = Depends(get_db)):
    """
    Return a grid structure: teams × gameweeks with opponent + difficulty per cell.
    Used by the FixtureGrid frontend component.
    """
    teams = db.query(Team).order_by(Team.league_position).all()
    total_teams = get_total_teams(db)

    gw_query = db.query(Gameweek).filter(Gameweek.finished == False).order_by(Gameweek.id)
    if gw_from:
        gw_query = gw_query.filter(Gameweek.id >= gw_from)
    if gw_to:
        gw_query = gw_query.filter(Gameweek.id <= gw_to)
    gameweeks = gw_query.all()

    if not gameweeks:
        # Fall back to all gameweeks if none are unfinished
        gw_query = db.query(Gameweek).order_by(Gameweek.id)
        if gw_from:
            gw_query = gw_query.filter(Gameweek.id >= gw_from)
        if gw_to:
            gw_query = gw_query.filter(Gameweek.id <= gw_to)
        gameweeks = gw_query.all()

    grid = []
    for team in teams:
        row = {
            "team_id": team.id,
            "team_name": team.name,
            "team_short": team.short_name,
            "league_position": team.league_position,
            "fixtures": [],
        }
        difficulty_sum = 0
        count = 0
        for gw in gameweeks:
            fix = get_fixture_for_team_gw(db, team.id, gw.id)
            if fix:
                difficulty_sum += {"easy": 1, "medium": 2, "hard": 3}.get(fix["difficulty"], 2)
                count += 1
            row["fixtures"].append(
                {
                    "gw": gw.id,
                    "gw_name": gw.name,
                    "opponent": fix["opponent"] if fix else None,
                    "opponent_id": fix["opponent_id"] if fix else None,
                    "is_home": fix["is_home"] if fix else None,
                    "difficulty": fix["difficulty"] if fix else None,
                }
            )
        row["avg_difficulty"] = round(difficulty_sum / count, 2) if count else None
        grid.append(row)

    return {"gameweeks": [{"id": gw.id, "name": gw.name} for gw in gameweeks], "teams": grid}


# ── Teams ─────────────────────────────────────────────────────────────────────

@app.get("/teams")
def list_teams(db: Session = Depends(get_db)):
    teams = db.query(Team).order_by(Team.name).all()
    return [
        {
            "id": t.id,
            "name": t.name,
            "short_name": t.short_name,
            "strength": t.strength,
            "league_position": t.league_position,
        }
        for t in teams
    ]


# ── Players ───────────────────────────────────────────────────────────────────

@app.get("/players")
def list_players(team_id: Optional[int] = None, position: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(Player)
    if team_id:
        q = q.filter(Player.team_id == team_id)
    if position:
        q = q.filter(Player.element_type == position)
    players = q.order_by(Player.total_points.desc()).all()
    return [
        {
            "id": p.id,
            "name": p.web_name,
            "full_name": f"{p.first_name} {p.second_name}".strip(),
            "team_id": p.team_id,
            "team_short": p.team.short_name if p.team else "",
            "position": POSITION_NAMES.get(p.element_type, "?"),
            "position_id": p.element_type,
            "cost": p.now_cost,
            "cost_display": f"{p.now_cost / 10:.1f}M" if p.now_cost else "?",
            "total_points": p.total_points,
            "form": p.form,
            "selected_by_percent": p.selected_by_percent,
            "status": p.status,
        }
        for p in players
    ]


# ── Squad (from API, not stored locally) ─────────────────────────────────────

@app.get("/squad")
def get_squad(entry_id: int, gw: Optional[int] = None, db: Session = Depends(get_db)):
    """
    Fetch squad from the Allsvenskan Fantasy API for a given entry ID.
    If gw is not specified, uses the current gameweek.
    """
    # Find current GW if not specified
    if gw is None:
        current_gw = db.query(Gameweek).filter(Gameweek.is_current == True).first()
        if not current_gw:
            next_gw = db.query(Gameweek).filter(Gameweek.is_next == True).first()
            current_gw = next_gw
        if not current_gw:
            raise HTTPException(status_code=404, detail="No current gameweek found")
        gw = current_gw.id

    url = f"{API_BASE}/entry/{entry_id}/event/{gw}/picks/"
    try:
        with httpx.Client() as client:
            r = client.get(url, headers=HEADERS, timeout=15)
            r.raise_for_status()
            data = r.json()
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"Fantasy API error: {e}")

    picks = data.get("picks", [])
    player_ids = [p["element"] for p in picks]

    # Enrich with local player data
    total_teams = get_total_teams(db)
    result = []
    for pick in picks:
        pid = pick["element"]
        player = db.get(Player, pid)
        if not player:
            continue
        fixture = get_fixture_for_team_gw(db, player.team_id, gw)
        result.append(
            {
                "id": player.id,
                "name": player.web_name,
                "team_short": player.team.short_name if player.team else "",
                "position": POSITION_NAMES.get(player.element_type, "?"),
                "cost": player.now_cost,
                "multiplier": pick.get("multiplier", 1),
                "is_captain": pick.get("is_captain", False),
                "is_vice_captain": pick.get("is_vice_captain", False),
                "fixture": fixture,
            }
        )
    return {"gw": gw, "entry_id": entry_id, "players": result}


# ── Transfer Plans ─────────────────────────────────────────────────────────────

class TransferPlanCreate(BaseModel):
    name: str
    starting_squad: list[int]
    transfers: list[dict]  # [{gw, sell_id, buy_id}]


class TransferPlanUpdate(BaseModel):
    name: Optional[str] = None
    starting_squad: Optional[list[int]] = None
    transfers: Optional[list[dict]] = None


@app.get("/plans")
def list_plans(db: Session = Depends(get_db)):
    plans = db.query(TransferPlan).all()
    return [{"id": p.id, "name": p.name, "created_at": p.created_at, "updated_at": p.updated_at} for p in plans]


@app.post("/plans", status_code=201)
def create_plan(body: TransferPlanCreate, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc).isoformat()
    plan = TransferPlan(
        name=body.name,
        starting_squad=body.starting_squad,
        transfers=body.transfers,
        created_at=now,
        updated_at=now,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {"id": plan.id, "name": plan.name}


@app.get("/plans/{plan_id}")
def get_plan(plan_id: int, db: Session = Depends(get_db)):
    plan = db.get(TransferPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return {
        "id": plan.id,
        "name": plan.name,
        "starting_squad": plan.starting_squad,
        "transfers": plan.transfers,
        "created_at": plan.created_at,
        "updated_at": plan.updated_at,
    }


@app.put("/plans/{plan_id}")
def update_plan(plan_id: int, body: TransferPlanUpdate, db: Session = Depends(get_db)):
    plan = db.get(TransferPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    if body.name is not None:
        plan.name = body.name
    if body.starting_squad is not None:
        plan.starting_squad = body.starting_squad
    if body.transfers is not None:
        plan.transfers = body.transfers
    plan.updated_at = datetime.now(timezone.utc).isoformat()
    db.commit()
    return {"id": plan.id, "name": plan.name}


@app.delete("/plans/{plan_id}", status_code=204)
def delete_plan(plan_id: int, db: Session = Depends(get_db)):
    plan = db.get(TransferPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    db.delete(plan)
    db.commit()


@app.get("/plans/{plan_id}/simulate")
def simulate_plan(plan_id: int, gw_from: Optional[int] = None, gw_to: Optional[int] = None, db: Session = Depends(get_db)):
    """
    Simulate the squad state for each gameweek in the plan.
    Returns squad per GW with fixture difficulty inline.
    """
    plan = db.get(TransferPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    gw_query = db.query(Gameweek).order_by(Gameweek.id)
    if gw_from:
        gw_query = gw_query.filter(Gameweek.id >= gw_from)
    if gw_to:
        gw_query = gw_query.filter(Gameweek.id <= gw_to)
    gameweeks = [gw.id for gw in gw_query.all()]

    if not gameweeks:
        raise HTTPException(status_code=404, detail="No gameweeks found in range")

    states = compute_squad_states(db, plan.starting_squad or [], plan.transfers or [], gameweeks)
    return {"plan_id": plan_id, "plan_name": plan.name, "states": states}

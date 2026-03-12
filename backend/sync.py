"""
Fetch data from fantasy.allsvenskan.se API and upsert into local SQLite DB.

Usage:
    python sync.py                    # sync all data
    python sync.py --entry-id 12345   # also sync squad for a specific entry ID
"""

import argparse
import sys
import time
import httpx
from sqlalchemy.orm import Session
from database import engine, SessionLocal
from models import Base, Team, Player, Gameweek, Fixture

API_BASE = "https://fantasy.allsvenskan.se/api"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}


def fetch_json(client: httpx.Client, path: str) -> dict | list:
    url = f"{API_BASE}/{path}"
    print(f"  GET {url}")
    r = client.get(url, headers=HEADERS, timeout=30)
    r.raise_for_status()
    return r.json()


def sync_bootstrap(db: Session, data: dict):
    """Sync teams, players, gameweeks from bootstrap-static."""

    # Teams
    for t in data["teams"]:
        team = db.get(Team, t["id"]) or Team(id=t["id"])
        team.name = t["name"]
        team.short_name = t.get("short_name", "")
        team.strength = t.get("strength")
        team.league_position = t.get("position") or None  # 0 means unset
        db.merge(team)

    # Gameweeks
    for e in data["events"]:
        gw = db.get(Gameweek, e["id"]) or Gameweek(id=e["id"])
        gw.name = e["name"]
        gw.is_current = e.get("is_current", False)
        gw.is_next = e.get("is_next", False)
        gw.finished = e.get("finished", False)
        gw.deadline_time = str(e.get("deadline_time", ""))
        db.merge(gw)

    # Players
    for p in data["elements"]:
        player = db.get(Player, p["id"]) or Player(id=p["id"])
        player.web_name = p.get("web_name", "")
        player.first_name = p.get("first_name", "")
        player.second_name = p.get("second_name", "")
        player.team_id = p.get("team")
        player.element_type = p.get("element_type")
        player.now_cost = p.get("now_cost")
        player.status = p.get("status", "a")
        player.total_points = p.get("total_points", 0)
        player.form = str(p.get("form", "0"))
        player.points_per_game = str(p.get("points_per_game", "0"))
        player.selected_by_percent = str(p.get("selected_by_percent", "0"))
        player.minutes = p.get("minutes", 0)
        db.merge(player)

    db.commit()
    print(f"  Synced {len(data['teams'])} teams, {len(data['events'])} gameweeks, {len(data['elements'])} players")


def sync_fixtures(db: Session, fixtures_data: list):
    """Sync fixture list."""
    count = 0
    for f in fixtures_data:
        if f.get("event") is None:
            continue  # fixture not assigned to a GW yet
        fix = db.get(Fixture, f["id"]) or Fixture(id=f["id"])
        fix.gameweek_id = f["event"]
        fix.home_team_id = f["team_h"]
        fix.away_team_id = f["team_a"]
        fix.kickoff_time = str(f.get("kickoff_time", ""))
        fix.finished = f.get("finished", False)
        fix.home_score = f.get("team_h_score")
        fix.away_score = f.get("team_a_score")
        db.merge(fix)
        count += 1
    db.commit()
    print(f"  Synced {count} fixtures")


def compute_league_positions(db: Session):
    """
    Set league_position on teams based on total_points of their players
    as a rough proxy (good enough for v1 difficulty rating).

    In v1 we use team strength from the API (1-5 scale) as the difficulty proxy.
    """
    teams = db.query(Team).all()
    # Sort by strength descending → top strength = hardest opponent
    sorted_teams = sorted(teams, key=lambda t: -(t.strength or 3))
    for pos, team in enumerate(sorted_teams, 1):
        team.league_position = pos
    db.commit()
    print(f"  Set league positions for {len(teams)} teams")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--entry-id", type=int, help="Your fantasy entry ID (visible in the app URL)")
    args = parser.parse_args()

    # Create tables
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        with httpx.Client() as client:
            print("Fetching bootstrap-static...")
            bootstrap = fetch_json(client, "bootstrap-static/")
            sync_bootstrap(db, bootstrap)

            print("Fetching fixtures...")
            fixtures = fetch_json(client, "fixtures/")
            sync_fixtures(db, fixtures)

        print("\nSync complete.")

        if args.entry_id:
            print(f"\nNote: squad sync for entry {args.entry_id} — use /squad?entry_id={args.entry_id} endpoint")

    finally:
        db.close()


if __name__ == "__main__":
    main()

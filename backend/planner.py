"""
Transfer plan logic: given a starting squad + list of transfers,
compute squad state per gameweek.
"""

from typing import Optional
from sqlalchemy.orm import Session
from models import Player, Fixture, Gameweek


POSITION_NAMES = {1: "GK", 2: "DEF", 3: "MID", 4: "FWD"}


def get_difficulty(opponent_position: int, total_teams: int) -> str:
    """Map league position to difficulty label. Position 1 = strongest team."""
    top_third = total_teams // 3
    bottom_third = total_teams - top_third
    if opponent_position <= top_third:
        return "hard"
    elif opponent_position > bottom_third:
        return "easy"
    return "medium"


def get_fixture_for_team_gw(db: Session, team_id: int, gw_id: int) -> Optional[dict]:
    """Return fixture info for a team in a specific gameweek."""
    fixture = (
        db.query(Fixture)
        .filter(
            Fixture.gameweek_id == gw_id,
            (Fixture.home_team_id == team_id) | (Fixture.away_team_id == team_id),
        )
        .first()
    )
    if not fixture:
        return None

    is_home = fixture.home_team_id == team_id
    opponent_team = fixture.away_team if is_home else fixture.home_team
    total_teams = db.query(Player.team_id).distinct().count()  # proxy for team count

    return {
        "fixture_id": fixture.id,
        "opponent": opponent_team.short_name,
        "opponent_id": opponent_team.id,
        "is_home": is_home,
        "difficulty": get_difficulty(opponent_team.league_position or 8, total_teams or 16),
    }


def compute_squad_states(
    db: Session,
    starting_squad: list[int],
    transfers: list[dict],  # [{gw, sell_id, buy_id}]
    gameweeks: list[int],
) -> list[dict]:
    """
    Returns a list of squad states, one per gameweek.
    Each state includes: gw, players (with fixture info).
    """
    squad = list(starting_squad)
    states = []

    # Group transfers by GW
    transfers_by_gw: dict[int, list[dict]] = {}
    for t in transfers:
        gw = t["gw"]
        transfers_by_gw.setdefault(gw, []).append(t)

    for gw_id in gameweeks:
        # Apply transfers for this GW
        for t in transfers_by_gw.get(gw_id, []):
            sell_id = t.get("sell_id")
            buy_id = t.get("buy_id")
            if sell_id and sell_id in squad:
                squad.remove(sell_id)
            if buy_id and buy_id not in squad:
                squad.append(buy_id)

        # Build player details
        players_out = []
        for pid in squad:
            player = db.get(Player, pid)
            if not player:
                continue
            fixture = get_fixture_for_team_gw(db, player.team_id, gw_id)
            players_out.append(
                {
                    "id": player.id,
                    "name": player.web_name,
                    "team_id": player.team_id,
                    "team_short": player.team.short_name if player.team else "",
                    "position": POSITION_NAMES.get(player.element_type, "?"),
                    "cost": player.now_cost,
                    "fixture": fixture,
                }
            )

        states.append({"gw": gw_id, "squad": players_out})

    return states

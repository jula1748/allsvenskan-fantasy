from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from database import Base


class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    short_name = Column(String)
    strength = Column(Integer, default=3)
    league_position = Column(Integer)  # updated manually or from standings
    user_strength = Column(Integer, nullable=True)  # 1 (weakest) to 5 (strongest), user-set

    players = relationship("Player", back_populates="team")
    home_fixtures = relationship("Fixture", foreign_keys="Fixture.home_team_id", back_populates="home_team")
    away_fixtures = relationship("Fixture", foreign_keys="Fixture.away_team_id", back_populates="away_team")


class Player(Base):
    __tablename__ = "players"

    id = Column(Integer, primary_key=True)
    web_name = Column(String, nullable=False)
    first_name = Column(String)
    second_name = Column(String)
    team_id = Column(Integer, ForeignKey("teams.id"))
    element_type = Column(Integer)  # 1=GK, 2=DEF, 3=MID, 4=FWD
    now_cost = Column(Integer)       # tenths of million SEK (e.g. 55 = 5.5M)
    status = Column(String)
    total_points = Column(Integer, default=0)
    form = Column(String)
    points_per_game = Column(String)
    selected_by_percent = Column(String)
    minutes = Column(Integer, default=0)

    team = relationship("Team", back_populates="players")


class Gameweek(Base):
    __tablename__ = "gameweeks"

    id = Column(Integer, primary_key=True)  # GW number
    name = Column(String)
    is_current = Column(Boolean, default=False)
    is_next = Column(Boolean, default=False)
    finished = Column(Boolean, default=False)
    deadline_time = Column(String)

    fixtures = relationship("Fixture", back_populates="gameweek")


class Fixture(Base):
    __tablename__ = "fixtures"

    id = Column(Integer, primary_key=True)
    gameweek_id = Column(Integer, ForeignKey("gameweeks.id"))
    home_team_id = Column(Integer, ForeignKey("teams.id"))
    away_team_id = Column(Integer, ForeignKey("teams.id"))
    kickoff_time = Column(String)
    finished = Column(Boolean, default=False)
    home_score = Column(Integer)
    away_score = Column(Integer)
    home_difficulty_override = Column(Integer, nullable=True)  # 1-5, overrides algorithm
    away_difficulty_override = Column(Integer, nullable=True)
    high_scoring = Column(Boolean, default=False)
    clean_sheet_likely = Column(Boolean, default=False)

    gameweek = relationship("Gameweek", back_populates="fixtures")
    home_team = relationship("Team", foreign_keys=[home_team_id], back_populates="home_fixtures")
    away_team = relationship("Team", foreign_keys=[away_team_id], back_populates="away_fixtures")


class TransferPlan(Base):
    __tablename__ = "transfer_plans"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    starting_squad = Column(JSON)  # list of player IDs
    transfers = Column(JSON)       # list of {gw, sell_id, buy_id}
    created_at = Column(String)
    updated_at = Column(String)

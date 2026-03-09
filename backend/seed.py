"""
Seed the DB with real 2026 Allsvenskan fixture data from allsvenskan.se/matcher.
Use this until the fantasy.allsvenskan.se API opens for the season.

Team strength is a placeholder ranking — replace with actual table once the
season starts (or the fantasy API opens and provides official strength values).

Usage:
    python seed.py
"""

from database import engine, SessionLocal
from models import Base, Team, Player, Gameweek, Fixture

# Real 2026 Allsvenskan teams (from allsvenskan.se GraphQL API, sorted alphabetically)
TEAMS = [
    {"id":  1, "name": "AIK",               "short_name": "AIK"},
    {"id":  2, "name": "BK Häcken",          "short_name": "BKH"},
    {"id":  3, "name": "Degerfors IF",       "short_name": "DEIF"},
    {"id":  4, "name": "Djurgårdens IF",     "short_name": "DIF"},
    {"id":  5, "name": "GAIS",               "short_name": "GAIS"},
    {"id":  6, "name": "IFK Göteborg",       "short_name": "GBG"},
    {"id":  7, "name": "Hammarby",           "short_name": "HAM"},
    {"id":  8, "name": "Halmstads BK",       "short_name": "HBK"},
    {"id":  9, "name": "IF Brommapojkarna",  "short_name": "IFBP"},
    {"id": 10, "name": "IF Elfsborg",        "short_name": "IFE"},
    {"id": 11, "name": "IK Sirius",          "short_name": "IKS"},
    {"id": 12, "name": "Kalmar FF",          "short_name": "KFF"},
    {"id": 13, "name": "Mjällby AIF",        "short_name": "MAIF"},
    {"id": 14, "name": "Malmö FF",           "short_name": "MFF"},
    {"id": 15, "name": "Örgryte IS",         "short_name": "OIS"},
    {"id": 16, "name": "Västerås SK",        "short_name": "VSK"},
]

# Placeholder pre-season strength ranking (1=strongest, 16=weakest).
# Based on 2025 finish + squad quality judgement. Update once the fantasy
# API opens and provides official strength values.
TEAM_STRENGTH = {
    "MFF":  1,  # Malmö FF — perennial title contenders
    "DIF":  2,  # Djurgårdens IF — strong squad
    "HAM":  3,  # Hammarby — consistent top 3
    "IFE":  4,  # IF Elfsborg
    "AIK":  5,
    "GBG":  6,  # IFK Göteborg
    "BKH":  7,  # BK Häcken
    "MAIF": 8,  # Mjällby AIF
    "KFF":  9,  # Kalmar FF
    "IKS": 10,  # IK Sirius
    "HBK": 11,  # Halmstads BK
    "IFBP": 12, # IF Brommapojkarna
    "OIS": 13,  # Örgryte IS — promoted
    "DEIF": 14, # Degerfors IF
    "GAIS": 15, # GAIS — promoted
    "VSK": 16,  # Västerås SK — promoted
}

# Real 2026 fixtures from allsvenskan.se GraphQL (matchesForLeague).
# All 240 matches, rounds 1-30.
FIXTURES = [
    {"id": 6529830, "round":  1, "home_id":  7, "away_id": 13, "kickoff": "2026-04-04T13:00:00.000Z"},
    {"id": 6529835, "round":  1, "home_id":  3, "away_id": 11, "kickoff": "2026-04-04T13:00:00.000Z"},
    {"id": 6529829, "round":  1, "home_id":  1, "away_id":  8, "kickoff": "2026-04-05T12:00:00.000Z"},
    {"id": 6529836, "round":  1, "home_id": 12, "away_id": 16, "kickoff": "2026-04-05T12:00:00.000Z"},
    {"id": 6529832, "round":  1, "home_id": 15, "away_id": 14, "kickoff": "2026-04-05T14:30:00.000Z"},
    {"id": 6529833, "round":  1, "home_id":  2, "away_id":  9, "kickoff": "2026-04-06T12:00:00.000Z"},
    {"id": 6529834, "round":  1, "home_id": 10, "away_id":  6, "kickoff": "2026-04-06T12:00:00.000Z"},
    {"id": 6529831, "round":  1, "home_id":  5, "away_id":  4, "kickoff": "2026-04-06T14:30:00.000Z"},
    {"id": 6529838, "round":  2, "home_id":  6, "away_id":  2, "kickoff": "2026-04-11T13:00:00.000Z"},
    {"id": 6529839, "round":  2, "home_id": 13, "away_id": 15, "kickoff": "2026-04-11T13:00:00.000Z"},
    {"id": 6529843, "round":  2, "home_id": 16, "away_id": 10, "kickoff": "2026-04-11T13:00:00.000Z"},
    {"id": 6529837, "round":  2, "home_id":  4, "away_id": 12, "kickoff": "2026-04-12T12:00:00.000Z"},
    {"id": 6529844, "round":  2, "home_id":  8, "away_id":  3, "kickoff": "2026-04-12T12:00:00.000Z"},
    {"id": 6529840, "round":  2, "home_id": 14, "away_id":  5, "kickoff": "2026-04-12T14:30:00.000Z"},
    {"id": 6529841, "round":  2, "home_id":  9, "away_id":  1, "kickoff": "2026-04-13T17:00:00.000Z"},
    {"id": 6529842, "round":  2, "home_id": 11, "away_id":  7, "kickoff": "2026-04-13T17:00:00.000Z"},
    {"id": 6529846, "round":  3, "home_id":  4, "away_id": 14, "kickoff": "2026-04-17T17:00:00.000Z"},
    {"id": 6529850, "round":  3, "home_id":  3, "away_id": 10, "kickoff": "2026-04-17T17:00:00.000Z"},
    {"id": 6529847, "round":  3, "home_id":  7, "away_id": 15, "kickoff": "2026-04-18T13:00:00.000Z"},
    {"id": 6529849, "round":  3, "home_id": 13, "away_id":  9, "kickoff": "2026-04-18T13:00:00.000Z"},
    {"id": 6529851, "round":  3, "home_id": 11, "away_id": 16, "kickoff": "2026-04-18T13:00:00.000Z"},
    {"id": 6529852, "round":  3, "home_id":  8, "away_id":  6, "kickoff": "2026-04-18T13:00:00.000Z"},
    {"id": 6529845, "round":  3, "home_id":  1, "away_id": 12, "kickoff": "2026-04-19T12:00:00.000Z"},
    {"id": 6529848, "round":  3, "home_id":  2, "away_id":  5, "kickoff": "2026-04-19T14:30:00.000Z"},
    {"id": 6529853, "round":  4, "home_id":  7, "away_id":  8, "kickoff": "2026-04-22T17:00:00.000Z"},
    {"id": 6529855, "round":  4, "home_id": 15, "away_id":  9, "kickoff": "2026-04-22T17:00:00.000Z"},
    {"id": 6529857, "round":  4, "home_id": 10, "away_id":  4, "kickoff": "2026-04-22T17:00:00.000Z"},
    {"id": 6529859, "round":  4, "home_id": 16, "away_id":  2, "kickoff": "2026-04-22T17:00:00.000Z"},
    {"id": 6529854, "round":  4, "home_id":  5, "away_id": 13, "kickoff": "2026-04-23T17:00:00.000Z"},
    {"id": 6529856, "round":  4, "home_id": 14, "away_id": 11, "kickoff": "2026-04-23T17:00:00.000Z"},
    {"id": 6529858, "round":  4, "home_id":  3, "away_id":  1, "kickoff": "2026-04-23T17:00:00.000Z"},
    {"id": 6529860, "round":  4, "home_id": 12, "away_id":  6, "kickoff": "2026-04-23T17:00:00.000Z"},
    {"id": 6529862, "round":  5, "home_id":  4, "away_id":  7, "kickoff": "2026-04-26T12:00:00.000Z"},
    {"id": 6529863, "round":  5, "home_id":  6, "away_id":  5, "kickoff": "2026-04-26T14:30:00.000Z"},
    {"id": 6529867, "round":  5, "home_id":  9, "away_id": 16, "kickoff": "2026-04-26T14:30:00.000Z"},
    {"id": 6529861, "round":  5, "home_id":  1, "away_id": 14, "kickoff": "2026-04-27T17:00:00.000Z"},
    {"id": 6529864, "round":  5, "home_id": 15, "away_id":  3, "kickoff": "2026-04-27T17:00:00.000Z"},
    {"id": 6529865, "round":  5, "home_id":  2, "away_id": 11, "kickoff": "2026-04-27T17:00:00.000Z"},
    {"id": 6529866, "round":  5, "home_id": 13, "away_id":  8, "kickoff": "2026-04-27T17:00:00.000Z"},
    {"id": 6529868, "round":  5, "home_id": 12, "away_id": 10, "kickoff": "2026-04-27T17:00:00.000Z"},
    {"id": 6529874, "round":  6, "home_id":  3, "away_id":  2, "kickoff": "2026-05-02T13:00:00.000Z"},
    {"id": 6529875, "round":  6, "home_id": 11, "away_id": 12, "kickoff": "2026-05-02T13:00:00.000Z"},
    {"id": 6529870, "round":  6, "home_id":  7, "away_id": 16, "kickoff": "2026-05-03T12:00:00.000Z"},
    {"id": 6529872, "round":  6, "home_id": 14, "away_id": 13, "kickoff": "2026-05-03T12:00:00.000Z"},
    {"id": 6529871, "round":  6, "home_id":  5, "away_id": 15, "kickoff": "2026-05-03T14:30:00.000Z"},
    {"id": 6529873, "round":  6, "home_id": 10, "away_id":  1, "kickoff": "2026-05-03T14:30:00.000Z"},
    {"id": 6529869, "round":  6, "home_id":  4, "away_id":  6, "kickoff": "2026-05-04T17:00:00.000Z"},
    {"id": 6529876, "round":  6, "home_id":  8, "away_id":  9, "kickoff": "2026-05-04T17:00:00.000Z"},
    {"id": 6529880, "round":  7, "home_id": 10, "away_id":  9, "kickoff": "2026-05-08T17:00:00.000Z"},
    {"id": 6529881, "round":  7, "home_id":  3, "away_id": 13, "kickoff": "2026-05-09T13:00:00.000Z"},
    {"id": 6529883, "round":  7, "home_id": 16, "away_id":  5, "kickoff": "2026-05-09T13:00:00.000Z"},
    {"id": 6529877, "round":  7, "home_id":  1, "away_id":  4, "kickoff": "2026-05-10T12:00:00.000Z"},
    {"id": 6529884, "round":  7, "home_id": 12, "away_id":  8, "kickoff": "2026-05-10T12:00:00.000Z"},
    {"id": 6529879, "round":  7, "home_id":  2, "away_id": 14, "kickoff": "2026-05-10T14:30:00.000Z"},
    {"id": 6529878, "round":  7, "home_id":  6, "away_id":  7, "kickoff": "2026-05-11T17:00:00.000Z"},
    {"id": 6529882, "round":  7, "home_id": 11, "away_id": 15, "kickoff": "2026-05-11T17:00:00.000Z"},
    {"id": 6529887, "round":  8, "home_id":  5, "away_id":  3, "kickoff": "2026-05-16T13:00:00.000Z"},
    {"id": 6529892, "round":  8, "home_id":  8, "away_id": 10, "kickoff": "2026-05-16T13:00:00.000Z"},
    {"id": 6529886, "round":  8, "home_id":  7, "away_id": 14, "kickoff": "2026-05-17T12:00:00.000Z"},
    {"id": 6529890, "round":  8, "home_id":  9, "away_id": 12, "kickoff": "2026-05-17T12:00:00.000Z"},
    {"id": 6529889, "round":  8, "home_id": 13, "away_id":  2, "kickoff": "2026-05-17T14:30:00.000Z"},
    {"id": 6529885, "round":  8, "home_id":  4, "away_id": 11, "kickoff": "2026-05-18T17:00:00.000Z"},
    {"id": 6529888, "round":  8, "home_id": 15, "away_id":  6, "kickoff": "2026-05-18T17:00:00.000Z"},
    {"id": 6529891, "round":  8, "home_id": 16, "away_id":  1, "kickoff": "2026-05-18T17:00:00.000Z"},
    {"id": 6529944, "round": 15, "home_id":  5, "away_id":  7, "kickoff": "2026-05-20T17:00:00.000Z"},
    {"id": 6529946, "round": 15, "home_id": 10, "away_id": 13, "kickoff": "2026-05-21T17:00:00.000Z"},
    {"id": 6529893, "round":  9, "home_id":  4, "away_id":  9, "kickoff": "2026-05-22T17:00:00.000Z"},
    {"id": 6529899, "round":  9, "home_id": 12, "away_id":  3, "kickoff": "2026-05-23T13:00:00.000Z"},
    {"id": 6529900, "round":  9, "home_id":  8, "away_id": 15, "kickoff": "2026-05-23T13:00:00.000Z"},
    {"id": 6529894, "round":  9, "home_id":  7, "away_id":  1, "kickoff": "2026-05-24T12:00:00.000Z"},
    {"id": 6529898, "round":  9, "home_id": 11, "away_id":  5, "kickoff": "2026-05-24T12:00:00.000Z"},
    {"id": 6529896, "round":  9, "home_id": 14, "away_id": 16, "kickoff": "2026-05-24T14:30:00.000Z"},
    {"id": 6529895, "round":  9, "home_id":  6, "away_id": 13, "kickoff": "2026-05-25T17:00:00.000Z"},
    {"id": 6529897, "round":  9, "home_id": 10, "away_id":  2, "kickoff": "2026-05-25T17:00:00.000Z"},
    {"id": 6529903, "round": 10, "home_id": 15, "away_id": 10, "kickoff": "2026-05-29T17:00:00.000Z"},
    {"id": 6529901, "round": 10, "home_id":  1, "away_id": 11, "kickoff": "2026-05-30T13:00:00.000Z"},
    {"id": 6529902, "round": 10, "home_id":  5, "away_id": 12, "kickoff": "2026-05-30T13:00:00.000Z"},
    {"id": 6529906, "round": 10, "home_id": 14, "away_id":  8, "kickoff": "2026-05-30T13:00:00.000Z"},
    {"id": 6529904, "round": 10, "home_id":  2, "away_id":  7, "kickoff": "2026-05-31T12:00:00.000Z"},
    {"id": 6529907, "round": 10, "home_id":  3, "away_id":  9, "kickoff": "2026-05-31T12:00:00.000Z"},
    {"id": 6529908, "round": 10, "home_id": 16, "away_id":  6, "kickoff": "2026-05-31T12:00:00.000Z"},
    {"id": 6529905, "round": 10, "home_id": 13, "away_id":  4, "kickoff": "2026-05-31T14:30:00.000Z"},
    {"id": 6529909, "round": 11, "home_id":  6, "away_id":  1, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529910, "round": 11, "home_id":  2, "away_id":  4, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529911, "round": 11, "home_id": 10, "away_id":  7, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529912, "round": 11, "home_id":  9, "away_id":  5, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529913, "round": 11, "home_id":  3, "away_id": 14, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529914, "round": 11, "home_id": 11, "away_id": 13, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529915, "round": 11, "home_id": 12, "away_id": 15, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529916, "round": 11, "home_id":  8, "away_id": 16, "kickoff": "2026-07-04T22:00:00.000Z"},
    {"id": 6529917, "round": 12, "home_id":  4, "away_id":  8, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529918, "round": 12, "home_id":  7, "away_id": 12, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529919, "round": 12, "home_id":  5, "away_id": 10, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529920, "round": 12, "home_id": 15, "away_id":  2, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529921, "round": 12, "home_id": 13, "away_id":  1, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529922, "round": 12, "home_id": 14, "away_id":  6, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529923, "round": 12, "home_id":  9, "away_id": 11, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529924, "round": 12, "home_id": 16, "away_id":  3, "kickoff": "2026-07-11T22:00:00.000Z"},
    {"id": 6529925, "round": 13, "home_id":  1, "away_id":  5, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529926, "round": 13, "home_id":  7, "away_id":  3, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529927, "round": 13, "home_id":  6, "away_id":  9, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529928, "round": 13, "home_id": 15, "away_id":  4, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529929, "round": 13, "home_id": 13, "away_id": 16, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529930, "round": 13, "home_id": 10, "away_id": 11, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529931, "round": 13, "home_id": 12, "away_id": 14, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529932, "round": 13, "home_id":  8, "away_id":  2, "kickoff": "2026-07-18T22:00:00.000Z"},
    {"id": 6529933, "round": 14, "home_id":  5, "away_id":  8, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529934, "round": 14, "home_id":  2, "away_id":  1, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529935, "round": 14, "home_id": 14, "away_id": 10, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529936, "round": 14, "home_id":  9, "away_id":  7, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529937, "round": 14, "home_id":  3, "away_id":  4, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529938, "round": 14, "home_id": 11, "away_id":  6, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529939, "round": 14, "home_id": 16, "away_id": 15, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529940, "round": 14, "home_id": 12, "away_id": 13, "kickoff": "2026-07-25T22:00:00.000Z"},
    {"id": 6529941, "round": 15, "home_id":  1, "away_id": 15, "kickoff": "2026-08-01T22:00:00.000Z"},
    {"id": 6529942, "round": 15, "home_id":  4, "away_id": 16, "kickoff": "2026-08-01T22:00:00.000Z"},
    {"id": 6529943, "round": 15, "home_id":  6, "away_id":  3, "kickoff": "2026-08-01T22:00:00.000Z"},
    {"id": 6529945, "round": 15, "home_id":  2, "away_id": 12, "kickoff": "2026-08-01T22:00:00.000Z"},
    {"id": 6529947, "round": 15, "home_id":  9, "away_id": 14, "kickoff": "2026-08-01T22:00:00.000Z"},
    {"id": 6529948, "round": 15, "home_id":  8, "away_id": 11, "kickoff": "2026-08-01T22:00:00.000Z"},
    {"id": 6529949, "round": 16, "home_id":  7, "away_id":  2, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529950, "round": 16, "home_id":  6, "away_id": 12, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529951, "round": 16, "home_id": 15, "away_id":  1, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529952, "round": 16, "home_id": 13, "away_id": 10, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529953, "round": 16, "home_id": 14, "away_id":  3, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529954, "round": 16, "home_id": 11, "away_id":  9, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529955, "round": 16, "home_id": 16, "away_id":  4, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529956, "round": 16, "home_id":  8, "away_id":  5, "kickoff": "2026-08-08T22:00:00.000Z"},
    {"id": 6529957, "round": 17, "home_id":  4, "away_id":  1, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529958, "round": 17, "home_id":  5, "away_id": 14, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529959, "round": 17, "home_id":  2, "away_id":  8, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529960, "round": 17, "home_id": 13, "away_id": 11, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529961, "round": 17, "home_id": 10, "away_id": 16, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529962, "round": 17, "home_id":  9, "away_id": 15, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529963, "round": 17, "home_id":  3, "away_id":  6, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529964, "round": 17, "home_id": 12, "away_id":  7, "kickoff": "2026-08-15T22:00:00.000Z"},
    {"id": 6529965, "round": 18, "home_id":  1, "away_id": 13, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529966, "round": 18, "home_id":  7, "away_id":  5, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529967, "round": 18, "home_id":  6, "away_id": 10, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529968, "round": 18, "home_id": 15, "away_id":  8, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529969, "round": 18, "home_id": 14, "away_id":  4, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529970, "round": 18, "home_id":  9, "away_id":  3, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529971, "round": 18, "home_id": 11, "away_id":  2, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529972, "round": 18, "home_id": 16, "away_id": 12, "kickoff": "2026-08-22T22:00:00.000Z"},
    {"id": 6529973, "round": 19, "home_id":  1, "away_id":  7, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529974, "round": 19, "home_id":  4, "away_id": 13, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529975, "round": 19, "home_id":  6, "away_id": 15, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529976, "round": 19, "home_id":  5, "away_id":  9, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529977, "round": 19, "home_id":  2, "away_id": 16, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529978, "round": 19, "home_id": 10, "away_id":  3, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529979, "round": 19, "home_id": 11, "away_id": 14, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529980, "round": 19, "home_id":  8, "away_id": 12, "kickoff": "2026-08-29T22:00:00.000Z"},
    {"id": 6529981, "round": 20, "home_id":  5, "away_id":  2, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529982, "round": 20, "home_id": 15, "away_id":  7, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529983, "round": 20, "home_id": 13, "away_id":  6, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529984, "round": 20, "home_id": 14, "away_id":  1, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529985, "round": 20, "home_id":  9, "away_id": 10, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529986, "round": 20, "home_id":  3, "away_id":  8, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529987, "round": 20, "home_id": 16, "away_id": 11, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529988, "round": 20, "home_id": 12, "away_id":  4, "kickoff": "2026-09-05T22:00:00.000Z"},
    {"id": 6529989, "round": 21, "home_id":  1, "away_id": 16, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529990, "round": 21, "home_id":  4, "away_id":  5, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529991, "round": 21, "home_id":  7, "away_id":  9, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529992, "round": 21, "home_id":  6, "away_id":  8, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529993, "round": 21, "home_id":  2, "away_id": 13, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529994, "round": 21, "home_id": 14, "away_id": 15, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529995, "round": 21, "home_id": 10, "away_id": 12, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529996, "round": 21, "home_id": 11, "away_id":  3, "kickoff": "2026-09-12T22:00:00.000Z"},
    {"id": 6529997, "round": 22, "home_id":  4, "away_id": 10, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6529998, "round": 22, "home_id": 15, "away_id": 11, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6529999, "round": 22, "home_id": 13, "away_id":  5, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6530000, "round": 22, "home_id":  9, "away_id":  6, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6530001, "round": 22, "home_id":  3, "away_id":  7, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6530002, "round": 22, "home_id": 16, "away_id": 14, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6530003, "round": 22, "home_id": 12, "away_id":  2, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6530004, "round": 22, "home_id":  8, "away_id":  1, "kickoff": "2026-09-19T22:00:00.000Z"},
    {"id": 6530005, "round": 23, "home_id":  1, "away_id":  9, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530006, "round": 23, "home_id":  7, "away_id":  4, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530007, "round": 23, "home_id":  6, "away_id": 16, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530008, "round": 23, "home_id":  5, "away_id": 11, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530009, "round": 23, "home_id":  2, "away_id": 15, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530010, "round": 23, "home_id": 13, "away_id":  3, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530011, "round": 23, "home_id": 14, "away_id": 12, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530012, "round": 23, "home_id": 10, "away_id":  8, "kickoff": "2026-10-10T22:00:00.000Z"},
    {"id": 6530013, "round": 24, "home_id":  1, "away_id":  6, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530014, "round": 24, "home_id": 15, "away_id":  5, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530015, "round": 24, "home_id": 14, "away_id":  2, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530016, "round": 24, "home_id":  9, "away_id":  4, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530017, "round": 24, "home_id":  3, "away_id": 12, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530018, "round": 24, "home_id": 11, "away_id": 10, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530019, "round": 24, "home_id": 16, "away_id": 13, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530020, "round": 24, "home_id":  8, "away_id":  7, "kickoff": "2026-10-17T22:00:00.000Z"},
    {"id": 6530021, "round": 25, "home_id":  4, "away_id": 15, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530022, "round": 25, "home_id":  5, "away_id":  6, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530023, "round": 25, "home_id":  2, "away_id":  3, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530024, "round": 25, "home_id": 13, "away_id":  7, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530025, "round": 25, "home_id": 10, "away_id": 14, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530026, "round": 25, "home_id": 11, "away_id":  1, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530027, "round": 25, "home_id": 16, "away_id":  8, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530028, "round": 25, "home_id": 12, "away_id":  9, "kickoff": "2026-10-24T22:00:00.000Z"},
    {"id": 6530029, "round": 26, "home_id":  1, "away_id": 10, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530030, "round": 26, "home_id":  7, "away_id": 11, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530031, "round": 26, "home_id":  6, "away_id":  4, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530032, "round": 26, "home_id": 15, "away_id": 13, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530033, "round": 26, "home_id":  9, "away_id":  2, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530034, "round": 26, "home_id":  3, "away_id": 16, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530035, "round": 26, "home_id": 12, "away_id":  5, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530036, "round": 26, "home_id":  8, "away_id": 14, "kickoff": "2026-10-27T23:00:00.000Z"},
    {"id": 6530037, "round": 27, "home_id":  4, "away_id":  3, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530038, "round": 27, "home_id":  5, "away_id":  1, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530039, "round": 27, "home_id":  2, "away_id":  6, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530040, "round": 27, "home_id": 13, "away_id": 12, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530041, "round": 27, "home_id": 14, "away_id":  7, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530042, "round": 27, "home_id": 10, "away_id": 15, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530043, "round": 27, "home_id": 11, "away_id":  8, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530044, "round": 27, "home_id": 16, "away_id":  9, "kickoff": "2026-10-31T23:00:00.000Z"},
    {"id": 6530045, "round": 28, "home_id":  1, "away_id":  2, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530046, "round": 28, "home_id":  7, "away_id": 10, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530047, "round": 28, "home_id":  6, "away_id": 14, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530048, "round": 28, "home_id": 15, "away_id": 16, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530049, "round": 28, "home_id":  9, "away_id": 13, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530050, "round": 28, "home_id":  3, "away_id":  5, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530051, "round": 28, "home_id": 12, "away_id": 11, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530052, "round": 28, "home_id":  8, "away_id":  4, "kickoff": "2026-11-07T23:00:00.000Z"},
    {"id": 6530053, "round": 29, "home_id":  1, "away_id":  3, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530054, "round": 29, "home_id":  7, "away_id":  6, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530055, "round": 29, "home_id":  5, "away_id": 16, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530056, "round": 29, "home_id": 15, "away_id": 12, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530057, "round": 29, "home_id":  2, "away_id": 10, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530058, "round": 29, "home_id": 13, "away_id": 14, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530059, "round": 29, "home_id":  9, "away_id":  8, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530060, "round": 29, "home_id": 11, "away_id":  4, "kickoff": "2026-11-21T23:00:00.000Z"},
    {"id": 6530061, "round": 30, "home_id":  4, "away_id":  2, "kickoff": "2026-11-28T23:00:00.000Z"},
    {"id": 6530062, "round": 30, "home_id":  6, "away_id": 11, "kickoff": "2026-11-28T23:00:00.000Z"},
    {"id": 6530063, "round": 30, "home_id": 14, "away_id":  9, "kickoff": "2026-11-28T23:00:00.000Z"},
    {"id": 6530064, "round": 30, "home_id": 10, "away_id":  5, "kickoff": "2026-11-28T23:00:00.000Z"},
    {"id": 6530065, "round": 30, "home_id":  3, "away_id": 15, "kickoff": "2026-11-28T23:00:00.000Z"},
    {"id": 6530066, "round": 30, "home_id": 16, "away_id":  7, "kickoff": "2026-11-28T23:00:00.000Z"},
    {"id": 6530067, "round": 30, "home_id": 12, "away_id":  1, "kickoff": "2026-11-28T23:00:00.000Z"},
    {"id": 6530068, "round": 30, "home_id":  8, "away_id": 13, "kickoff": "2026-11-28T23:00:00.000Z"},
]

# Placeholder players — one per position per top club.
# Replace with real player data once the fantasy API opens.
PLAYERS = [
    # GK
    {"id": 101, "web_name": "Linde",       "first_name": "Andreas", "second_name": "Linde",       "team_id": 14, "element_type": 1, "now_cost": 55},
    {"id": 102, "web_name": "Jonsson",     "first_name": "David",   "second_name": "Jonsson",     "team_id":  4, "element_type": 1, "now_cost": 50},
    # DEF
    {"id": 103, "web_name": "Beijmo",      "first_name": "Tobias",  "second_name": "Beijmo",      "team_id": 14, "element_type": 2, "now_cost": 48},
    {"id": 104, "web_name": "Paulinho",    "first_name": "",        "second_name": "Paulinho",    "team_id":  4, "element_type": 2, "now_cost": 52},
    {"id": 105, "web_name": "Lundqvist",   "first_name": "Jonas",   "second_name": "Lundqvist",   "team_id":  7, "element_type": 2, "now_cost": 47},
    {"id": 106, "web_name": "Holmberg",    "first_name": "Karl",    "second_name": "Holmberg",    "team_id":  1, "element_type": 2, "now_cost": 45},
    # MID
    {"id": 107, "web_name": "Haksabanovic","first_name": "Sead",    "second_name": "Haksabanovic","team_id":  2, "element_type": 3, "now_cost": 65},
    {"id": 108, "web_name": "Khalili",     "first_name": "Isaac",   "second_name": "Khalili",     "team_id":  6, "element_type": 3, "now_cost": 60},
    {"id": 109, "web_name": "Eliasson",    "first_name": "Niclas",  "second_name": "Eliasson",    "team_id": 10, "element_type": 3, "now_cost": 55},
    {"id": 110, "web_name": "Eriksson",    "first_name": "Marcus",  "second_name": "Eriksson",    "team_id":  4, "element_type": 3, "now_cost": 58},
    {"id": 111, "web_name": "Tankovic",    "first_name": "Muamer",  "second_name": "Tankovic",    "team_id":  7, "element_type": 3, "now_cost": 62},
    # FWD
    {"id": 112, "web_name": "Edvardsen",   "first_name": "Flamur",  "second_name": "Edvardsen",   "team_id": 14, "element_type": 4, "now_cost": 78},
    {"id": 113, "web_name": "Baturina",    "first_name": "Elias",   "second_name": "Baturina",    "team_id":  4, "element_type": 4, "now_cost": 75},
    {"id": 114, "web_name": "Islamovic",   "first_name": "Deniz",   "second_name": "Islamovic",   "team_id":  7, "element_type": 4, "now_cost": 72},
    {"id": 115, "web_name": "Berg",        "first_name": "Marcus",  "second_name": "Berg",        "team_id":  6, "element_type": 4, "now_cost": 68},
    {"id": 116, "web_name": "Ingelsson",   "first_name": "Viktor",  "second_name": "Ingelsson",   "team_id": 10, "element_type": 4, "now_cost": 62},
]


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Teams — assign league_position from TEAM_STRENGTH
        short_to_id = {t["short_name"]: t["id"] for t in TEAMS}
        for t in TEAMS:
            team = db.get(Team, t["id"]) or Team(id=t["id"])
            team.name = t["name"]
            team.short_name = t["short_name"]
            team.strength = 16 - TEAM_STRENGTH[t["short_name"]] + 1  # invert: strength 5 = pos 1
            team.league_position = TEAM_STRENGTH[t["short_name"]]
            db.add(team)
        db.commit()

        # Gameweeks
        rounds = sorted(set(f["round"] for f in FIXTURES))
        for r in range(1, 31):
            gw = db.get(Gameweek, r) or Gameweek(id=r)
            gw.name = f"Omgång {r}"
            gw.is_current = (r == 1)
            gw.is_next = (r == 2)
            gw.finished = False
            gw.deadline_time = ""
            db.add(gw)
        db.commit()

        # Fixtures
        for f in FIXTURES:
            fix = db.get(Fixture, f["id"]) or Fixture(id=f["id"])
            fix.gameweek_id = f["round"]
            fix.home_team_id = f["home_id"]
            fix.away_team_id = f["away_id"]
            fix.kickoff_time = f["kickoff"]
            fix.finished = False
            db.add(fix)
        db.commit()

        # Players
        for p in PLAYERS:
            player = db.get(Player, p["id"]) or Player(id=p["id"])
            player.web_name = p["web_name"]
            player.first_name = p["first_name"]
            player.second_name = p["second_name"]
            player.team_id = p["team_id"]
            player.element_type = p["element_type"]
            player.now_cost = p["now_cost"]
            player.status = "a"
            player.total_points = 0
            player.form = "0"
            player.points_per_game = "0"
            player.selected_by_percent = "0"
            player.minutes = 0
            db.add(player)
        db.commit()

        print(f"Seeded {len(TEAMS)} teams, 30 gameweeks, {len(FIXTURES)} fixtures, {len(PLAYERS)} players.")

    finally:
        db.close()


if __name__ == "__main__":
    main()

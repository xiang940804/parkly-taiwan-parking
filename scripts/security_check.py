"""Read-only security checks that never print credentials or password hashes."""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "api"))

from database import Database  # noqa: E402


def load_env(path: Path) -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8-sig").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


load_env(ROOT / ".env.local")
if os.getenv("DATABASE_URL_UNPOOLED"):
    os.environ["DATABASE_URL"] = os.environ["DATABASE_URL_UNPOOLED"]

database = Database()
database.initialize()
with database.pool.connection() as connection:
    managed_columns = connection.execute(
        """SELECT table_name,column_name,data_type
             FROM information_schema.columns
            WHERE table_schema='neon_auth' AND column_name ILIKE '%password%'
            ORDER BY table_name,column_name"""
    ).fetchall()
    duplicate_emails = connection.execute(
        "SELECT count(*)::int AS count FROM app_users WHERE email<>''"
    ).fetchone()["count"]
database.close()

print({
    "managed_password_columns": [dict(row) for row in managed_columns],
    "parkly_duplicate_emails": duplicate_emails,
})

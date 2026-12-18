"""Read-only Parkly Neon smoke test. Never prints connection strings."""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "api"))

for filename in (".env", ".env.local", ".env.neon"):
    path = ROOT / filename
    if not path.exists():
        continue
    for raw in path.read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))

from database import Database  # noqa: E402

database = Database(os.getenv("DATABASE_URL_UNPOOLED") or os.getenv("DATABASE_URL"))
try:
    health = database.health()
    rows = database.nearby_parking(22.6273, 120.3014, 3, "all", 5)
    print({"connected": health.get("connected"), "nearby_count": len(rows)})
    print([(row["name"], round(row["distance"], 2)) for row in rows])
finally:
    database.close()

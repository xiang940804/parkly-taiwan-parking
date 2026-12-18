"""Import Firebase parking snapshots into Neon/PostGIS.

Run after `neon env pull --file .env.neon` or with DATABASE_URL already set.
The import is idempotent and records one sync run for every city.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API_DIR = ROOT / "api"
sys.path.insert(0, str(API_DIR))


def load_env(path: Path) -> None:
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))


load_env(ROOT / ".env")
load_env(ROOT / ".env.neon")
load_env(ROOT / ".env.local")

from database import Database  # noqa: E402


def main() -> None:
    # Schema/import work intentionally uses the direct connection rather than
    # PgBouncer; the deployed Cloud Run API keeps the pooled DATABASE_URL.
    database = Database(os.getenv("DATABASE_URL_UNPOOLED") or os.getenv("DATABASE_URL"))
    if not database.available:
        raise SystemExit("缺少 DATABASE_URL；請先執行 neon env pull --file .env.neon")
    database.initialize()
    data_dir = ROOT / "public" / "data" / "parking"
    imported = 0
    cities = 0
    try:
        for path in sorted(data_dir.glob("*.json")):
            if path.name == "manifest.json":
                continue
            payload = json.loads(path.read_text(encoding="utf-8"))
            records = payload.get("data", []) if isinstance(payload, dict) else []
            run_id = database.start_sync("Firebase snapshot import", path.stem)
            try:
                updated = database.upsert_parking(records, path.stem, "TDX/Firebase snapshot")
                database.finish_sync(run_id, "success", len(records), updated)
                imported += updated
                cities += 1
                print(f"{path.stem}: {updated} records")
            except Exception as error:
                database.finish_sync(run_id, "failed", len(records), 0, str(error))
                raise
        print(f"Imported {imported} parking records from {cities} cities.")
    finally:
        database.close()


if __name__ == "__main__":
    main()

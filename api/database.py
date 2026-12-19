"""Persistent Neon/PostgreSQL storage for Parkly.

The API keeps working without DATABASE_URL.  This makes local frontend work and
the existing Firebase snapshot fallback independent from Neon availability.
"""

from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path

try:
    from psycopg.rows import dict_row
    from psycopg_pool import ConnectionPool
except ImportError:  # Local users that only run the static/Vite app need no DB driver.
    ConnectionPool = None
    dict_row = None


SCHEMA_PATH = Path(__file__).with_name("schema.sql")


class Database:
    def __init__(self, database_url: str | None = None):
        self.database_url = (database_url or os.getenv("DATABASE_URL", "")).strip()
        self.pool = None
        if self.database_url and ConnectionPool:
            self.pool = ConnectionPool(
                conninfo=self.database_url,
                min_size=0,
                max_size=max(1, int(os.getenv("DATABASE_POOL_SIZE", "5"))),
                timeout=10,
                kwargs={"autocommit": True, "row_factory": dict_row},
                open=False,
            )
            self.pool.open(wait=False)

    @property
    def available(self) -> bool:
        return self.pool is not None

    def initialize(self) -> None:
        if not self.available:
            return
        with self.pool.connection() as connection:
            connection.execute(SCHEMA_PATH.read_text(encoding="utf-8"))

    def health(self) -> dict:
        if not self.available:
            return {"configured": False, "connected": False}
        try:
            with self.pool.connection() as connection:
                row = connection.execute(
                    "SELECT current_database() AS database, now() AS checked_at"
                ).fetchone()
            return {"configured": True, "connected": True, "database": row["database"]}
        except Exception as error:
            return {"configured": True, "connected": False, "error": str(error)[:180]}

    def close(self) -> None:
        if self.pool:
            self.pool.close()

    @staticmethod
    def _json(value) -> str:
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

    def upsert_parking(self, records: list[dict], city_code: str, source: str = "TDX") -> int:
        if not self.available or not records:
            return 0
        sql = """
            INSERT INTO parking_places (
                id, source, source_id, parking_type, name, address, city_code,
                latitude, longitude, location, total_spaces, fare_text,
                open_text, raw_data, source_updated_at, synced_at
            ) VALUES (
                %(id)s, %(source)s, %(source_id)s, %(parking_type)s, %(name)s,
                %(address)s, %(city_code)s, %(latitude)s, %(longitude)s,
                ST_SetSRID(ST_MakePoint(%(longitude)s, %(latitude)s), 4326)::geography,
                %(total_spaces)s, %(fare_text)s, %(open_text)s, %(raw_data)s::jsonb,
                %(source_updated_at)s, now()
            )
            ON CONFLICT (id) DO UPDATE SET
                source = EXCLUDED.source,
                parking_type = EXCLUDED.parking_type,
                name = EXCLUDED.name,
                address = EXCLUDED.address,
                city_code = EXCLUDED.city_code,
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                location = EXCLUDED.location,
                total_spaces = COALESCE(EXCLUDED.total_spaces, parking_places.total_spaces),
                fare_text = CASE WHEN EXCLUDED.fare_text <> '' THEN EXCLUDED.fare_text ELSE parking_places.fare_text END,
                open_text = CASE WHEN EXCLUDED.open_text <> '' THEN EXCLUDED.open_text ELSE parking_places.open_text END,
                raw_data = EXCLUDED.raw_data,
                source_updated_at = COALESCE(EXCLUDED.source_updated_at, parking_places.source_updated_at),
                synced_at = now()
        """
        status_sql = """
            INSERT INTO parking_status (place_id, available_spaces, total_spaces, status, collected_at, synced_at)
            VALUES (%s, %s, %s, %s, %s, now())
            ON CONFLICT (place_id) DO UPDATE SET
                available_spaces = EXCLUDED.available_spaces,
                total_spaces = COALESCE(EXCLUDED.total_spaces, parking_status.total_spaces),
                status = EXCLUDED.status,
                collected_at = COALESCE(EXCLUDED.collected_at, parking_status.collected_at),
                synced_at = now()
        """
        history_sql = """
            INSERT INTO parking_status_history (place_id, available_spaces, total_spaces, collected_at)
            SELECT %s, %s, %s, COALESCE(%s, now())
            WHERE NOT EXISTS (
                SELECT 1 FROM parking_status_history
                WHERE place_id=%s
                  AND collected_at > now() - make_interval(mins => %s)
            )
        """
        prepared = []
        statuses = []
        for item in records:
            latitude = _number(item.get("lat"))
            longitude = _number(item.get("lng"))
            if latitude is None or longitude is None or not item.get("id"):
                continue
            item_id = str(item["id"])
            source_name = str(item.get("source") or source)
            prepared.append({
                "id": item_id,
                "source": source_name,
                "source_id": item_id.split("-", 1)[-1],
                "parking_type": str(item.get("type") or "offstreet"),
                "name": str(item.get("name") or "未命名停車資訊"),
                "address": str(item.get("address") or ""),
                "city_code": city_code,
                "latitude": latitude,
                "longitude": longitude,
                "total_spaces": _integer(item.get("total")),
                "fare_text": str(item.get("fare") or ""),
                "open_text": str(item.get("open") or ""),
                "raw_data": self._json(item),
                "source_updated_at": _datetime(item.get("updatedAt")),
            })
            available = _integer(item.get("available"))
            status = "unknown" if available is None else ("available" if available > 0 else "full")
            statuses.append((item_id, available, _integer(item.get("total")), status, _datetime(item.get("updatedAt"))))

        if not prepared:
            return 0
        with self.pool.connection() as connection:
            with connection.transaction():
                with connection.cursor() as cursor:
                    cursor.executemany(sql, prepared)
                    cursor.executemany(status_sql, statuses)
                history_minutes = max(5, int(os.getenv("PARKING_HISTORY_INTERVAL_MINUTES", "30")))
                with connection.cursor() as cursor:
                    cursor.executemany(
                        history_sql,
                        [(*status[0:3], status[4], status[0], history_minutes) for status in statuses],
                    )
        return len(prepared)

    def nearby_parking(self, lat: float, lon: float, radius_km: float, parking_type: str, limit: int = 750) -> list[dict]:
        if not self.available:
            return []
        sql = """
            SELECT p.id, p.name, p.parking_type AS type, p.address,
                   p.latitude AS lat, p.longitude AS lng,
                   s.available_spaces AS available,
                   COALESCE(s.total_spaces, p.total_spaces) AS total,
                   p.fare_text AS fare, p.open_text AS open, p.source,
                   s.collected_at AS updated_at,
                   ST_Distance(
                     p.location,
                     ST_SetSRID(ST_MakePoint(%(lon)s, %(lat)s), 4326)::geography
                   ) / 1000.0 AS distance
              FROM parking_places p
              LEFT JOIN parking_status s ON s.place_id = p.id
             WHERE ST_DWithin(
                     p.location,
                     ST_SetSRID(ST_MakePoint(%(lon)s, %(lat)s), 4326)::geography,
                     %(radius_m)s
                   )
                   AND (%(parking_type)s = 'all' OR p.parking_type = %(parking_type)s)
             ORDER BY p.location <-> ST_SetSRID(ST_MakePoint(%(lon)s, %(lat)s), 4326)::geography
             LIMIT %(limit)s
        """
        params = {
            "lat": lat, "lon": lon, "radius_m": radius_km * 1000,
            "parking_type": parking_type, "limit": limit,
        }
        with self.pool.connection() as connection:
            rows = connection.execute(sql, params).fetchall()
        return [self._public_parking(row) for row in rows]

    @staticmethod
    def _public_parking(row: dict) -> dict:
        fare = row.get("fare") or "依現場公告"
        return {
            "id": row["id"], "name": row["name"], "type": row["type"],
            "address": row.get("address") or "", "lat": float(row["lat"]),
            "lng": float(row["lng"]), "available": row.get("available"),
            "total": row.get("total"), "price": _first_integer(fare), "fare": fare,
            "open": row.get("open") or "依現場公告", "distance": round(float(row["distance"]), 4),
            "source": row.get("source") or "Parkly 資料庫",
            "updatedAt": row["updated_at"].isoformat() if row.get("updated_at") else None,
            "spotLevel": str(row["id"]).startswith("curb-spot-"),
        }

    def start_sync(self, source: str, city_code: str) -> str | None:
        if not self.available:
            return None
        with self.pool.connection() as connection:
            row = connection.execute(
                "INSERT INTO sync_runs (source, city_code, status) VALUES (%s, %s, 'running') RETURNING id",
                (source, city_code),
            ).fetchone()
        return str(row["id"])

    def finish_sync(self, run_id: str | None, status: str, received: int = 0, updated: int = 0, error: str = "") -> None:
        if not self.available or not run_id:
            return
        with self.pool.connection() as connection:
            connection.execute(
                """UPDATE sync_runs SET status=%s, received_count=%s, updated_count=%s,
                   error_message=%s, completed_at=now() WHERE id=%s""",
                (status, received, updated, error[:1000], run_id),
            )

    def ensure_user(self, auth_subject: str, *, display_name: str = "我的 Parkly", email: str = "") -> dict:
        """Mirror only the identity fields the Parkly app needs.

        Neon Auth remains the authority for passwords, sessions and tokens.
        """
        self._require()
        if not auth_subject:
            raise ValueError("登入憑證缺少使用者識別碼")
        with self.pool.connection() as connection:
            row = connection.execute(
                """INSERT INTO app_users (auth_subject, display_name, email)
                   VALUES (%s, %s, '')
                   ON CONFLICT (auth_subject) DO UPDATE SET
                     display_name=EXCLUDED.display_name,
                     email='',
                     updated_at=now()
                   RETURNING id, auth_subject, display_name, email, created_at""",
                (auth_subject, (display_name or "我的 Parkly")[:80]),
            ).fetchone()
        return _serialize(row)

    def list_favorites(self, user_id: str) -> list[dict]:
        return self._list("""
            SELECT f.place_id, f.snapshot, f.created_at,
                   p.name, p.parking_type AS type, p.latitude AS lat, p.longitude AS lng,
                   p.address, p.fare_text AS fare, s.available_spaces AS available, s.total_spaces AS total
            FROM user_favorites f LEFT JOIN parking_places p ON p.id=f.place_id
            LEFT JOIN parking_status s ON s.place_id=f.place_id
            WHERE f.user_id=%s ORDER BY f.created_at DESC
        """, (user_id,))

    def add_favorite(self, user_id: str, parking: dict) -> dict:
        self._require()
        place_id = str(parking.get("id") or "").strip()
        if not place_id:
            raise ValueError("缺少停車資訊 ID")
        with self.pool.connection() as connection:
            row = connection.execute(
                """INSERT INTO user_favorites (user_id, place_id, snapshot)
                   VALUES (%s, %s, %s::jsonb)
                   ON CONFLICT (user_id, place_id) DO UPDATE SET snapshot=EXCLUDED.snapshot
                   RETURNING place_id, snapshot, created_at""",
                (user_id, place_id, self._json(parking)),
            ).fetchone()
        return _serialize(row)

    def remove_favorite(self, user_id: str, place_id: str) -> bool:
        self._require()
        with self.pool.connection() as connection:
            result = connection.execute("DELETE FROM user_favorites WHERE user_id=%s AND place_id=%s", (user_id, place_id))
        return result.rowcount > 0

    def list_saved_places(self, user_id: str) -> list[dict]:
        return self._list(
            """SELECT id, label, latitude, longitude, radius_km, created_at
               FROM saved_places WHERE user_id=%s
                 AND latitude BETWEEN 20.5 AND 26.5
                 AND longitude BETWEEN 118 AND 123
               ORDER BY created_at DESC""",
            (user_id,),
        )

    def add_saved_place(self, user_id: str, payload: dict) -> dict:
        self._require()
        label = str(payload.get("label") or "常用地點").strip()[:80]
        lat, lon = _number(payload.get("lat")), _number(payload.get("lng"))
        if lat is None or lon is None:
            raise ValueError("常用地點缺少座標")
        if not (20.5 <= lat <= 26.5 and 118 <= lon <= 123):
            raise ValueError("常用地點必須位於台灣服務範圍")
        radius = min(2, max(0.3, _number(payload.get("radius")) or 0.5))
        with self.pool.connection() as connection:
            row = connection.execute(
                "INSERT INTO saved_places (user_id,label,latitude,longitude,radius_km) VALUES (%s,%s,%s,%s,%s) RETURNING id,label,latitude,longitude,radius_km,created_at",
                (user_id, label, lat, lon, radius),
            ).fetchone()
        return _serialize(row)

    def remove_saved_place(self, user_id: str, item_id: str) -> bool:
        return self._delete_owned("saved_places", user_id, item_id)

    def list_search_history(self, user_id: str) -> list[dict]:
        return self._list(
            """SELECT id,label,latitude,longitude,radius_km,result_count,searched_at
               FROM search_history WHERE user_id=%s
                 AND latitude BETWEEN 20.5 AND 26.5
                 AND longitude BETWEEN 118 AND 123
               ORDER BY searched_at DESC LIMIT 20""",
            (user_id,),
        )

    def add_search_history(self, user_id: str, payload: dict) -> dict:
        self._require()
        label = str(payload.get("label") or "地圖目前區域").strip()[:100]
        lat, lon = _number(payload.get("lat")), _number(payload.get("lng"))
        if lat is None or lon is None:
            raise ValueError("搜尋紀錄缺少座標")
        if not (20.5 <= lat <= 26.5 and 118 <= lon <= 123):
            raise ValueError("搜尋位置必須位於台灣服務範圍")
        radius = min(2, max(0.3, _number(payload.get("radius")) or 0.5))
        result_count = max(0, min(100000, _integer(payload.get("resultCount")) or 0))
        with self.pool.connection() as connection:
            with connection.transaction():
                connection.execute(
                    """DELETE FROM search_history
                       WHERE user_id=%s AND searched_at < now() - interval '30 days'""",
                    (user_id,),
                )
                recent = connection.execute(
                    """SELECT id FROM search_history
                       WHERE user_id=%s AND abs(latitude-%s) < 0.0005
                         AND abs(longitude-%s) < 0.0005 AND radius_km=%s
                       ORDER BY searched_at DESC LIMIT 1""",
                    (user_id, lat, lon, radius),
                ).fetchone()
                if recent:
                    row = connection.execute(
                        """UPDATE search_history SET label=%s,result_count=%s,searched_at=now()
                           WHERE id=%s RETURNING id,label,latitude,longitude,radius_km,result_count,searched_at""",
                        (label, result_count, recent["id"]),
                    ).fetchone()
                else:
                    row = connection.execute(
                        """INSERT INTO search_history
                           (user_id,label,latitude,longitude,radius_km,result_count)
                           VALUES (%s,%s,%s,%s,%s,%s)
                           RETURNING id,label,latitude,longitude,radius_km,result_count,searched_at""",
                        (user_id, label, lat, lon, radius, result_count),
                    ).fetchone()
                connection.execute(
                    """DELETE FROM search_history WHERE user_id=%s AND id NOT IN
                       (SELECT id FROM search_history WHERE user_id=%s ORDER BY searched_at DESC LIMIT 20)""",
                    (user_id, user_id),
                )
        return _serialize(row)

    def clear_search_history(self, user_id: str) -> int:
        self._require()
        with self.pool.connection() as connection:
            result = connection.execute("DELETE FROM search_history WHERE user_id=%s", (user_id,))
        return result.rowcount

    def parking_insights(self, place_id: str) -> dict | None:
        self._require()
        with self.pool.connection() as connection:
            place = connection.execute(
                """SELECT p.id,p.name,p.parking_type,p.total_spaces,
                          s.available_spaces,s.total_spaces AS status_total,s.collected_at
                   FROM parking_places p LEFT JOIN parking_status s ON s.place_id=p.id
                   WHERE p.id=%s""",
                (place_id,),
            ).fetchone()
            if not place:
                return None
            summary = connection.execute(
                """SELECT count(*)::int AS sample_count,
                          round(avg(available_spaces)::numeric,1) AS average_available,
                          min(available_spaces) AS minimum_available,
                          max(available_spaces) AS maximum_available,
                          max(collected_at) AS last_sample_at
                   FROM parking_status_history
                   WHERE place_id=%s AND available_spaces IS NOT NULL
                     AND collected_at >= now() - interval '7 days'""",
                (place_id,),
            ).fetchone()
            hourly = connection.execute(
                """SELECT extract(hour FROM collected_at)::int AS hour,
                          round(avg(available_spaces)::numeric,1) AS average_available,
                          count(*)::int AS samples
                   FROM parking_status_history
                   WHERE place_id=%s AND available_spaces IS NOT NULL
                     AND collected_at >= now() - interval '30 days'
                   GROUP BY 1 ORDER BY 1""",
                (place_id,),
            ).fetchall()
        current = place.get("available_spaces")
        total = place.get("status_total") or place.get("total_spaces")
        ratio = (float(current) / float(total)) if current is not None and total else None
        sample_count = summary.get("sample_count") or 0
        if ratio is None:
            recommendation = "資料來源尚未提供即時空位，建議抵達前確認現場資訊。"
            level = "unknown"
        elif ratio >= 0.35:
            recommendation = "目前空位相對充足，是較適合前往的時段。"
            level = "good"
        elif ratio > 0:
            recommendation = "目前空位偏少，建議準備附近備選停車位置。"
            level = "limited"
        else:
            recommendation = "目前顯示已滿，建議改選其他停車位置。"
            level = "full"
        return {
            "placeId": place_id,
            "sampleCount": sample_count,
            "averageAvailable": summary.get("average_available"),
            "minimumAvailable": summary.get("minimum_available"),
            "maximumAvailable": summary.get("maximum_available"),
            "lastSampleAt": summary["last_sample_at"].isoformat() if summary.get("last_sample_at") else None,
            "hourly": [_serialize(row) for row in hourly],
            "level": level,
            "recommendation": recommendation,
            "confidence": "high" if sample_count >= 48 else ("medium" if sample_count >= 12 else "low"),
        }

    def list_alerts(self, user_id: str) -> list[dict]:
        return self._list("""
            SELECT a.id, a.place_id, a.min_available, a.enabled, a.created_at, a.last_triggered_at,
                   COALESCE(p.name, a.place_name) AS place_name, s.available_spaces AS available
            FROM availability_alerts a LEFT JOIN parking_places p ON p.id=a.place_id
            LEFT JOIN parking_status s ON s.place_id=a.place_id
            WHERE a.user_id=%s ORDER BY a.created_at DESC
        """, (user_id,))

    def add_alert(self, user_id: str, payload: dict) -> dict:
        self._require()
        place_id = str(payload.get("placeId") or payload.get("id") or "").strip()
        if not place_id:
            raise ValueError("缺少停車資訊 ID")
        minimum = max(1, min(9999, _integer(payload.get("minAvailable")) or 1))
        with self.pool.connection() as connection:
            row = connection.execute(
                """INSERT INTO availability_alerts (user_id,place_id,place_name,min_available)
                   VALUES (%s,%s,%s,%s)
                   ON CONFLICT (user_id,place_id) DO UPDATE SET min_available=EXCLUDED.min_available,enabled=true
                   RETURNING id,place_id,place_name,min_available,enabled,created_at""",
                (user_id, place_id, str(payload.get("name") or "停車資訊")[:160], minimum),
            ).fetchone()
        return _serialize(row)

    def remove_alert(self, user_id: str, item_id: str) -> bool:
        return self._delete_owned("availability_alerts", user_id, item_id)

    def matching_alerts(self, user_id: str) -> list[dict]:
        return self._list("""
            SELECT a.id, a.place_id, COALESCE(p.name,a.place_name) AS place_name,
                   a.min_available, s.available_spaces AS available, s.collected_at
            FROM availability_alerts a JOIN parking_status s ON s.place_id=a.place_id
            LEFT JOIN parking_places p ON p.id=a.place_id
            WHERE a.user_id=%s AND a.enabled=true AND s.available_spaces >= a.min_available
            ORDER BY s.available_spaces DESC
        """, (user_id,))

    def add_report(self, user_id: str, payload: dict) -> dict:
        self._require()
        message = str(payload.get("message") or "").strip()
        if len(message) < 5:
            raise ValueError("回報內容至少需要 5 個字")
        with self.pool.connection() as connection:
            row = connection.execute(
                """INSERT INTO parking_reports (user_id,place_id,category,message)
                   VALUES (%s,%s,%s,%s) RETURNING id,place_id,category,message,status,created_at""",
                (user_id, str(payload.get("placeId") or "") or None, str(payload.get("category") or "other")[:30], message[:1000]),
            ).fetchone()
        return _serialize(row)

    def _list(self, sql: str, params: tuple) -> list[dict]:
        self._require()
        with self.pool.connection() as connection:
            return [_serialize(row) for row in connection.execute(sql, params).fetchall()]

    def _delete_owned(self, table: str, user_id: str, item_id: str) -> bool:
        self._require()
        statements = {
            "saved_places": "DELETE FROM saved_places WHERE user_id=%s AND id=%s",
            "availability_alerts": "DELETE FROM availability_alerts WHERE user_id=%s AND id=%s",
        }
        if table not in statements:
            raise ValueError("不支援的資料表")
        with self.pool.connection() as connection:
            result = connection.execute(statements[table], (user_id, item_id))
        return result.rowcount > 0

    def _require(self) -> None:
        if not self.available:
            raise RuntimeError("Neon 資料庫尚未設定")


def _number(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _integer(value):
    number = _number(value)
    return None if number is None else int(number)


def _datetime(value):
    if not value:
        return None
    if isinstance(value, datetime):
        return value
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None


def _first_integer(text: str):
    import re
    match = re.search(r"\d+", str(text or ""))
    return int(match.group()) if match else None


def _serialize(row):
    if row is None:
        return None
    result = dict(row)
    for key, value in list(result.items()):
        if isinstance(value, (datetime,)):
            result[key] = value.isoformat()
        elif hasattr(value, "hex") and value.__class__.__name__ == "UUID":
            result[key] = str(value)
        elif hasattr(value, "__float__") and value.__class__.__name__ == "Decimal":
            result[key] = float(value)
    if isinstance(result.get("snapshot"), str):
        try:
            result["snapshot"] = json.loads(result["snapshot"])
        except json.JSONDecodeError:
            pass
    return result

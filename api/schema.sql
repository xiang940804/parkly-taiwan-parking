CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS parking_places (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    source_id TEXT NOT NULL,
    parking_type TEXT NOT NULL CHECK (parking_type IN ('offstreet', 'curb')),
    name TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    city_code TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    total_spaces INTEGER,
    fare_text TEXT NOT NULL DEFAULT '',
    open_text TEXT NOT NULL DEFAULT '',
    raw_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    source_updated_at TIMESTAMPTZ,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (source, source_id)
);
CREATE INDEX IF NOT EXISTS parking_places_location_gix ON parking_places USING GIST (location);
CREATE INDEX IF NOT EXISTS parking_places_city_type_idx ON parking_places (city_code, parking_type);

CREATE TABLE IF NOT EXISTS parking_status (
    place_id TEXT PRIMARY KEY REFERENCES parking_places(id) ON DELETE CASCADE,
    available_spaces INTEGER,
    total_spaces INTEGER,
    status TEXT NOT NULL DEFAULT 'unknown',
    collected_at TIMESTAMPTZ,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS parking_status_available_idx ON parking_status (available_spaces) WHERE available_spaces > 0;

CREATE TABLE IF NOT EXISTS parking_status_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    place_id TEXT NOT NULL REFERENCES parking_places(id) ON DELETE CASCADE,
    available_spaces INTEGER,
    total_spaces INTEGER,
    collected_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS parking_history_place_time_idx ON parking_status_history (place_id, collected_at DESC);

CREATE TABLE IF NOT EXISTS sync_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source TEXT NOT NULL,
    city_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'running',
    received_count INTEGER NOT NULL DEFAULT 0,
    updated_count INTEGER NOT NULL DEFAULT 0,
    error_message TEXT NOT NULL DEFAULT '',
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS sync_runs_city_started_idx ON sync_runs (city_code, started_at DESC);

CREATE TABLE IF NOT EXISTS app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_subject TEXT UNIQUE,
    display_name TEXT NOT NULL DEFAULT '我的 Parkly',
    email TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Passwords and canonical email identities remain inside managed Auth.
-- Parkly only keeps the provider subject and display label needed for ownership.
UPDATE app_users SET email='' WHERE email<>'';

CREATE TABLE IF NOT EXISTS user_favorites (
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    place_id TEXT NOT NULL,
    snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, place_id)
);

CREATE TABLE IF NOT EXISTS saved_places (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    radius_km DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS saved_places_user_idx ON saved_places (user_id, created_at DESC);
ALTER TABLE saved_places ALTER COLUMN radius_km SET DEFAULT 0.5;

CREATE TABLE IF NOT EXISTS search_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    radius_km DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    result_count INTEGER NOT NULL DEFAULT 0,
    searched_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS search_history_user_time_idx ON search_history (user_id, searched_at DESC);

CREATE TABLE IF NOT EXISTS availability_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    place_id TEXT NOT NULL,
    place_name TEXT NOT NULL DEFAULT '停車資訊',
    min_available INTEGER NOT NULL DEFAULT 1 CHECK (min_available > 0),
    enabled BOOLEAN NOT NULL DEFAULT true,
    last_triggered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, place_id)
);
CREATE INDEX IF NOT EXISTS alerts_user_enabled_idx ON availability_alerts (user_id, enabled);

CREATE TABLE IF NOT EXISTS parking_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
    place_id TEXT,
    category TEXT NOT NULL DEFAULT 'other',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS reports_status_created_idx ON parking_reports (status, created_at DESC);

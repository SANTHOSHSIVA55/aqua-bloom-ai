-- ============================================================
--  AquaBloom AI – PostgreSQL Database Schema
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------
-- Ponds table
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ponds (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    location    VARCHAR(200),
    latitude    DECIMAL(10, 6),
    longitude   DECIMAL(10, 6),
    area_ha     DECIMAL(6, 2),
    species     VARCHAR(100),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- Sensor / Pond data readings
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pond_data (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pond_id      UUID REFERENCES ponds(id) ON DELETE CASCADE,
    temperature  DECIMAL(5, 2) NOT NULL,
    ph           DECIMAL(4, 2) NOT NULL,
    do           DECIMAL(5, 2) NOT NULL,    -- dissolved oxygen mg/L
    nitrate      DECIMAL(6, 3) NOT NULL,    -- mg/L
    phosphate    DECIMAL(6, 4) NOT NULL,    -- mg/L
    turbidity    DECIMAL(7, 2) NOT NULL,    -- NTU
    salinity     DECIMAL(5, 2) NOT NULL,    -- ppt / ‰
    timestamp    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pond_data_pond_id ON pond_data(pond_id);
CREATE INDEX idx_pond_data_timestamp ON pond_data(timestamp DESC);

-- ------------------------------------------------------------
-- Predictions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS predictions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pond_id           UUID REFERENCES ponds(id) ON DELETE CASCADE,
    pond_data_id      UUID REFERENCES pond_data(id),
    bloom_probability DECIMAL(5, 2) NOT NULL,  -- 0-100
    risk_level        VARCHAR(10) NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
    growth_rate       DECIMAL(5, 3),
    dominant_factor   VARCHAR(200),
    confidence        DECIMAL(5, 2),
    model_version     VARCHAR(50) DEFAULT 'v1',
    recommendations   JSONB,
    forecast_72hr     JSONB,                   -- serialized hourly forecast
    timestamp         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_predictions_pond_id ON predictions(pond_id);
CREATE INDEX idx_predictions_timestamp ON predictions(timestamp DESC);
CREATE INDEX idx_predictions_risk ON predictions(risk_level);

-- ------------------------------------------------------------
-- Alerts
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alerts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pond_id     UUID REFERENCES ponds(id) ON DELETE CASCADE,
    alert_type  VARCHAR(50) NOT NULL,
    level       VARCHAR(10) NOT NULL CHECK (level IN ('low', 'medium', 'high')),
    message     TEXT NOT NULL,
    read        BOOLEAN NOT NULL DEFAULT FALSE,
    resolved    BOOLEAN NOT NULL DEFAULT FALSE,
    timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_pond_id ON alerts(pond_id);
CREATE INDEX idx_alerts_read ON alerts(read);
CREATE INDEX idx_alerts_level ON alerts(level);

-- ------------------------------------------------------------
-- Simulation results
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS simulation_results (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pond_id                  UUID REFERENCES ponds(id) ON DELETE SET NULL,
    input_parameters         JSONB NOT NULL,
    predicted_bloom_risk     DECIMAL(5, 2),
    oxygen_depletion_risk    DECIMAL(5, 2),
    fish_survival_prob       DECIMAL(5, 2),
    ecosystem_health_score   DECIMAL(5, 2),
    scenario_name            VARCHAR(100),
    timestamp                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- Seed demo ponds
-- ------------------------------------------------------------
INSERT INTO ponds (name, location, latitude, longitude, area_ha, species)
VALUES
    ('Pond Alpha-01', 'Samut Prakan, Thailand', 13.756, 100.502, 2.5, 'White Shrimp'),
    ('Pond Beta-02',  'Samut Prakan, Thailand', 13.761, 100.512, 1.8, 'Tilapia'),
    ('Pond Gamma-03', 'Samut Prakan, Thailand', 13.748, 100.495, 3.1, 'Common Carp'),
    ('Pond Delta-04', 'Chachoengsao, Thailand', 13.765, 100.525, 2.0, 'White Shrimp'),
    ('Pond Epsilon-05','Chachoengsao, Thailand',13.742, 100.510, 1.5, 'Asian Sea Bass'),
    ('Pond Zeta-06',  'Chachoengsao, Thailand', 13.753, 100.531, 4.0, 'Tilapia')
ON CONFLICT DO NOTHING;

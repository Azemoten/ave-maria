-- Sessions: per-user conversation state
CREATE TABLE IF NOT EXISTS sessions (
  phone        VARCHAR(20) PRIMARY KEY,
  state        VARCHAR(50) NOT NULL DEFAULT 'GREETING',
  data         JSONB,
  updated_at   TIMESTAMP DEFAULT NOW()
);

-- Services offered by the sauna
CREATE TABLE IF NOT EXISTS services (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  duration_min INTEGER      NOT NULL,
  price        DECIMAL(10, 2) NOT NULL,
  capacity     INTEGER      NOT NULL DEFAULT 1,
  active       BOOLEAN      NOT NULL DEFAULT TRUE
);

-- Time slots (generated per day per service)
CREATE TABLE IF NOT EXISTS slots (
  id           SERIAL PRIMARY KEY,
  date         DATE         NOT NULL,
  start_time   TIME         NOT NULL,
  end_time     TIME         NOT NULL,
  service_id   INTEGER      NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  booked       BOOLEAN      NOT NULL DEFAULT FALSE,
  UNIQUE (date, start_time, service_id)
);

-- Bookings
CREATE TABLE IF NOT EXISTS bookings (
  id           SERIAL PRIMARY KEY,
  phone        VARCHAR(20)  NOT NULL,
  name         VARCHAR(100),
  service_id   INTEGER      NOT NULL REFERENCES services(id),
  slot_id      INTEGER      NOT NULL REFERENCES slots(id),
  status       VARCHAR(20)  NOT NULL DEFAULT 'confirmed',
  created_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_phone  ON bookings(phone);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_slots_date_svc  ON slots(date, service_id);

-- Seed default services — edit prices/durations to match your business
INSERT INTO services (name, duration_min, price, capacity) VALUES
  ('Финская сауна (1–4 чел.)',   60, 8000,  4),
  ('Финская сауна (1–4 чел.)', 120, 14000, 4),
  ('VIP сауна (до 8 чел.)',     60, 15000, 8),
  ('VIP сауна (до 8 чел.)',    120, 25000, 8)
ON CONFLICT DO NOTHING;

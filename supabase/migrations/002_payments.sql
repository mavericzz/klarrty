-- Klarity Payments Schema

ALTER TABLE sessions ADD COLUMN tier_2_paid boolean DEFAULT false;
ALTER TABLE sessions ADD COLUMN tier_3_paid boolean DEFAULT false;

CREATE TABLE payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES sessions(id),
  tier int NOT NULL,
  amount_cents int NOT NULL,
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'pending',
  dodo_payment_id text,
  created_at timestamptz DEFAULT now(),
  confirmed_at timestamptz
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_payments_all" ON payments FOR ALL USING (true) WITH CHECK (true);

-- Klarity MVP Schema

CREATE TABLE sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  referrer_id uuid REFERENCES sessions(id),
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  tier int DEFAULT 1,
  phase_reached int DEFAULT 1,
  trait_vector jsonb DEFAULT '{"authenticity":0,"fear":0,"control":0,"awareness":0,"action":0}',
  answers jsonb DEFAULT '[]',
  profile_unlocked boolean DEFAULT false
);

CREATE TABLE referral_links (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES sessions(id),
  code text UNIQUE NOT NULL,
  clicks int DEFAULT 0,
  conversions int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE profiles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES sessions(id),
  tier int NOT NULL DEFAULT 1,
  title text NOT NULL,
  narrative jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(session_id, tier)
);

-- Permissive RLS for MVP (no auth)
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_sessions_all" ON sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_referrals_all" ON referral_links FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_profiles_all" ON profiles FOR ALL USING (true) WITH CHECK (true);

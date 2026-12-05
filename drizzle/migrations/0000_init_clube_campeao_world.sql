CREATE TABLE public.careers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  legacy_id text UNIQUE,
  legacy_user_id text,
  club_id text NOT NULL,
  club_name text NOT NULL,
  season text NOT NULL DEFAULT '2025',
  "current_date" timestamptz NOT NULL DEFAULT now(),
  balance bigint NOT NULL DEFAULT 0,
  transfer_budget bigint NOT NULL DEFAULT 0,
  data jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX careers_user_idx ON public.careers(user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.careers TO authenticated;
GRANT ALL ON public.careers TO service_role;
ALTER TABLE public.careers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own careers select" ON public.careers FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own careers insert" ON public.careers FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own careers update" ON public.careers FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own careers delete" ON public.careers FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.legacy_users (
  legacy_id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text,
  auth_user_id uuid UNIQUE,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.legacy_users TO service_role;
ALTER TABLE public.legacy_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.claim_legacy_account()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_confirmed timestamptz;
  v_legacy text;
  v_count integer := 0;
BEGIN
  IF v_uid IS NULL THEN RETURN 0; END IF;
  SELECT email, email_confirmed_at INTO v_email, v_confirmed FROM auth.users WHERE id = v_uid;
  IF v_confirmed IS NULL OR v_email IS NULL THEN RETURN 0; END IF;
  SELECT legacy_id INTO v_legacy FROM public.legacy_users
    WHERE lower(email) = lower(v_email) AND (auth_user_id IS NULL OR auth_user_id = v_uid);
  IF v_legacy IS NULL THEN RETURN 0; END IF;
  UPDATE public.legacy_users SET auth_user_id = v_uid, claimed_at = coalesce(claimed_at, now()) WHERE legacy_id = v_legacy;
  UPDATE public.careers SET user_id = v_uid WHERE legacy_user_id = v_legacy AND user_id IS DISTINCT FROM v_uid;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_legacy_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_legacy_account() TO authenticated;

CREATE TABLE public.football_api_cache (
  request_key text PRIMARY KEY,
  payload jsonb,
  fetched_at timestamptz,
  locked_until timestamptz
);
GRANT ALL ON public.football_api_cache TO service_role;
ALTER TABLE public.football_api_cache ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.football_api_budget (
  day date PRIMARY KEY,
  used integer NOT NULL DEFAULT 0,
  blocked_until timestamptz
);
GRANT ALL ON public.football_api_budget TO service_role;
ALTER TABLE public.football_api_budget ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.reserve_football_request(p_key text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer; b timestamptz; l timestamptz;
BEGIN
  PERFORM pg_advisory_xact_lock(741923);
  INSERT INTO public.football_api_budget(day) VALUES ((now() AT TIME ZONE 'UTC')::date) ON CONFLICT DO NOTHING;
  SELECT used, blocked_until INTO n, b FROM public.football_api_budget WHERE day = (now() AT TIME ZONE 'UTC')::date;
  IF n >= 90 OR b > now() THEN RETURN 'quota'; END IF;
  SELECT locked_until INTO l FROM public.football_api_cache WHERE request_key = p_key;
  IF l > now() THEN RETURN 'busy'; END IF;
  INSERT INTO public.football_api_cache(request_key, locked_until) VALUES (p_key, now() + interval '20 seconds')
    ON CONFLICT(request_key) DO UPDATE SET locked_until = excluded.locked_until;
  UPDATE public.football_api_budget SET used = used + 1 WHERE day = (now() AT TIME ZONE 'UTC')::date;
  RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_football_request(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_football_request(text) TO service_role;

CREATE TABLE public.bux_catalog (
  id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('club_unlock','energy_buff','medical_buff','reward','goal')),
  name text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  duration_days integer,
  club_id text,
  active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.bux_catalog TO authenticated;
GRANT ALL ON public.bux_catalog TO service_role;
ALTER TABLE public.bux_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bux catalog read" ON public.bux_catalog FOR SELECT TO authenticated USING (true);

INSERT INTO public.bux_catalog (id, kind, name, amount, duration_days, club_id, active) VALUES
('club_atletico_mg','club_unlock','Desbloquear Atlético-MG',55,NULL,'atletico-mg',true),
('club_bahia','club_unlock','Desbloquear Bahia',35,NULL,'bahia',true),
('club_botafogo','club_unlock','Desbloquear Botafogo',5,NULL,'botafogo',true),
('club_corinthians','club_unlock','Desbloquear Corinthians',20,NULL,'corinthians',true),
('club_coritiba','club_unlock','Desbloquear Coritiba',5,NULL,'coritiba',true),
('club_cruzeiro','club_unlock','Desbloquear Cruzeiro',70,NULL,'cruzeiro',true),
('club_flamengo','club_unlock','Desbloquear Flamengo',100,NULL,'flamengo',true),
('club_fluminense','club_unlock','Desbloquear Fluminense',55,NULL,'fluminense',true),
('club_gremio','club_unlock','Desbloquear Grêmio',5,NULL,'gremio',true),
('club_mirassol','club_unlock','Desbloquear Mirassol',5,NULL,'mirassol',true),
('club_palmeiras','club_unlock','Desbloquear Palmeiras',100,NULL,'palmeiras',true),
('club_bragantino','club_unlock','Desbloquear RB Bragantino',35,NULL,'bragantino',true),
('club_santos','club_unlock','Desbloquear Santos',35,NULL,'santos',true),
('club_sao_paulo','club_unlock','Desbloquear São Paulo',35,NULL,'sao-paulo',true),
('club_vasco','club_unlock','Desbloquear Vasco',20,NULL,'vasco',true),
('club_vitoria','club_unlock','Desbloquear Vitória',5,NULL,'vitoria',true),
('club_athletico_pr','club_unlock','Desbloquear Athletico-PR',20,NULL,'athletico-pr',true),
('energy_basic','energy_buff','Energia básica',10,7,NULL,true),
('energy_pro','energy_buff','Energia profissional',25,14,NULL,true),
('medical_basic','medical_buff','Departamento médico básico',12,14,NULL,true),
('medical_pro','medical_buff','Departamento médico profissional',30,30,NULL,true),
('goal_play_5','goal','Jogar 5 partidas',3,NULL,NULL,true),
('goal_win_10','goal','Ganhar 10 partidas',5,NULL,NULL,true),
('goal_season','goal','Terminar uma temporada',10,NULL,NULL,true),
('goal_cup_win','goal','Vencer uma partida de copa',4,NULL,NULL,true),
('goal_score_10','goal','Marcar 10 gols',3,NULL,NULL,true),
('goal_clean_3','goal','Não sofrer gols em 3 partidas',4,NULL,NULL,true);

CREATE TABLE public.bux_wallets (
  user_id uuid PRIMARY KEY,
  balance bigint NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.bux_wallets TO authenticated;
GRANT ALL ON public.bux_wallets TO service_role;
ALTER TABLE public.bux_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bux own wallet read" ON public.bux_wallets FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.bux_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  idempotency_key text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('grant','purchase')),
  item_id text NOT NULL REFERENCES public.bux_catalog(id),
  amount bigint NOT NULL,
  balance_after bigint NOT NULL CHECK (balance_after >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX bux_transactions_user_idx ON public.bux_transactions(user_id, created_at DESC);
GRANT SELECT ON public.bux_transactions TO authenticated;
GRANT ALL ON public.bux_transactions TO service_role;
ALTER TABLE public.bux_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bux own transactions read" ON public.bux_transactions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.bux_unlocks (
  user_id uuid NOT NULL,
  item_id text NOT NULL REFERENCES public.bux_catalog(id),
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);
GRANT SELECT ON public.bux_unlocks TO authenticated;
GRANT ALL ON public.bux_unlocks TO service_role;
ALTER TABLE public.bux_unlocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bux own unlocks read" ON public.bux_unlocks FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.bux_apply(p_item text, p_key text, p_reward boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item public.bux_catalog;
  v_tx public.bux_transactions;
  v_balance bigint;
  v_delta bigint;
  v_earned bigint;
  v_today text := to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD');
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT * INTO v_item FROM public.bux_catalog WHERE id = p_item AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'unknown_item'; END IF;
  IF (v_item.kind = 'goal') <> p_reward THEN RAISE EXCEPTION 'wrong_operation'; END IF;
  IF p_key IS NULL OR length(p_key) < 8 OR length(p_key) > 120 THEN RAISE EXCEPTION 'invalid_key'; END IF;
  IF p_reward AND p_key <> 'goal:' || p_item || ':' || v_today THEN RAISE EXCEPTION 'invalid_key'; END IF;

  INSERT INTO public.bux_wallets (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT balance INTO v_balance FROM public.bux_wallets WHERE user_id = v_uid FOR UPDATE;

  SELECT * INTO v_tx FROM public.bux_transactions WHERE user_id = v_uid AND idempotency_key = p_key;
  IF FOUND THEN
    IF v_tx.item_id <> p_item THEN RAISE EXCEPTION 'key_reused'; END IF;
    RETURN jsonb_build_object('ok', true, 'duplicate', true, 'balance', v_balance, 'item', p_item);
  END IF;

  v_delta := CASE WHEN p_reward THEN v_item.amount ELSE -v_item.amount END;
  IF v_balance + v_delta < 0 THEN RAISE EXCEPTION 'insufficient_funds'; END IF;

  IF p_reward THEN
    SELECT coalesce(sum(amount), 0) INTO v_earned FROM public.bux_transactions
      WHERE user_id = v_uid AND kind = 'grant'
        AND created_at >= (date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo');
    IF v_earned + v_item.amount > 20 THEN RAISE EXCEPTION 'daily_cap'; END IF;
  END IF;

  IF v_item.kind = 'club_unlock' THEN
    INSERT INTO public.bux_unlocks (user_id, item_id) VALUES (v_uid, p_item) ON CONFLICT DO NOTHING;
    IF NOT FOUND THEN RAISE EXCEPTION 'already_unlocked'; END IF;
  END IF;

  UPDATE public.bux_wallets SET balance = balance + v_delta, updated_at = now() WHERE user_id = v_uid RETURNING balance INTO v_balance;
  INSERT INTO public.bux_transactions (user_id, idempotency_key, kind, item_id, amount, balance_after)
    VALUES (v_uid, p_key, CASE WHEN p_reward THEN 'grant' ELSE 'purchase' END, p_item, v_delta, v_balance);
  RETURN jsonb_build_object('ok', true, 'duplicate', false, 'balance', v_balance, 'item', p_item);
END;
$$;

CREATE OR REPLACE FUNCTION public.bux_purchase(p_item text, p_key text) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$ SELECT public.bux_apply(p_item, p_key, false) $$;
CREATE OR REPLACE FUNCTION public.bux_claim_reward(p_item text, p_key text) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$ SELECT public.bux_apply(p_item, p_key, true) $$;

REVOKE ALL ON FUNCTION public.bux_apply(text, text, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.bux_purchase(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bux_claim_reward(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bux_purchase(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bux_claim_reward(text, text) TO authenticated;
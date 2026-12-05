-- Align the live Bux catalog with the current Brasileirão Série A clubs.
-- The three lowest-rated clubs are the free starter choices; paid clubs range from 5 to 100 Bux.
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
('club_athletico_pr','club_unlock','Desbloquear Athletico-PR',20,NULL,'athletico-pr',true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, amount = EXCLUDED.amount, club_id = EXCLUDED.club_id, active = true;

-- Retire obsolete catalog entries without deleting historic unlocks or transactions.
UPDATE public.bux_catalog
SET active = false
WHERE kind = 'club_unlock'
  AND club_id NOT IN ('atletico-mg','bahia','botafogo','corinthians','coritiba','cruzeiro','flamengo','fluminense','gremio','mirassol','palmeiras','bragantino','santos','sao-paulo','vasco','vitoria','athletico-pr');

-- Owner privileges are stored in Supabase app_metadata (not user-editable metadata).
CREATE OR REPLACE FUNCTION public.bux_is_owner()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(
    (u.raw_app_meta_data->>'role' = 'owner')
    OR (u.raw_app_meta_data->>'is_owner' = 'true'),
    false
  )
  FROM auth.users u
  WHERE u.id = auth.uid()
$$;
REVOKE ALL ON FUNCTION public.bux_is_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bux_is_owner() TO authenticated;

-- One atomic read prevents partial wallet loads when multiple PostgREST requests race/fail.
CREATE OR REPLACE FUNCTION public.bux_account_snapshot()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today text := to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD');
  v_balance bigint;
  v_owner boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  v_owner := public.bux_is_owner();
  INSERT INTO public.bux_wallets(user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  IF v_owner THEN
    UPDATE public.bux_wallets SET balance = 9999999999, updated_at = now() WHERE user_id = v_uid;
  END IF;
  SELECT balance INTO v_balance FROM public.bux_wallets WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'balance', v_balance,
    'unlocked', coalesce((SELECT jsonb_agg(item_id ORDER BY item_id) FROM public.bux_unlocks WHERE user_id = v_uid), '[]'::jsonb),
    'claimedToday', coalesce((SELECT jsonb_agg(item_id ORDER BY item_id) FROM public.bux_transactions
      WHERE user_id = v_uid AND kind = 'grant' AND idempotency_key LIKE 'goal:%:' || v_today), '[]'::jsonb),
    'earnedToday', coalesce((SELECT sum(amount) FROM public.bux_transactions
      WHERE user_id = v_uid AND kind = 'grant'
      AND created_at >= ((now() AT TIME ZONE 'America/Sao_Paulo')::date::timestamp AT TIME ZONE 'America/Sao_Paulo')), 0),
    'recent', coalesce((SELECT jsonb_agg(jsonb_build_object(
      'key', idempotency_key, 'kind', kind, 'item', item_id, 'amount', amount,
      'balanceAfter', balance_after, 'day', to_char(created_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD')
    ) ORDER BY created_at DESC) FROM (
      SELECT * FROM public.bux_transactions WHERE user_id = v_uid ORDER BY created_at DESC LIMIT 15
    ) recent_rows), '[]'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.bux_account_snapshot() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bux_account_snapshot() TO authenticated;

-- Owner purchases remain free server-side; the client cannot grant itself owner status.
CREATE OR REPLACE FUNCTION public.bux_purchase(p_item text, p_key text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.bux_is_owner() THEN
    INSERT INTO public.bux_wallets(user_id, balance) VALUES (auth.uid(), 9999999999)
    ON CONFLICT (user_id) DO UPDATE SET balance = 9999999999, updated_at = now();
  END IF;
  RETURN public.bux_apply(p_item, p_key, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.bux_claim_reward(p_item text, p_key text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.bux_is_owner() THEN
    INSERT INTO public.bux_wallets(user_id, balance) VALUES (auth.uid(), 9999999999)
    ON CONFLICT (user_id) DO UPDATE SET balance = 9999999999, updated_at = now();
  END IF;
  RETURN public.bux_apply(p_item, p_key, true);
END;
$$;
REVOKE ALL ON FUNCTION public.bux_purchase(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bux_claim_reward(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bux_purchase(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bux_claim_reward(text, text) TO authenticated;

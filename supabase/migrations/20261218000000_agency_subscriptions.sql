-- Apply before enabling paid Agency Pro checkout. One checkout reservation per account.
CREATE TABLE IF NOT EXISTS public.agency_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  subscription_id text UNIQUE,
  plan_id text NOT NULL,
  checkout_url text,
  status text NOT NULL DEFAULT 'creating',
  paid_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.agency_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.agency_subscriptions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agency_subscriptions TO service_role;

CREATE OR REPLACE FUNCTION public.grant_agency_period(p_user uuid, p_subscription text, p_start timestamptz, p_end timestamptz)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_end<=now() THEN RETURN true; END IF;
  UPDATE agency_subscriptions SET paid_until = greatest(coalesce(paid_until,p_end),p_end), status=CASE WHEN status='cancellation_requested' THEN status ELSE 'paid' END
    WHERE user_id=p_user AND subscription_id=p_subscription AND p_end>p_start AND p_end>now();
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE users SET plan='pro', plan_started_at=p_start, plan_expires_at=p_end
    WHERE id=p_user AND (plan_expires_at IS NULL OR plan_expires_at<p_end);
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_agency_period(uuid,text,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.grant_agency_period(uuid,text,timestamptz,timestamptz) TO service_role;

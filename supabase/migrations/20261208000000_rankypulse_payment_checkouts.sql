create table public.billing_checkouts (
  id uuid primary key,
  user_id uuid not null references public.users(id),
  plan text not null check (plan in ('starter', 'pro')),
  amount integer not null check (amount > 0),
  currency text not null check (currency in ('INR', 'USD')),
  access_days integer not null check (access_days > 0),
  provider_link_id text unique,
  payment_id text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.billing_checkouts enable row level security;
revoke all on public.billing_checkouts from public, anon, authenticated;
grant select, insert, update on public.billing_checkouts to service_role;

create function public.apply_rankypulse_payment(
  p_checkout uuid, p_link text, p_payment text, p_amount integer, p_currency text
) returns text
language plpgsql
set search_path = ''
as $$
declare
  checkout public.billing_checkouts%rowtype;
  paid_time timestamptz := now();
begin
  select * into checkout from public.billing_checkouts where id = p_checkout for update;
  if not found then return 'unknown_checkout'; end if;

  if checkout.provider_link_id is distinct from p_link or
     checkout.amount is distinct from p_amount or checkout.currency is distinct from p_currency then
    return 'mismatch';
  end if;
  if checkout.payment_id is not null then
    if checkout.payment_id = p_payment then return 'duplicate'; end if;
    return 'mismatch';
  end if;

  update public.billing_checkouts set payment_id = p_payment, paid_at = paid_time where id = p_checkout;
  update public.users
    set plan = checkout.plan,
        plan_started_at = paid_time,
        plan_expires_at = paid_time + checkout.access_days * interval '1 day',
        razorpay_payment_id = p_payment
    where id = checkout.user_id;
  return 'applied';
exception when unique_violation then
  return 'mismatch';
end;
$$;

revoke all on function public.apply_rankypulse_payment(uuid, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.apply_rankypulse_payment(uuid, text, text, integer, text) to service_role;


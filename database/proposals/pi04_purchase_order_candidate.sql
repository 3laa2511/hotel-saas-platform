-- PI-04 persistence candidate. NOT a numbered migration; do not deploy.
-- Private storage only. Authoritative requisition/item foreign keys and
-- transactional session-aware RPCs await PI-01/03/05/06 contract agreement.
begin;
create table hotel_private.pi04_rfqs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  property_id uuid not null,
  requisition_id uuid not null,
  requisition_version integer not null check (requisition_version > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null check (status in ('draft','open','closed','cancelled')),
  version integer not null check (version > 0),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  unique (company_id,property_id,id,currency),
  unique (company_id,property_id,requisition_id),
  foreign key (company_id,property_id) references public.hotel_properties(company_id,id),
  foreign key (company_id,created_by) references public.hotel_memberships(company_id,user_id)
);
create table hotel_private.pi04_quotes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  property_id uuid not null,
  rfq_id uuid not null,
  supplier_id uuid not null,
  currency text not null,
  policy_version text not null check (length(policy_version) between 1 and 160),
  valid_until date not null check (isfinite(valid_until)),
  payment_terms text not null check (length(btrim(payment_terms)) between 1 and 1000),
  delivery_terms text not null check (length(btrim(delivery_terms)) between 1 and 1000),
  quality_evidence text not null check (length(btrim(quality_evidence)) between 1 and 1000),
  quality_score integer not null check (quality_score between 0 and 100),
  delivery_days integer not null check (delivery_days between 0 and 3650),
  delivery_minor bigint not null check (delivery_minor >= 0),
  delivery_tax_bps integer not null check (delivery_tax_bps between 0 and 10000),
  recorded_by uuid not null,
  recorded_at timestamptz not null default now(),
  unique (company_id,property_id,rfq_id,id,currency),
  unique (company_id,property_id,rfq_id,supplier_id),
  foreign key (company_id,property_id,rfq_id,currency)
    references hotel_private.pi04_rfqs(company_id,property_id,id,currency),
  foreign key (company_id,supplier_id) references hotel_private.supplier_master(company_id,id),
  foreign key (company_id,recorded_by) references public.hotel_memberships(company_id,user_id)
);
create table hotel_private.pi04_quote_lines (
  company_id uuid not null,
  property_id uuid not null,
  rfq_id uuid not null,
  quote_id uuid not null,
  currency text not null,
  requisition_line_id uuid not null,
  item_id uuid not null,
  unit_id uuid not null,
  quantity_micros bigint not null check (quantity_micros > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  discount_bps integer not null check (discount_bps between 0 and 10000),
  tax_bps integer not null check (tax_bps between 0 and 10000),
  primary key (quote_id,requisition_line_id),
  foreign key (company_id,property_id,rfq_id,quote_id,currency)
    references hotel_private.pi04_quotes(company_id,property_id,rfq_id,id,currency)
);
create table hotel_private.pi04_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  property_id uuid not null,
  rfq_id uuid not null,
  quote_id uuid not null,
  currency text not null,
  commitment_id uuid not null,
  version integer not null check (version > 0),
  total_minor bigint not null check (total_minor >= 0),
  status text not null check (status in ('draft','issued','cancelled')),
  selected_by uuid not null,
  authorized_by uuid not null,
  selection_reason text not null check (length(btrim(selection_reason)) between 1 and 500),
  issued_at timestamptz,
  check (selected_by <> authorized_by),
  check (status <> 'issued' or issued_at is not null),
  unique (company_id,property_id,id),
  unique (company_id,property_id,rfq_id),
  unique (company_id,commitment_id),
  foreign key (company_id,property_id,rfq_id,quote_id,currency)
    references hotel_private.pi04_quotes(company_id,property_id,rfq_id,id,currency),
  foreign key (company_id,selected_by) references public.hotel_memberships(company_id,user_id),
  foreign key (company_id,authorized_by) references public.hotel_memberships(company_id,user_id)
);
create table hotel_private.pi04_order_events (
  company_id uuid not null,
  property_id uuid not null,
  order_id uuid not null,
  version integer not null check (version > 0),
  request_id uuid not null,
  actor_id uuid not null,
  action text not null check (action in ('authorize','issue','amend','cancel')),
  reason text not null check (length(btrim(reason)) between 1 and 500),
  before_snapshot jsonb,
  after_snapshot jsonb not null,
  occurred_at timestamptz not null default now(),
  primary key (order_id,version),
  unique (company_id,request_id),
  foreign key (company_id,property_id,order_id)
    references hotel_private.pi04_orders(company_id,property_id,id),
  foreign key (company_id,actor_id) references public.hotel_memberships(company_id,user_id)
);
alter table hotel_private.pi04_rfqs enable row level security;
alter table hotel_private.pi04_quotes enable row level security;
alter table hotel_private.pi04_quote_lines enable row level security;
alter table hotel_private.pi04_orders enable row level security;
alter table hotel_private.pi04_order_events enable row level security;
revoke all on hotel_private.pi04_rfqs,hotel_private.pi04_quotes,
  hotel_private.pi04_quote_lines,hotel_private.pi04_orders,
  hotel_private.pi04_order_events from public,anon,authenticated;

-- SQL arithmetic cross-check. Policy validation belongs in the eventual
-- transactional RPC. Numeric intermediates avoid bigint multiplication overflow.
create function hotel_private.pi04_line_price(q bigint,u bigint,d integer,t integer)
returns table(gross_minor bigint,discount_minor bigint,net_minor bigint,tax_minor bigint,total_minor bigint)
language plpgsql immutable security invoker set search_path='' as $$
declare g numeric; a numeric; n numeric; v numeric;
begin
  if q is null or u is null or d is null or t is null or q<=0 or u<0
    or d not between 0 and 10000 or t not between 0 and 10000
  then raise exception 'invalid_price' using errcode='22023'; end if;
  g := round(q::numeric*u::numeric/1000000);
  a := round(g*d::numeric/10000);
  n := g-a;
  v := round(n*t::numeric/10000);
  return query select g::bigint,a::bigint,n::bigint,v::bigint,(n+v)::bigint;
end $$;
revoke all on function hotel_private.pi04_line_price(bigint,bigint,integer,integer)
  from public,anon,authenticated;
commit;

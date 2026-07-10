-- ============================================================================
-- nimbuscrm — initial schema
-- Run this once in the Supabase SQL Editor (Project → SQL Editor → New query).
-- ============================================================================

-- ============================================================================
-- 1. TABLES (all created first so later policies/functions can reference any
--    of them regardless of declaration order)
-- ============================================================================

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My Company',
  logo_url text,
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  website text not null default '',
  currency text not null default 'USD',
  monthly_target numeric not null default 2000,
  invite_code text not null unique default substr(md5(random()::text), 1, 8),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  email text not null default '',
  role_title text not null default '',
  avatar_color text not null default '#ff5a1f',
  country text not null default 'United States',
  region_state text not null default 'California',
  timezone text not null default '(GMT-08:00) Pacific',
  time_format text not null default '12h' check (time_format in ('12h', '24h')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  company text not null,
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  country text,
  region text check (region in ('NA', 'APAC', 'EMEA', 'LATAM')),
  industry text,
  size integer,
  website text,
  systems_used text,
  health text check (health in ('healthy', 'neutral', 'at_risk', 'churn_risk')),
  partner_id uuid,
  owner_id uuid references auth.users(id),
  tags text[] not null default '{}',
  notes jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  type text not null check (type in ('system_integrator', 'reseller', 'technology', 'referral', 'other')),
  specialization text,
  country text,
  region text check (region in ('NA', 'APAC', 'EMEA', 'LATAM')),
  website text,
  tier text check (tier in ('gold', 'silver', 'bronze')),
  notes jsonb not null default '[]',
  created_at timestamptz not null default now()
);

alter table public.customers
  add constraint customers_partner_id_fkey foreign key (partner_id) references public.partners(id) on delete set null;

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  partner_id uuid references public.partners(id) on delete cascade,
  name text not null,
  role text not null default '',
  email text not null default '',
  phone text not null default '',
  stakeholder_type text check (stakeholder_type in ('champion', 'decision_maker', 'point_of_contact', 'influencer')),
  last_activity_at timestamptz,
  created_at timestamptz not null default now(),
  constraint contacts_exactly_one_parent check (
    (customer_id is not null and partner_id is null) or
    (customer_id is null and partner_id is not null)
  )
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  customer_name text not null,
  contact_id uuid references public.contacts(id) on delete set null,
  contact_name text,
  value numeric not null default 0,
  stage text not null default 'lead' check (stage in ('lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost')),
  probability integer,
  source text not null default 'website' check (source in ('referral', 'website', 'cold-outreach', 'event', 'partner', 'inbound', 'other')),
  expected_close_date date,
  last_activity_at timestamptz not null default now(),
  disqualified boolean not null default false,
  owner_id uuid references auth.users(id),
  product_proposed text,
  notes jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  unique (workspace_id, name)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  sku text not null,
  category text not null default '',
  unit_price numeric not null default 0,
  cost numeric not null default 0,
  stock integer not null default 0,
  created_at timestamptz not null default now()
);

-- line_items kept as a point-in-time JSONB snapshot, by design — matches the
-- app's existing "denormalized snapshot" convention so historical orders
-- don't shift if a product is later renamed/repriced.
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  date date not null default current_date,
  customer_id uuid not null references public.customers(id) on delete cascade,
  customer_name text not null,
  line_items jsonb not null default '[]',
  total numeric not null default 0,
  notes text not null default '',
  payment_status text not null default 'unpaid' check (payment_status in ('paid', 'unpaid', 'partial')),
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  due_date timestamptz,
  priority text not null default 'medium' check (priority in ('urgent', 'high', 'medium', 'low')),
  completed boolean not null default false,
  related_deal_id uuid references public.deals(id) on delete set null,
  related_deal_title text,
  related_customer_id uuid references public.customers(id) on delete set null,
  related_customer_name text,
  created_at timestamptz not null default now()
);

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  type text not null default 'other' check (type in ('meeting', 'call', 'follow-up', 'task', 'other')),
  priority text not null default 'medium' check (priority in ('urgent', 'high', 'medium', 'low')),
  start_at timestamptz not null,
  end_at timestamptz not null,
  all_day boolean not null default false,
  deal_id uuid references public.deals(id) on delete set null,
  deal_title text,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text,
  description text,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. ROW LEVEL SECURITY
-- ============================================================================

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.partners enable row level security;
alter table public.contacts enable row level security;
alter table public.deals enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.tasks enable row level security;
alter table public.calendar_events enable row level security;

create policy "members can view their workspace"
  on public.workspaces for select
  using (id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "owners can update their workspace"
  on public.workspaces for update
  using (id in (select workspace_id from public.workspace_members where user_id = auth.uid() and role = 'owner'));

create policy "any authenticated user can create a workspace"
  on public.workspaces for insert
  with check (created_by = auth.uid());

create policy "members can view their workspace's membership list"
  on public.workspace_members for select
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "users can add themselves via create/join flows"
  on public.workspace_members for insert
  with check (user_id = auth.uid());

create policy "profiles are viewable by the same-workspace team"
  on public.profiles for select
  using (
    id = auth.uid()
    or id in (
      select wm2.user_id from public.workspace_members wm1
      join public.workspace_members wm2 on wm2.workspace_id = wm1.workspace_id
      where wm1.user_id = auth.uid()
    )
  );

create policy "users manage their own profile"
  on public.profiles for update
  using (id = auth.uid());

create policy "workspace members access customers"
  on public.customers for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access partners"
  on public.partners for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access contacts"
  on public.contacts for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access deals"
  on public.deals for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access product_categories"
  on public.product_categories for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access products"
  on public.products for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access sales"
  on public.sales for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access tasks"
  on public.tasks for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

create policy "workspace members access calendar_events"
  on public.calendar_events for all
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid()));

-- ============================================================================
-- 3. FUNCTIONS + TRIGGERS
-- ============================================================================

-- Auto-create a profile row whenever a new auth user signs up.
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Lets a user join a workspace by invite code without needing broad SELECT
-- access to other workspaces (bypasses RLS internally via security definer).
create function public.join_workspace(code text)
returns uuid as $$
declare
  target_workspace_id uuid;
begin
  select id into target_workspace_id from public.workspaces where invite_code = code;
  if target_workspace_id is null then
    raise exception 'Invalid invite code';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (target_workspace_id, auth.uid(), 'member')
  on conflict (workspace_id, user_id) do nothing;

  return target_workspace_id;
end;
$$ language plpgsql security definer set search_path = public;

-- ============================================================================
-- 4. INDEXES (every table is always queried filtered by workspace_id)
-- ============================================================================

create index on public.customers (workspace_id);
create index on public.partners (workspace_id);
create index on public.contacts (workspace_id);
create index on public.deals (workspace_id);
create index on public.products (workspace_id);
create index on public.product_categories (workspace_id);
create index on public.sales (workspace_id);
create index on public.tasks (workspace_id);
create index on public.calendar_events (workspace_id);
create index on public.workspace_members (user_id);

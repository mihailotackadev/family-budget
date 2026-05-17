-- =============================================
-- FAMILY BUDGET APP — SUPABASE SCHEMA
-- Paste this entire file into:
-- Supabase Dashboard > SQL Editor > New Query > Run
-- =============================================

-- Members
create table if not exists members (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  color text not null default '#6366f1',
  emoji text not null default '👤',
  created_at timestamptz default now()
);

-- Expenses
create table if not exists expenses (
  id uuid default gen_random_uuid() primary key,
  description text not null,
  amount numeric(10,2) not null,
  paid_by uuid references members(id) on delete set null,
  category text not null default 'other',
  type text not null default 'shared' check (type in ('shared', 'personal')),
  personal_member uuid references members(id) on delete set null,
  date date not null default current_date,
  notes text,
  created_at timestamptz default now()
);

-- Expense splits (who owes what for shared expenses)
create table if not exists expense_splits (
  id uuid default gen_random_uuid() primary key,
  expense_id uuid references expenses(id) on delete cascade,
  member_id uuid references members(id) on delete cascade,
  amount numeric(10,2) not null
);

-- Monthly budgets (per category or total)
create table if not exists monthly_budgets (
  id uuid default gen_random_uuid() primary key,
  year integer not null,
  month integer not null,
  category text, -- null = total budget
  amount numeric(10,2) not null,
  unique(year, month, category)
);

-- Grocery list
create table if not exists grocery_items (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  quantity text,
  note text,
  added_by text,
  is_checked boolean default false,
  checked_by text,
  checked_at timestamptz,
  created_at timestamptz default now()
);

-- App settings (currency, etc)
create table if not exists app_settings (
  key text primary key,
  value text not null
);

insert into app_settings (key, value) values ('currency', 'RSD') on conflict do nothing;
insert into app_settings (key, value) values ('app_name', 'Family Budget') on conflict do nothing;

-- Disable RLS (private family app — fine for home use)
alter table members disable row level security;
alter table expenses disable row level security;
alter table expense_splits disable row level security;
alter table monthly_budgets disable row level security;
alter table grocery_items disable row level security;
alter table app_settings disable row level security;

-- Enable realtime for live grocery list + expense sync
alter publication supabase_realtime add table grocery_items;
alter publication supabase_realtime add table expenses;
alter publication supabase_realtime add table expense_splits;

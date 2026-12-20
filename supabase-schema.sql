-- Skema database Supabase untuk sinkronisasi multi-perangkat Papan Komunikasi (AAC)
-- Tahap 4: Privasi (tanpa nama asli anak & tanpa foto wali) + RLS ketat + Append-Only Events.
-- Jalankan SQL ini di Supabase Dashboard > SQL Editor > New Query.

create table if not exists public.aac_children (
  kode text primary key,
  catatan text default '',
  guardian_token text not null,
  terapis_invite_code text default '',
  invite_active boolean not null default false,
  invite_revoked_at timestamptz,
  izin_observasi boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_aac_children_updated_at on public.aac_children (updated_at desc);

-- Tabel append-only untuk catatan skor, observasi, game, dan resolusi konflik
create table if not exists public.aac_events (
  id_peristiwa text primary key,
  kode text not null references public.aac_children(kode) on delete cascade,
  jenis text not null check (jenis in ('obs', 'observasi', 'game', 'konflik_resolusi')),
  pencatat text not null,
  perangkat text not null,
  waktu timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb
);

create index if not exists idx_aac_events_kode_waktu on public.aac_events (kode, waktu desc);

-- Aktifkan Row Level Security (RLS)
alter table public.aac_children enable row level security;
alter table public.aac_events enable row level security;

-- Helper membaca header kustom dari request PostgREST
create or replace function public.aac_header(name text)
returns text
language sql
stable
as $$
  select nullif(
    coalesce((current_setting('request.headers', true)::jsonb ->> lower(name)), ''),
    ''
  );
$$;

-- Bersihkan policy lama jika ada
drop policy if exists "aac_select_by_code" on public.aac_children;
drop policy if exists "aac_insert_by_code" on public.aac_children;
drop policy if exists "aac_update_by_code" on public.aac_children;
drop policy if exists "aac_delete_by_code" on public.aac_children;

drop policy if exists "aac_children_select_auth" on public.aac_children;
drop policy if exists "aac_children_insert_guardian" on public.aac_children;
drop policy if exists "aac_children_update_guardian" on public.aac_children;
drop policy if exists "aac_children_delete_guardian" on public.aac_children;

-- Kebijakan aac_children:
-- 1. SELECT: hanya Wali (x-aac-token cocok) atau Terapis (x-aac-invite cocok & invite_active = true)
create policy "aac_children_select_auth"
  on public.aac_children
  for select
  to anon, authenticated
  using (
    kode = public.aac_header('x-aac-kode')
    and (
      guardian_token = public.aac_header('x-aac-token')
      or (
        invite_active = true
        and terapis_invite_code is not null
        and terapis_invite_code <> ''
        and terapis_invite_code = public.aac_header('x-aac-invite')
      )
    )
  );

-- 2. INSERT: hanya Wali dengan kode >= 6 karakter dan guardian_token valid
create policy "aac_children_insert_guardian"
  on public.aac_children
  for insert
  to anon, authenticated
  with check (
    char_length(kode) >= 6
    and char_length(guardian_token) >= 12
    and kode = public.aac_header('x-aac-kode')
    and guardian_token = public.aac_header('x-aac-token')
  );

-- 3. UPDATE: hanya Wali pemilik guardian_token
create policy "aac_children_update_guardian"
  on public.aac_children
  for update
  to anon, authenticated
  using (
    kode = public.aac_header('x-aac-kode')
    and guardian_token = public.aac_header('x-aac-token')
  )
  with check (
    char_length(kode) >= 6
    and guardian_token = public.aac_header('x-aac-token')
  );

-- 4. DELETE: hanya Wali pemilik guardian_token (otomatis cascade hapus aac_events)
create policy "aac_children_delete_guardian"
  on public.aac_children
  for delete
  to anon, authenticated
  using (
    kode = public.aac_header('x-aac-kode')
    and guardian_token = public.aac_header('x-aac-token')
  );

-- Kebijakan aac_events (Append-Only: hanya SELECT & INSERT, tanpa UPDATE)
drop policy if exists "aac_events_select_auth" on public.aac_events;
drop policy if exists "aac_events_insert_auth" on public.aac_events;

create policy "aac_events_select_auth"
  on public.aac_events
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.aac_children c
      where c.kode = aac_events.kode
        and c.kode = public.aac_header('x-aac-kode')
        and (
          c.guardian_token = public.aac_header('x-aac-token')
          or (
            c.invite_active = true
            and c.terapis_invite_code is not null
            and c.terapis_invite_code <> ''
            and c.terapis_invite_code = public.aac_header('x-aac-invite')
          )
        )
    )
  );

create policy "aac_events_insert_auth"
  on public.aac_events
  for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.aac_children c
      where c.kode = aac_events.kode
        and c.kode = public.aac_header('x-aac-kode')
        and (
          c.guardian_token = public.aac_header('x-aac-token')
          or (
            c.invite_active = true
            and c.terapis_invite_code is not null
            and c.terapis_invite_code <> ''
            and c.terapis_invite_code = public.aac_header('x-aac-invite')
          )
        )
    )
  );

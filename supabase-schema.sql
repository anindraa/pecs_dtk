-- Skema database Supabase untuk sinkronisasi multi-perangkat Papan Komunikasi (AAC)
-- Jalankan SQL ini di Supabase Dashboard > SQL Editor > New Query.

create table if not exists public.aac_children (
  kode text primary key,
  nama text not null,
  catatan text default '',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Indeks untuk pencarian cepat berdasarkan waktu pembaruan
create index if not exists idx_aac_children_updated_at on public.aac_children (updated_at desc);

-- Aktifkan Row Level Security (RLS)
alter table public.aac_children enable row level security;

-- Kebijakan akses berbasis Kode Anak (prototipe / MVP)
-- Catatan keamanan: untuk produksi klinis rumah sakit, tambahkan Supabase Auth
-- dan tabel relasi guardian_children agar hanya akun terotorisasi yang bisa mengakses.
drop policy if exists "aac_select_by_code" on public.aac_children;
create policy "aac_select_by_code"
  on public.aac_children
  for select
  to anon, authenticated
  using (true);

drop policy if exists "aac_insert_by_code" on public.aac_children;
create policy "aac_insert_by_code"
  on public.aac_children
  for insert
  to anon, authenticated
  with check (char_length(kode) >= 6);

drop policy if exists "aac_update_by_code" on public.aac_children;
create policy "aac_update_by_code"
  on public.aac_children
  for update
  to anon, authenticated
  using (true)
  with check (char_length(kode) >= 6);

drop policy if exists "aac_delete_by_code" on public.aac_children;
create policy "aac_delete_by_code"
  on public.aac_children
  for delete
  to anon, authenticated
  using (true);

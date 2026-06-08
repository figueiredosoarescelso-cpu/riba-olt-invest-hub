
-- Roles
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Users can view own roles" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);
create policy "Admins can view all roles" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins manage roles" on public.user_roles
  for all to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Auto-assign admin to first signup
create or replace function public.handle_first_user_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user');
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_first_user_admin();

-- Site content (key/value JSON)
create table public.site_content (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table public.site_content enable row level security;

create policy "Public can read content" on public.site_content
  for select using (true);
create policy "Admins can insert content" on public.site_content
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update content" on public.site_content
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

insert into public.site_content (key, value) values
  ('hero', '{"eyebrow":"Boa Vista · Cabo Verde","title":"Riba d''Olt — Investimento premium frente ao Atlântico","subtitle":"48 apartamentos T1-T3 em Sal Rei, com gestão hoteleira opcional e retornos projetados acima da média do mercado.","ctaPrimary":"Solicitar Dossier","ctaSecondary":"Falar com um Consultor"}'::jsonb),
  ('project', '{"eyebrow":"O Projeto","cards":[{"title":"Localização privilegiada","body":"Em Sal Rei, Boa Vista, a poucos passos da praia e do centro histórico."},{"title":"Arquitetura contemporânea","body":"Linhas limpas, materiais nobres e amplas varandas viradas ao oceano."},{"title":"Gestão hoteleira opcional","body":"Programa de rendimento garantido com operador internacional."}]}'::jsonb),
  ('indicators', '{"eyebrow":"Indicadores","items":[{"value":"+8%","label":"Rentabilidade anual"},{"value":"+35%","label":"Valorização projetada"},{"value":"T1–T3","label":"Tipologias"},{"value":"48","label":"Unidades"}]}'::jsonb),
  ('contact', '{"eyebrow":"Reserve a sua unidade","title":"Garanta a sua posição no Riba d''Olt","body":"Preencha o formulário e um consultor CFS irá contactá-lo com o dossier completo e as condições de reserva."}'::jsonb);

-- Leads
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null,
  telefone text not null,
  valor text,
  mensagem text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
alter table public.leads enable row level security;

create policy "Anyone can submit a lead" on public.leads
  for insert with check (true);
create policy "Admins can view leads" on public.leads
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update leads" on public.leads
  for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete leads" on public.leads
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

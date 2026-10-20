-- Gravação resistente a repetição de pedidos e ordem explícita das figuras.
-- Mantém todas as frases existentes; a ordem antiga é capturada uma única vez.
alter table public.frase add column if not exists chave_cliente uuid;
create unique index if not exists frase_chave_cliente_idx on public.frase (chave_cliente);
alter table public.contem add column if not exists ordem smallint;

with numeradas as (
  select ctid, row_number() over (partition by id_frase order by ctid) - 1 as posicao
  from public.contem
)
update public.contem c set ordem = n.posicao
from numeradas n where c.ctid = n.ctid and c.ordem is null;

alter table public.contem alter column ordem set not null;
create unique index if not exists contem_frase_ordem_idx on public.contem (id_frase, ordem);
create index if not exists cria_usuario_data_idx on public.cria (id_usuario, data_frase desc);

comment on column public.contem.ordem is 'Posição explícita da figura na frase; não depende da posição física da linha.';
comment on column public.frase.chave_cliente is 'Identificador do pedido para impedir duplicatas após queda de conexão.';

-- A chave do pedido é gravada na mesma transação que frase, autoria e figuras.
-- Repetir o mesmo pedido devolve o mesmo id, sem criar outra frase.
create function public.salvar_frase_confiavel(
  p_tipo_frase text, p_palavras integer[], p_chave uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario integer := privado.meu_id_usuario();
  v_qtd integer := coalesce(array_length(p_palavras, 1), 0);
  v_frase integer;
begin
  if (select auth.uid()) is null or v_usuario is null then
    raise exception 'Complete seu cadastro antes de salvar frases.' using errcode = '42501';
  end if;
  if p_chave is null then
    raise exception 'Identificador do pedido ausente.' using errcode = '22023';
  end if;
  if v_qtd not between 1 and 40 then
    raise exception 'A frase precisa ter de 1 a 40 figuras.' using errcode = '22023';
  end if;
  if p_tipo_frase not in ('pedido', 'pergunta', 'necessidade', 'expressao') then
    raise exception 'Tipo de frase inválido.' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(p_palavras) as p(id)
    left join public.palavras_pecs pp on pp.id_palavra = p.id
    where pp.id_palavra is null
  ) then
    raise exception 'Uma das figuras não existe no catálogo.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_chave::text, 2026));
  select f.id_frase into v_frase
  from public.frase f
  join public.cria c on c.id_frase = f.id_frase
  where f.chave_cliente = p_chave and c.id_usuario = v_usuario;
  if v_frase is not null then return v_frase; end if;
  if exists (select 1 from public.frase where chave_cliente = p_chave) then
    raise exception 'Identificador de pedido já utilizado.' using errcode = '23505';
  end if;

  insert into public.frase (tipo_frase, chave_cliente)
  values (p_tipo_frase, p_chave) returning id_frase into v_frase;
  insert into public.cria (id_usuario, id_frase, qtd_palavras)
  values (v_usuario, v_frase, v_qtd);
  insert into public.contem (id_frase, id_palavra, ordem)
  select v_frase, p.id, p.posicao - 1
  from unnest(p_palavras) with ordinality as p(id, posicao);
  return v_frase;
end;
$$;
revoke all on function public.salvar_frase_confiavel(text, integer[], uuid) from public, anon;
grant execute on function public.salvar_frase_confiavel(text, integer[], uuid) to authenticated;

create or replace function public.minhas_frases(p_limite integer default 200)
returns table (
  id_frase integer, data_criacao timestamptz, tipo_frase varchar,
  data_frase timestamptz, qtd_palavras integer, palavras jsonb
)
language sql stable security invoker set search_path = ''
as $$
  select f.id_frase, f.data_criacao, f.tipo_frase, c.data_frase, c.qtd_palavras,
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'id_palavra', p.id_palavra, 'txt_palavra', p.txt_palavra,
        'imagem_pecs', p.imagem_pecs
      ) order by ct.ordem)
      from public.contem ct
      join public.palavras_pecs p on p.id_palavra = ct.id_palavra
      where ct.id_frase = f.id_frase
    ), '[]'::jsonb) as palavras
  from public.cria c
  join public.frase f on f.id_frase = c.id_frase
  where c.id_usuario = privado.meu_id_usuario()
  order by c.data_frase desc
  limit least(greatest(coalesce(p_limite, 200), 1), 500);
$$;

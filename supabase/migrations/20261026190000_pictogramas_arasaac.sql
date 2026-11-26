-- CAA · ARASAAC: símbolos externos guardados por frase
-- A API continua sendo a fonte do catálogo. O banco só armazena os símbolos
-- que uma pessoa realmente usou, não uma cópia integral da biblioteca.

create table public.contem_arasaac (
  id_frase integer not null references public.frase (id_frase) on delete cascade,
  ordem smallint not null check (ordem between 0 and 39),
  id_arasaac integer not null check (id_arasaac > 0),
  txt_palavra varchar(80) not null check (char_length(btrim(txt_palavra)) between 1 and 80),
  primary key (id_frase, ordem)
);
create index contem_arasaac_id_idx on public.contem_arasaac (id_arasaac);

comment on table public.contem_arasaac is
  'Pictogramas ARASAAC selecionados em frases. Guarda somente ID e rótulo para preservar autoria e reduzir cópias.';

alter table public.contem_arasaac enable row level security;
revoke all on public.contem_arasaac from public, anon, authenticated;
grant select on public.contem_arasaac to authenticated;

create policy "contem_arasaac: ver somente nas proprias frases"
  on public.contem_arasaac for select to authenticated
  using (exists (
    select 1 from public.cria c
    where c.id_frase = contem_arasaac.id_frase
      and c.id_usuario = (select privado.meu_id_usuario())
  ));

-- Uma frase pode misturar símbolos do catálogo existente e ARASAAC. A função
-- grava tudo numa transação e usa a chave idempotente do aparelho para que
-- uma queda de internet não gere uma frase repetida na nova tentativa.
create function public.salvar_frase_arasaac(
  p_tipo_frase text,
  p_itens jsonb,
  p_chave uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario integer := privado.meu_id_usuario();
  v_qtd integer;
  v_frase integer;
begin
  if (select auth.uid()) is null or v_usuario is null then
    raise exception 'Complete seu cadastro antes de salvar frases.' using errcode = '42501';
  end if;
  if p_chave is null then
    raise exception 'Identificador do pedido ausente.' using errcode = '22023';
  end if;
  if p_tipo_frase is null or p_tipo_frase not in ('pedido', 'pergunta', 'necessidade', 'expressao') then
    raise exception 'Tipo de frase inválido.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_itens) is distinct from 'array' then
    raise exception 'A lista de figuras precisa ser um array.' using errcode = '22023';
  end if;
  v_qtd := jsonb_array_length(p_itens);
  if v_qtd not between 1 and 40 then
    raise exception 'A frase precisa ter de 1 a 40 figuras.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_itens) as entrada(item)
    where jsonb_typeof(entrada.item) is distinct from 'object'
      or coalesce(entrada.item->>'fonte', '') not in ('catalogo', 'arasaac')
      or jsonb_typeof(entrada.item->'id') is distinct from 'number'
      or coalesce(entrada.item->>'id', '') !~ '^[1-9][0-9]{0,9}$'
      or case
           when coalesce(entrada.item->>'id', '') ~ '^[1-9][0-9]{0,9}$'
             then (entrada.item->>'id')::numeric > 2147483647
           else false
         end
      or (entrada.item->>'fonte' = 'arasaac' and
          char_length(btrim(coalesce(entrada.item->>'texto', ''))) not between 1 and 80)
  ) then
    raise exception 'Uma das figuras contém dados inválidos.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_itens) as entrada(item)
    left join public.palavras_pecs p
      on entrada.item->>'fonte' = 'catalogo'
     and p.id_palavra = (entrada.item->>'id')::integer
    where entrada.item->>'fonte' = 'catalogo'
      and p.id_palavra is null
  ) then
    raise exception 'Uma das figuras do catálogo não existe.' using errcode = '22023';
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
  values (p_tipo_frase, p_chave)
  returning id_frase into v_frase;

  insert into public.cria (id_usuario, id_frase, qtd_palavras)
  values (v_usuario, v_frase, v_qtd);

  insert into public.contem (id_frase, id_palavra, ordem)
  select v_frase, (entrada.item->>'id')::integer, entrada.posicao - 1
  from jsonb_array_elements(p_itens) with ordinality as entrada(item, posicao)
  where entrada.item->>'fonte' = 'catalogo';

  insert into public.contem_arasaac (id_frase, ordem, id_arasaac, txt_palavra)
  select v_frase, entrada.posicao - 1,
         (entrada.item->>'id')::integer, btrim(entrada.item->>'texto')
  from jsonb_array_elements(p_itens) with ordinality as entrada(item, posicao)
  where entrada.item->>'fonte' = 'arasaac';

  return v_frase;
end;
$$;

revoke all on function public.salvar_frase_arasaac(text, jsonb, uuid) from public, anon;
grant execute on function public.salvar_frase_arasaac(text, jsonb, uuid) to authenticated;

-- Mantém o formato consumido pelas Métricas e inclui cada símbolo externo na
-- sua posição. A imagem é montada a partir do ID, sempre no domínio oficial.
create or replace function public.minhas_frases(p_limite integer default 200)
returns table (
  id_frase integer, data_criacao timestamptz, tipo_frase varchar,
  data_frase timestamptz, qtd_palavras integer, palavras jsonb
)
language sql
stable
security invoker
set search_path = ''
as $$
  select f.id_frase, f.data_criacao, f.tipo_frase, c.data_frase, c.qtd_palavras,
    coalesce((
      select jsonb_agg(it.item order by it.ordem)
      from (
        select ct.ordem,
          jsonb_build_object(
            'id_palavra', p.id_palavra,
            'txt_palavra', p.txt_palavra,
            'imagem_pecs', p.imagem_pecs
          ) as item
        from public.contem ct
        join public.palavras_pecs p on p.id_palavra = ct.id_palavra
        where ct.id_frase = f.id_frase

        union all

        select ca.ordem,
          jsonb_build_object(
            'id_palavra', 'arasaac:' || ca.id_arasaac,
            'txt_palavra', ca.txt_palavra,
            'imagem_pecs', 'https://static.arasaac.org/pictograms/' || ca.id_arasaac || '/' || ca.id_arasaac || '_500.png'
          ) as item
        from public.contem_arasaac ca
        where ca.id_frase = f.id_frase
      ) as it
    ), '[]'::jsonb) as palavras
  from public.cria c
  join public.frase f on f.id_frase = c.id_frase
  where c.id_usuario = privado.meu_id_usuario()
  order by c.data_frase desc
  limit least(greatest(coalesce(p_limite, 200), 1), 500);
$$;

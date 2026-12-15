-- Finanças a Dois V1.3: execute APÓS o schema inicial, uma vez.
-- Não apaga registros ao instalar. A gravação é atômica e usa revisão otimista.
begin;
alter table public.familias add column if not exists revisao bigint not null default 0;
alter table public.membros add column if not exists nome_exibicao text;
-- Toda escrita financeira passa pelas funções abaixo. RLS continua ativo.
alter table public.familias enable row level security;
alter table public.membros enable row level security;
alter table public.contas enable row level security;
alter table public.categorias enable row level security;
alter table public.contas_fixas enable row level security;
alter table public.transacoes enable row level security;
alter table public.metas enable row level security;
revoke insert,update,delete,truncate on public.membros from public,anon,authenticated;
revoke update (nome,pessoa1,pessoa2,meta_economia_centavos) on public.familias from authenticated;
revoke insert (familia_id,id,descricao,tipo,valor_centavos,data,conta_id,destino_id,categoria_id,direcao,status,responsavel,conta_fixa_id,competencia,grupo_parcelas) on public.transacoes from authenticated;
revoke update (descricao,tipo,valor_centavos,data,conta_id,destino_id,categoria_id,direcao,status,responsavel,conta_fixa_id,competencia,grupo_parcelas) on public.transacoes from authenticated;
revoke insert,update,delete,truncate on public.familias,public.contas,public.categorias,public.contas_fixas,public.transacoes,public.metas from public,anon,authenticated;
grant select,insert,update,delete on public.membros to service_role;
grant select on public.familias to service_role;
create or replace function public.financas_carregar(p_familia uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare resultado jsonb;
begin
  if auth.uid() is null or not exists(select 1 from public.membros where familia_id=p_familia and usuario_id=auth.uid()) then
    raise exception 'Acesso negado' using errcode='42501';
  end if;
  select jsonb_build_object('revisao',f.revisao,'familia',jsonb_build_object('pessoa1',f.pessoa1,'pessoa2',f.pessoa2,'meta_economia_centavos',f.meta_economia_centavos),
    'contas',coalesce((select jsonb_agg(to_jsonb(t) - 'familia_id' order by t.id) from public.contas t where t.familia_id=p_familia),'[]'::jsonb),
    'categorias',coalesce((select jsonb_agg(to_jsonb(t) - 'familia_id' order by t.id) from public.categorias t where t.familia_id=p_familia),'[]'::jsonb),
    'contas_fixas',coalesce((select jsonb_agg(to_jsonb(t) - 'familia_id' order by t.id) from public.contas_fixas t where t.familia_id=p_familia),'[]'::jsonb),
    'metas',coalesce((select jsonb_agg(to_jsonb(t) - 'familia_id' order by t.id) from public.metas t where t.familia_id=p_familia),'[]'::jsonb),
    'transacoes',coalesce((select jsonb_agg(to_jsonb(t) - 'familia_id' order by t.id) from public.transacoes t where t.familia_id=p_familia),'[]'::jsonb)
  ) into resultado from public.familias f where f.id=p_familia;
  return resultado;
end $$;

create or replace function public.financas_salvar(p_familia uuid,p_revisao bigint,p_dados jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_revisao bigint; v_tx jsonb; v_contas jsonb; v_chave text; v_usuario uuid:=auth.uid();
begin
  if v_usuario is null then raise exception 'Acesso negado' using errcode='42501'; end if;
  perform 1 from public.membros where familia_id=p_familia and usuario_id=v_usuario for share;
  if not found then raise exception 'Acesso negado' using errcode='42501'; end if;
  select revisao into v_revisao from public.familias where id=p_familia for update;
  if not found then raise exception 'Família inexistente'; end if;
  if p_revisao is distinct from v_revisao then raise exception 'CONFLITO_REVISAO' using errcode='40001'; end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or jsonb_typeof(p_dados->'familia') is distinct from 'object' or octet_length(p_dados::text)>10000000 then raise exception 'Dados inválidos ou maiores que 10 MB'; end if;
  foreach v_chave in array array['contas','categorias','contas_fixas','metas','transacoes'] loop
    if jsonb_typeof(p_dados->v_chave) is distinct from 'array' then raise exception 'Coleção inválida: %',v_chave; end if;
  end loop;
  -- Preservar autoria e datas dos registros já existentes. Nunca aceitar autoria do cliente.
  select coalesce(jsonb_object_agg(id,jsonb_build_object('criado_por',criado_por,'created_at',created_at)),'{}'::jsonb) into v_tx from public.transacoes where familia_id=p_familia;
  select coalesce(jsonb_object_agg(id,to_jsonb(created_at)),'{}'::jsonb) into v_contas from public.contas where familia_id=p_familia;
  -- Substituir apenas o conjunto da família, dentro da mesma transação, em ordem de FKs.
  delete from public.transacoes where familia_id=p_familia;
  delete from public.metas where familia_id=p_familia;
  delete from public.contas_fixas where familia_id=p_familia;
  delete from public.categorias where familia_id=p_familia;
  delete from public.contas where familia_id=p_familia;
  insert into public.contas(familia_id,id,nome,tipo,banco,responsavel,saldo_inicial_centavos,data_saldo_inicial,limite_centavos,vencimento_dia,fechamento_dia,custo_inicial_centavos,created_at)
  select p_familia,x.id,x.nome,x.tipo,x.banco,x.responsavel,x.saldo_inicial_centavos,x.data_saldo_inicial,x.limite_centavos,x.vencimento_dia,x.fechamento_dia,x.custo_inicial_centavos,coalesce((v_contas->>x.id)::timestamptz,now())
  from jsonb_to_recordset(p_dados->'contas') as x(id text,nome text,tipo text,banco text,responsavel text,saldo_inicial_centavos bigint,data_saldo_inicial date,limite_centavos bigint,vencimento_dia smallint,fechamento_dia smallint,custo_inicial_centavos bigint);
  insert into public.categorias(familia_id,id,nome,tipo,limite_centavos)
  select p_familia,x.id,x.nome,x.tipo,x.limite_centavos
  from jsonb_to_recordset(p_dados->'categorias') as x(id text,nome text,tipo text,limite_centavos bigint);
  insert into public.contas_fixas(familia_id,id,nome,valor_centavos,dia,inicio,fim,conta_id,categoria_id,responsavel)
  select p_familia,x.id,x.nome,x.valor_centavos,x.dia,x.inicio,x.fim,x.conta_id,x.categoria_id,x.responsavel
  from jsonb_to_recordset(p_dados->'contas_fixas') as x(id text,nome text,valor_centavos bigint,dia smallint,inicio date,fim date,conta_id text,categoria_id text,responsavel text);
  insert into public.metas(familia_id,id,nome,conta_id,valor_meta_centavos,prazo)
  select p_familia,x.id,x.nome,x.conta_id,x.valor_meta_centavos,x.prazo
  from jsonb_to_recordset(p_dados->'metas') as x(id text,nome text,conta_id text,valor_meta_centavos bigint,prazo date);
  insert into public.transacoes(familia_id,id,descricao,tipo,valor_centavos,data,conta_id,destino_id,categoria_id,direcao,status,responsavel,conta_fixa_id,competencia,grupo_parcelas,criado_por,created_at)
  select p_familia,x.id,x.descricao,x.tipo,x.valor_centavos,x.data,x.conta_id,x.destino_id,x.categoria_id,x.direcao,x.status,x.responsavel,x.conta_fixa_id,x.competencia,x.grupo_parcelas,case when v_tx ? x.id then (v_tx->x.id->>'criado_por')::uuid else v_usuario end,coalesce((v_tx->x.id->>'created_at')::timestamptz,now())
  from jsonb_to_recordset(p_dados->'transacoes') as x(id text,descricao text,tipo text,valor_centavos bigint,data date,conta_id text,destino_id text,categoria_id text,direcao text,status text,responsavel text,conta_fixa_id text,competencia date,grupo_parcelas text);
  update public.familias set pessoa1=p_dados->'familia'->>'pessoa1',pessoa2=p_dados->'familia'->>'pessoa2',meta_economia_centavos=(p_dados->'familia'->>'meta_economia_centavos')::bigint,revisao=v_revisao+1 where id=p_familia;
  return v_revisao+1;
end $$;
revoke all on function public.financas_carregar(uuid) from public,anon,authenticated;
revoke all on function public.financas_salvar(uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.financas_carregar(uuid) to authenticated;
grant execute on function public.financas_salvar(uuid,bigint,jsonb) to authenticated;
commit;
select proname as funcao from pg_proc join pg_namespace n on n.oid=pronamespace where n.nspname='public' and proname in ('financas_carregar','financas_salvar') order by proname;

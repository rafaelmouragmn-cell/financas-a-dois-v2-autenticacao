-- V1.7: instalar antes dos arquivos web. Não altera nem apaga registros existentes.
begin;
create or replace function public.financas_sincronizar(p_familia uuid default null,p_revisao bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_usuario uuid:=auth.uid(); v_membro public.membros%rowtype; v_revisao bigint; v_email text;
begin
  if v_usuario is null then raise exception 'Acesso negado' using errcode='42501'; end if;
  select m.* into v_membro from public.membros m where m.usuario_id=v_usuario and (p_familia is null or m.familia_id=p_familia) order by m.familia_id limit 1;
  if not found then raise exception 'Acesso negado' using errcode='42501'; end if;
  if p_familia is null and (select count(*) from public.membros where usuario_id=v_usuario)>1 then raise exception 'Selecione uma família' using errcode='42501'; end if;
  select revisao into v_revisao from public.familias where id=v_membro.familia_id;
  if not found then raise exception 'Acesso negado' using errcode='42501'; end if;
  select email into v_email from auth.users where id=v_usuario and (banned_until is null or banned_until <= now());
  if not found then raise exception 'Acesso negado' using errcode='42501'; end if;
  return jsonb_build_object('membro',jsonb_build_object('familia_id',v_membro.familia_id,'usuario_id',v_usuario,'papel',v_membro.papel,'pessoa',v_membro.pessoa,'email',v_email),
    'revisao',v_revisao,'dados',case when p_revisao is distinct from v_revisao then public.financas_carregar(v_membro.familia_id) else null end);
end $$;
revoke all on function public.financas_sincronizar(uuid,bigint) from public,anon,authenticated;
grant execute on function public.financas_sincronizar(uuid,bigint) to authenticated;
create or replace function public.financas_salvar_incremental(p_familia uuid,p_revisao bigint,p_dados jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_revisao bigint; v_chave text; v_usuario uuid:=auth.uid();
begin
  if v_usuario is null then raise exception 'Acesso negado' using errcode='42501'; end if;
  perform 1 from auth.users where id=v_usuario and (banned_until is null or banned_until <= now());
  if not found then raise exception 'Acesso negado' using errcode='42501'; end if;
  perform 1 from public.membros where familia_id=p_familia and usuario_id=v_usuario for share;
  if not found then raise exception 'Acesso negado' using errcode='42501'; end if;
  select revisao into v_revisao from public.familias where id=p_familia for update;
  if not found then raise exception 'Família inexistente'; end if;
  if p_revisao is distinct from v_revisao then raise exception 'CONFLITO_REVISAO' using errcode='40001'; end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or jsonb_typeof(p_dados->'familia') is distinct from 'object' or octet_length(p_dados::text)>10000000 then raise exception 'Dados inválidos ou maiores que 10 MB'; end if;
  foreach v_chave in array array['contas','categorias','contas_fixas','metas','transacoes'] loop
    if jsonb_typeof(p_dados->v_chave) is distinct from 'array' then raise exception 'Coleção inválida: %',v_chave; end if;
    if (select count(distinct x.id) from jsonb_to_recordset(p_dados->v_chave) as x(id text)) <> jsonb_array_length(p_dados->v_chave) then raise exception 'IDs inválidos ou duplicados: %',v_chave; end if;
  end loop;
  -- Bloco transacional: somente diferenças são gravadas.
  begin
    delete from public.transacoes t where t.familia_id=p_familia and not exists (select 1 from jsonb_to_recordset(p_dados->'transacoes') as x(id text) where x.id=t.id);
    delete from public.metas t where t.familia_id=p_familia and not exists (select 1 from jsonb_to_recordset(p_dados->'metas') as x(id text) where x.id=t.id);
    delete from public.contas_fixas t where t.familia_id=p_familia and not exists (select 1 from jsonb_to_recordset(p_dados->'contas_fixas') as x(id text) where x.id=t.id);
    delete from public.categorias t where t.familia_id=p_familia and not exists (select 1 from jsonb_to_recordset(p_dados->'categorias') as x(id text) where x.id=t.id);
    delete from public.contas t where t.familia_id=p_familia and not exists (select 1 from jsonb_to_recordset(p_dados->'contas') as x(id text) where x.id=t.id);
    insert into public.contas as t (familia_id,id,nome,tipo,banco,responsavel,saldo_inicial_centavos,data_saldo_inicial,limite_centavos,vencimento_dia,fechamento_dia,custo_inicial_centavos)
    select p_familia,x.id,x.nome,x.tipo,x.banco,x.responsavel,x.saldo_inicial_centavos,x.data_saldo_inicial,x.limite_centavos,x.vencimento_dia,x.fechamento_dia,x.custo_inicial_centavos
    from jsonb_to_recordset(p_dados->'contas') as x(id text,nome text,tipo text,banco text,responsavel text,saldo_inicial_centavos bigint,data_saldo_inicial date,limite_centavos bigint,vencimento_dia smallint,fechamento_dia smallint,custo_inicial_centavos bigint)
    where not exists (select 1 from public.contas t where t.familia_id=p_familia and t.id=x.id and (t.nome,t.tipo,t.banco,t.responsavel,t.saldo_inicial_centavos,t.data_saldo_inicial,t.limite_centavos,t.vencimento_dia,t.fechamento_dia,t.custo_inicial_centavos) is not distinct from (x.nome,x.tipo,x.banco,x.responsavel,x.saldo_inicial_centavos,x.data_saldo_inicial,x.limite_centavos,x.vencimento_dia,x.fechamento_dia,x.custo_inicial_centavos))
    on conflict (familia_id,id) do update set nome=excluded.nome,tipo=excluded.tipo,banco=excluded.banco,responsavel=excluded.responsavel,saldo_inicial_centavos=excluded.saldo_inicial_centavos,data_saldo_inicial=excluded.data_saldo_inicial,limite_centavos=excluded.limite_centavos,vencimento_dia=excluded.vencimento_dia,fechamento_dia=excluded.fechamento_dia,custo_inicial_centavos=excluded.custo_inicial_centavos
    where (t.nome,t.tipo,t.banco,t.responsavel,t.saldo_inicial_centavos,t.data_saldo_inicial,t.limite_centavos,t.vencimento_dia,t.fechamento_dia,t.custo_inicial_centavos) is distinct from (excluded.nome,excluded.tipo,excluded.banco,excluded.responsavel,excluded.saldo_inicial_centavos,excluded.data_saldo_inicial,excluded.limite_centavos,excluded.vencimento_dia,excluded.fechamento_dia,excluded.custo_inicial_centavos);
    insert into public.categorias as t (familia_id,id,nome,tipo,limite_centavos)
    select p_familia,x.id,x.nome,x.tipo,x.limite_centavos
    from jsonb_to_recordset(p_dados->'categorias') as x(id text,nome text,tipo text,limite_centavos bigint)
    where not exists (select 1 from public.categorias t where t.familia_id=p_familia and t.id=x.id and (t.nome,t.tipo,t.limite_centavos) is not distinct from (x.nome,x.tipo,x.limite_centavos))
    on conflict (familia_id,id) do update set nome=excluded.nome,tipo=excluded.tipo,limite_centavos=excluded.limite_centavos
    where (t.nome,t.tipo,t.limite_centavos) is distinct from (excluded.nome,excluded.tipo,excluded.limite_centavos);
    insert into public.contas_fixas as t (familia_id,id,nome,valor_centavos,dia,inicio,fim,conta_id,categoria_id,responsavel)
    select p_familia,x.id,x.nome,x.valor_centavos,x.dia,x.inicio,x.fim,x.conta_id,x.categoria_id,x.responsavel
    from jsonb_to_recordset(p_dados->'contas_fixas') as x(id text,nome text,valor_centavos bigint,dia smallint,inicio date,fim date,conta_id text,categoria_id text,responsavel text)
    where not exists (select 1 from public.contas_fixas t where t.familia_id=p_familia and t.id=x.id and (t.nome,t.valor_centavos,t.dia,t.inicio,t.fim,t.conta_id,t.categoria_id,t.responsavel) is not distinct from (x.nome,x.valor_centavos,x.dia,x.inicio,x.fim,x.conta_id,x.categoria_id,x.responsavel))
    on conflict (familia_id,id) do update set nome=excluded.nome,valor_centavos=excluded.valor_centavos,dia=excluded.dia,inicio=excluded.inicio,fim=excluded.fim,conta_id=excluded.conta_id,categoria_id=excluded.categoria_id,responsavel=excluded.responsavel
    where (t.nome,t.valor_centavos,t.dia,t.inicio,t.fim,t.conta_id,t.categoria_id,t.responsavel) is distinct from (excluded.nome,excluded.valor_centavos,excluded.dia,excluded.inicio,excluded.fim,excluded.conta_id,excluded.categoria_id,excluded.responsavel);
    insert into public.metas as t (familia_id,id,nome,conta_id,valor_meta_centavos,prazo)
    select p_familia,x.id,x.nome,x.conta_id,x.valor_meta_centavos,x.prazo
    from jsonb_to_recordset(p_dados->'metas') as x(id text,nome text,conta_id text,valor_meta_centavos bigint,prazo date)
    where not exists (select 1 from public.metas t where t.familia_id=p_familia and t.id=x.id and (t.nome,t.conta_id,t.valor_meta_centavos,t.prazo) is not distinct from (x.nome,x.conta_id,x.valor_meta_centavos,x.prazo))
    on conflict (familia_id,id) do update set nome=excluded.nome,conta_id=excluded.conta_id,valor_meta_centavos=excluded.valor_meta_centavos,prazo=excluded.prazo
    where (t.nome,t.conta_id,t.valor_meta_centavos,t.prazo) is distinct from (excluded.nome,excluded.conta_id,excluded.valor_meta_centavos,excluded.prazo);
    insert into public.transacoes as t (familia_id,id,descricao,tipo,valor_centavos,data,conta_id,destino_id,categoria_id,direcao,status,responsavel,conta_fixa_id,competencia,grupo_parcelas,criado_por)
    select p_familia,x.id,x.descricao,x.tipo,x.valor_centavos,x.data,x.conta_id,x.destino_id,x.categoria_id,x.direcao,x.status,x.responsavel,x.conta_fixa_id,x.competencia,x.grupo_parcelas,v_usuario
    from jsonb_to_recordset(p_dados->'transacoes') as x(id text,descricao text,tipo text,valor_centavos bigint,data date,conta_id text,destino_id text,categoria_id text,direcao text,status text,responsavel text,conta_fixa_id text,competencia date,grupo_parcelas text)
    where not exists (select 1 from public.transacoes t where t.familia_id=p_familia and t.id=x.id and (t.descricao,t.tipo,t.valor_centavos,t.data,t.conta_id,t.destino_id,t.categoria_id,t.direcao,t.status,t.responsavel,t.conta_fixa_id,t.competencia,t.grupo_parcelas) is not distinct from (x.descricao,x.tipo,x.valor_centavos,x.data,x.conta_id,x.destino_id,x.categoria_id,x.direcao,x.status,x.responsavel,x.conta_fixa_id,x.competencia,x.grupo_parcelas))
    on conflict (familia_id,id) do update set descricao=excluded.descricao,tipo=excluded.tipo,valor_centavos=excluded.valor_centavos,data=excluded.data,conta_id=excluded.conta_id,destino_id=excluded.destino_id,categoria_id=excluded.categoria_id,direcao=excluded.direcao,status=excluded.status,responsavel=excluded.responsavel,conta_fixa_id=excluded.conta_fixa_id,competencia=excluded.competencia,grupo_parcelas=excluded.grupo_parcelas
    where (t.descricao,t.tipo,t.valor_centavos,t.data,t.conta_id,t.destino_id,t.categoria_id,t.direcao,t.status,t.responsavel,t.conta_fixa_id,t.competencia,t.grupo_parcelas) is distinct from (excluded.descricao,excluded.tipo,excluded.valor_centavos,excluded.data,excluded.conta_id,excluded.destino_id,excluded.categoria_id,excluded.direcao,excluded.status,excluded.responsavel,excluded.conta_fixa_id,excluded.competencia,excluded.grupo_parcelas);
    update public.familias set pessoa1=p_dados->'familia'->>'pessoa1',pessoa2=p_dados->'familia'->>'pessoa2',meta_economia_centavos=(p_dados->'familia'->>'meta_economia_centavos')::bigint,revisao=v_revisao+1 where id=p_familia;
    return v_revisao+1;
  exception when foreign_key_violation or unique_violation then
    -- Trocas complexas de referências (ex.: restauração de backup): desfaz o bloco e usa o método anterior.
    return public.financas_salvar(p_familia,p_revisao,p_dados);
  end;
end $$;
revoke all on function public.financas_salvar_incremental(uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.financas_salvar_incremental(uuid,bigint,jsonb) to authenticated;
commit;
select proname as funcao from pg_proc join pg_namespace n on n.oid=pronamespace where n.nspname='public' and proname in ('financas_sincronizar','financas_salvar_incremental') order by proname;

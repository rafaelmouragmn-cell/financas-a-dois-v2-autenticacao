/* Persistência online: nenhuma gravação financeira no LocalStorage. */
'use strict';
const DB = (()=>{
  let revision=null;
  const num=v=>{const n=Number(v);if(!Number.isSafeInteger(n))throw Error('Valor fora do intervalo suportado.');return n};
  function decode(d){
    if(!d||!d.familia)throw Error('Resposta do banco inválida.');
    const s={version:1,demo:false,settings:{person1:d.familia.pessoa1,person2:d.familia.pessoa2,savingGoal:num(d.familia.meta_economia_centavos)},
      accounts:d.contas.map(a=>({id:a.id,name:a.nome,type:a.tipo,bank:a.banco,owner:a.responsavel,initial:num(a.saldo_inicial_centavos),date:a.data_saldo_inicial,...(a.tipo==='credit'?{limit:num(a.limite_centavos),due:a.vencimento_dia,close:a.fechamento_dia}:a.tipo==='investment'?{cost:num(a.custo_inicial_centavos)}:{})})),
      categories:d.categorias.map(a=>({id:a.id,name:a.nome,type:a.tipo,limit:num(a.limite_centavos)})),
      recurring:d.contas_fixas.map(a=>({id:a.id,name:a.nome,amount:num(a.valor_centavos),day:a.dia,start:a.inicio.slice(0,7),end:a.fim?.slice(0,7)||'',account:a.conta_id,category:a.categoria_id,owner:a.responsavel})),
      goals:d.metas.map(a=>({id:a.id,name:a.nome,account:a.conta_id,target:num(a.valor_meta_centavos),deadline:a.prazo})),
      transactions:d.transacoes.map(a=>({id:a.id,description:a.descricao,type:a.tipo,amount:num(a.valor_centavos),date:a.data,account:a.conta_id,status:a.status,owner:a.responsavel,...(a.destino_id?{destination:a.destino_id}:{}),...(a.categoria_id?{category:a.categoria_id}:{}),...(a.direcao?{direction:a.direcao}:{}),...(a.conta_fixa_id?{recurring:a.conta_fixa_id,period:a.competencia.slice(0,7)}:{}),...(a.grupo_parcelas?{installment:a.grupo_parcelas}:{})}))};
    // A primeira gravação inicializa as categorias padrão. Revisão protege contra corridas.
    if(num(d.revisao)===0&&!s.categories.length&&!s.accounts.length&&!s.transactions.length&&!s.recurring.length&&!s.goals.length)s.categories=Finance.fresh().categories;
    return Finance.validate(s);
  }
  function encode(s){Finance.validate(s);if(s.demo)throw Error('Backups de demonstração não são aceitos no banco real.');return {
    familia:{pessoa1:s.settings.person1,pessoa2:s.settings.person2,meta_economia_centavos:s.settings.savingGoal},
    contas:s.accounts.map(a=>({id:a.id,nome:a.name,tipo:a.type,banco:a.bank,responsavel:a.owner,saldo_inicial_centavos:a.initial,data_saldo_inicial:a.date,limite_centavos:a.type==='credit'?a.limit:null,vencimento_dia:a.type==='credit'?a.due:null,fechamento_dia:a.type==='credit'?a.close:null,custo_inicial_centavos:a.type==='investment'?a.cost:null})),
    categorias:s.categories.map(a=>({id:a.id,nome:a.name,tipo:a.type,limite_centavos:a.limit})),
    contas_fixas:s.recurring.map(a=>({id:a.id,nome:a.name,valor_centavos:a.amount,dia:a.day,inicio:a.start+'-01',fim:a.end?a.end+'-01':null,conta_id:a.account,categoria_id:a.category,responsavel:a.owner})),
    metas:s.goals.map(a=>({id:a.id,nome:a.name,conta_id:a.account,valor_meta_centavos:a.target,prazo:a.deadline})),
    transacoes:s.transactions.map(a=>({id:a.id,descricao:a.description,tipo:a.type,valor_centavos:a.amount,data:a.date,conta_id:a.account,destino_id:a.type==='transfer'?a.destination:null,categoria_id:['income','expense'].includes(a.type)?a.category:null,direcao:a.type==='adjustment'?a.direction:null,status:a.status,responsavel:a.owner,conta_fixa_id:a.recurring||null,competencia:a.recurring?a.period+'-01':null,grupo_parcelas:a.installment||null}))};
  }
  function accept(d){const s=decode(d);revision=num(d.revisao);return s;}
  async function sync(force=false){
    const before=acessoMembro;
    const {data,error}=await supabaseClient.rpc('financas_sincronizar',{p_familia:before.familia_id,p_revisao:force?null:revision});
    if(error)throw error;
    if(!data?.membro||data.membro.familia_id!==before.familia_id||data.membro.usuario_id!==before.usuario_id)throw Object.assign(Error('Acesso negado'),{code:'42501'});
    const next=data.dados?accept(data.dados):null;
    if(!next&&(force||num(data.revisao)!==revision))throw Error('Resposta de sincronização inválida.');
    acessoMembro=data.membro;
    return {next,memberChanged:['papel','pessoa','email'].some(k=>before[k]!==data.membro[k])};
  }
  async function load(){if(dadosIniciais){const d=dadosIniciais;dadosIniciais=null;return accept(d);}return (await sync(true)).next;}
  async function save(s){if(revision===null)throw Error('Carregue os dados antes de salvar.');const {data,error}=await supabaseClient.rpc('financas_salvar_incremental',{p_familia:acessoMembro.familia_id,p_revisao:revision,p_dados:encode(s)});if(error)throw error;revision=num(data);return s;}
  return {load,sync,save,encode,decode,revision:()=>revision};
})();

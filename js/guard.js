/* Uma chamada autorizada ao servidor por abertura de página. Nenhum cache financeiro persistente. */
let acessoMembro = null;
let dadosIniciais = null;
function mostrarCarregamento(){
    document.body.style.visibility='hidden';
    if(document.getElementById('finance-loading'))return;
    const box=document.createElement('div');box.id='finance-loading';box.setAttribute('role','status');
    box.innerHTML='<div class="finance-loading-inner"><span class="finance-loading-brand">Finanças a Dois</span><span>Carregando seu espaço financeiro…</span><div class="finance-skeleton" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>';
    document.body.append(box);
}
function mostrarPagina(){document.getElementById('finance-loading')?.remove();document.body.style.visibility='visible';}
async function protegerPagina(){
    mostrarCarregamento();
    acessoMembro=null;dadosIniciais=null;
    const {data,error}=await supabaseClient.rpc('financas_sincronizar',{p_familia:null,p_revisao:null});
    if(error){
        if(['42501','PGRST301','PGRST302','PGRST303'].includes(error.code)){window.location.replace('login.html?acesso=negado');return false;}
        throw error;
    }
    if(!data?.membro?.familia_id||!data.dados)throw Error('Resposta de acesso inválida.');
    acessoMembro=data.membro;dadosIniciais=data.dados;return true;
}
// Evita rejeição não tratada antes de init.js iniciar.
const acessoAutorizado=protegerPagina().then(ok=>({ok}),error=>({ok:false,error}));

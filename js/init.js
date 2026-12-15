/* Eventos compartilhados: iniciados somente após a autorização. */
'use strict';
async function iniciarSistema() {
    if (!await acessoAutorizado) return;
    state = F.load();
    $('#main').addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(b)try{handle(b.dataset.action,b.dataset.id)}catch(err){toast(err.message)}});$('#main').addEventListener('input',e=>{let k=e.target.dataset.filter;if(k){filters[k]=e.target.value;const resultados=$('#tx-results');if(resultados)resultados.innerHTML=txTable(filtered())}});$('#month').addEventListener('change',e=>{if(e.target.value){month=e.target.value;render()}});$('#toggle').addEventListener('click',()=>{let open=$('#sidebar').classList.toggle('open');$('#toggle').setAttribute('aria-expanded',open)});$('#form').addEventListener('submit',e=>{e.preventDefault();try{onSave(Object.fromEntries(new FormData(e.target)));$('#dialog').close()}catch(err){$('#form-error').textContent=err.message}});$('#cancel').onclick=$('#close-dialog').onclick=()=>$('#dialog').close();$('#backup-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>10_000_000)throw Error('Backup maior que 10 MB.');const next=F.validate(JSON.parse(await file.text()));if(confirm('Substituir os dados atuais pelo backup selecionado?'))commit(next)}catch(err){toast('Não foi possível importar: '+err.message)}finally{e.target.value=''}});

    const sair = document.getElementById('logout-button');
    sair.addEventListener('click', async () => {
        sair.disabled = true;
        sair.textContent = 'Saindo...';
        try {
            await logout();
        } catch (error) {
            toast('Não foi possível sair. Tente novamente.');
            console.error(error.message);
            sair.disabled = false;
            sair.textContent = 'Sair do sistema';
        }
    });
    window.addEventListener('storage', e => {
        if (e.key === F.key || e.key === null) {
            state = F.load();
            render();
        }
    });
    // Evita exibir uma tela antiga ao usar o botão Voltar após sair.
    window.addEventListener('pagehide', () => {
        document.body.style.visibility = 'hidden';
    });
    window.addEventListener('pageshow', async e => {
        if (e.persisted && await protegerPagina()) {
            state = F.load();
            month = mesSalvo();
            render();
            document.body.style.visibility = 'visible';
        }
    });
    supabaseClient.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
            document.body.style.visibility = 'hidden';
            window.location.replace('login.html');
        }
    });
    render();
    document.body.style.visibility = 'visible';
}

iniciarSistema().catch(error => {
    console.error('Falha ao iniciar o sistema:', error);
    window.location.replace('login.html?acesso=erro');
});

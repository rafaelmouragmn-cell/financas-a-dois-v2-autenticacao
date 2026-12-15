/* Eventos comuns. O banco remoto é a única fonte de dados financeiros. */
'use strict';
async function refreshOnline(){
    if(!state||saving||refreshing||$('#dialog').open||document.hidden)return;
    refreshing=true;
    try{const old=DB.revision();const next=await DB.load();if(old!==DB.revision()){state=next;render();toast('Dados sincronizados.');}}
    catch(e){if(e.code==='42501'){document.body.style.visibility='hidden';window.location.replace('login.html?acesso=negado');}else toast('Sem conexão com o banco. Atualize a página antes de continuar.');}
    finally{refreshing=false;}
}
async function iniciarSistema(){
    if(!await acessoAutorizado)return;
    state=await DB.load();
    const nav=$('#nav');const link=document.createElement('a');link.href='usuarios.html';link.innerHTML='<span>12</span> Usuários';if(page==='users'){link.className='active';link.setAttribute('aria-current','page');}nav.append(link);
    $('#main').addEventListener('click',async e=>{
        const b=e.target.closest('[data-action]');if(!b||saving||refreshing)return;
        try{if(page==='users'&&b.dataset.action.startsWith('user-'))await handleUser(b.dataset.action,b.dataset.id);else await handle(b.dataset.action,b.dataset.id);}
        catch(err){toast(err.message||'Operação não concluída.');}
    });
    $('#main').addEventListener('input',e=>{const k=e.target.dataset.filter;if(k){filters[k]=e.target.value;const r=$('#tx-results');if(r)r.innerHTML=txTable(filtered());}});
    $('#month').addEventListener('change',e=>{if(e.target.value){month=e.target.value;render();}});
    $('#toggle').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#toggle').setAttribute('aria-expanded',open);});
    let submitting=false;
    $('#form').addEventListener('submit',async e=>{
        e.preventDefault();if(submitting)return;submitting=true;$('#save').disabled=true;$('#save').textContent='Salvando...';$('#form-error').textContent='';
        try{await onSave(Object.fromEntries(new FormData(e.target)));$('#dialog').close();$('#fields').replaceChildren();}
        catch(err){$('#form-error').textContent=err.message||'Não foi possível salvar.';}
        finally{submitting=false;$('#save').disabled=false;$('#save').textContent='Salvar';}
    });
    $('#cancel').onclick=$('#close-dialog').onclick=()=>{if(!submitting){$('#dialog').close();$('#fields').replaceChildren();}};
    $('#dialog').addEventListener('cancel',e=>{if(submitting)e.preventDefault();else $('#fields').replaceChildren();});
    $('#backup-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(acessoMembro.papel!=='admin')throw Error('Somente administradores.');if(file.size>10_000_000)throw Error('Backup maior que 10 MB.');const next=F.validate(JSON.parse(await file.text()));if(next.demo)throw Error('Não importe uma demonstração para a família real.');if(confirm('Substituir os dados ONLINE desta família pelo backup? Todos os dispositivos serão afetados. Exporte uma cópia antes.'))await commit(next);}catch(err){toast('Não foi possível importar: '+err.message);}finally{e.target.value='';}});
    const sair=$('#logout-button');sair.addEventListener('click',async()=>{if(saving||submitting){toast('Aguarde a gravação terminar.');return;}sair.disabled=true;sair.textContent='Saindo...';try{await logout();}catch(error){toast('Não foi possível sair. Tente novamente.');sair.disabled=false;sair.textContent='Sair do sistema';}});
    window.addEventListener('pagehide',()=>{document.body.style.visibility='hidden';});
    window.addEventListener('pageshow',async e=>{if(e.persisted){try{if(await protegerPagina()){state=await DB.load();month=mesSalvo();render();document.body.style.visibility='visible';if(page==='users')await loadUsers();}}catch(err){mostrarFalha(err);}}});
    window.addEventListener('focus',refreshOnline);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshOnline();});
    setInterval(refreshOnline,20000);
    supabaseClient.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){document.body.style.visibility='hidden';window.location.replace('login.html');}});
    render();document.body.style.visibility='visible';if(page==='users')await loadUsers();
}
function mostrarFalha(error){
    console.error('Falha de conexão:',error.code||error.message);
    const box=document.createElement('main');box.style.cssText='max-width:620px;margin:60px auto;padding:24px;background:white;border-radius:12px';
    const h=document.createElement('h2');h.textContent='Não foi possível carregar o banco de dados';const p=document.createElement('p');p.textContent='Confira a conexão e se a migração 20261215_online.sql foi executada no Supabase. Nenhum dado financeiro foi gravado.';
    const b=document.createElement('button');b.textContent='Tentar novamente';b.onclick=()=>location.reload();const a=document.createElement('a');a.href='login.html';a.textContent=' Voltar ao login';box.append(h,p,b,a);document.body.replaceChildren(box);document.body.style.visibility='visible';
}
iniciarSistema().catch(mostrarFalha);

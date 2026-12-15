'use strict';
let members=[];
function renderPage(){
    preencher('minha-conta',row('E-mail',acessoMembro.email||'')+row('Permissão',acessoMembro.papel==='admin'?'Administrador':'Membro')+btn('Alterar minha senha','user-password','','secondary'));
    $('#admin-users').hidden=acessoMembro.papel!=='admin';
}
async function adminCall(action,extra={}){
    const {data,error}=await supabaseClient.functions.invoke('gerenciar-usuarios',{body:{action,familia_id:acessoMembro.familia_id,...extra}});
    if(error){let msg='Não foi possível acessar o gerenciamento de usuários. Confira a Edge Function.';try{const detail=await error.context?.json();if(detail?.error)msg=detail.error;}catch{}throw Error(msg);}
    if(data?.error)throw Error(data.error);return data;
}
async function loadUsers(){if(acessoMembro.papel!=='admin')return;const list=$('#users-list');list.textContent='Carregando usuários...';try{const result=await adminCall('list');members=result.members||[];list.innerHTML=table(['Nome','E-mail','Pessoa','Permissão','Ações'],members.map(m=>[esc(m.nome),esc(m.email),esc(m.pessoa==='p1'?'Pessoa 1':'Pessoa 2'),esc(m.papel==='admin'?'Administrador':'Membro'),m.usuario_id===acessoMembro.usuario_id?'Sua conta':m.pessoa==='p1'?'Administrador principal':actions(btn('Editar','user-edit',m.usuario_id,'secondary small'),btn('Excluir acesso','user-delete',m.usuario_id,'danger small'))]));const b=$('[data-action="user-add"]');b.disabled=members.length>=2;}catch(e){list.textContent=e.message;}}
async function handleUser(action,id){
    if(action==='user-password'){show('Alterar minha senha',field('Nova senha (mínimo 12 caracteres)','password','',{type:'password',full:true})+field('Confirme a senha','confirm','',{type:'password',full:true}),async d=>{if(d.password.length<12||d.password!==d.confirm)throw Error('Use 12 caracteres ou mais e confirme a mesma senha.');const {error}=await supabaseClient.auth.updateUser({password:d.password});if(error)throw error;toast('Senha alterada.');});return;}
    if(acessoMembro.papel!=='admin')throw Error('Somente administradores.');
    if(action==='user-refresh')return loadUsers();
    if(action==='user-add'){
        if(members.length>=2)throw Error('As duas vagas estão ocupadas.');
        show('Cadastrar usuário',field('Nome','nome','',{full:true})+field('E-mail','email','',{type:'email',full:true})+field('Senha inicial (mínimo 12 caracteres)','password','',{type:'password',full:true})+select('Permissão','papel','membro',[['membro','Membro'],['admin','Administrador']],true),async d=>{if(d.password.length<12)throw Error('Use uma senha inicial de pelo menos 12 caracteres.');await adminCall('create',d);await loadUsers();toast('Usuário cadastrado.');});return;
    }
    const m=members.find(x=>x.usuario_id===id);if(!m||id===acessoMembro.usuario_id||m.pessoa==='p1')throw Error('Operação não permitida.');
    if(action==='user-edit'){show('Editar usuário',field('Nome','nome',m.nome,{full:true})+select('Permissão','papel',m.papel,[['membro','Membro'],['admin','Administrador']],true),async d=>{await adminCall('update',{id,...d});await loadUsers();toast('Usuário atualizado.');});return;}
    if(action==='user-delete'&&confirm('Revogar o acesso de '+m.nome+'? O histórico financeiro será preservado.')){await adminCall('remove',{id});await loadUsers();toast('Acesso excluído.');}
}

// Supabase Edge Function. Chave privilegiada existe somente no ambiente do servidor.
import { createClient } from 'npm:@supabase/supabase-js@2';
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
const uuid=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const role=(v:unknown)=>v==='admin'||v==='membro';
Deno.serve(async(req)=>{
  if(req.method==='OPTIONS')return new Response(null,{headers:cors});
  if(req.method!=='POST')return reply({error:'Método inválido.'},405);
  try{
    const token=req.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if(!token)return reply({error:'Sessão necessária.'},401);
    const url=Deno.env.get('SUPABASE_URL'),secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if(!url||!secret)return reply({error:'Função não configurada.'},503);
    const server=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:auth,error:authError}=await server.auth.getUser(token);
    if(authError||!auth.user)return reply({error:'Sessão inválida.'},401);
    const body=await req.json();const familia=body.familia_id;
    if(!uuid(familia))return reply({error:'Família inválida.'},400);
    // Nunca confiar no papel enviado pelo navegador. Consultar vínculo real no banco.
    const {data:actor,error:actorError}=await server.from('membros').select('papel,pessoa').eq('familia_id',familia).eq('usuario_id',auth.user.id).maybeSingle();
    if(actorError||actor?.papel!=='admin')return reply({error:'Somente o administrador desta família pode gerenciar usuários.'},403);
    const {data:rows,error:rowsError}=await server.from('membros').select('usuario_id,papel,pessoa,nome_exibicao').eq('familia_id',familia);
    if(rowsError)return reply({error:'Não foi possível consultar membros.'},500);
    const {data:family,error:familyError}=await server.from('familias').select('pessoa1,pessoa2').eq('id',familia).single();
    if(familyError)return reply({error:'Família não encontrada.'},404);
    if(body.action==='list'){
      const members=[];
      for(const r of rows){const {data,error}=await server.auth.admin.getUserById(r.usuario_id);if(error)return reply({error:'Não foi possível consultar os usuários.'},500);members.push({usuario_id:r.usuario_id,pessoa:r.pessoa,papel:r.papel,nome:r.nome_exibicao||(r.pessoa==='p1'?family.pessoa1:family.pessoa2),email:data.user?.email||''});}
      return reply({members});
    }
    // Cadastro de uma segunda conta. A restrição UNIQUE da tabela protege a vaga de corridas.
    if(body.action==='create'){
      const nome=typeof body.nome==='string'?body.nome.trim():'';const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';const password=body.password;
      if(!nome||nome.length>120||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||typeof password!=='string'||password.length<12||password.length>120||!role(body.papel))return reply({error:'Preencha nome, e-mail e uma senha de 12 a 120 caracteres.'},400);
      const pessoa=['p1','p2'].find(p=>!rows.some(r=>r.pessoa===p));if(!pessoa)return reply({error:'As duas vagas estão ocupadas.'},409);
      const {data,error}=await server.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{display_name:nome}});
      if(error||!data.user)return reply({error:'Não foi possível criar o usuário. Confira se o e-mail já está cadastrado e a política de senha.'},400);
      const {error:linkError}=await server.from('membros').insert({familia_id:familia,usuario_id:data.user.id,papel:body.papel,pessoa,nome_exibicao:nome});
      if(linkError){const cleanup=await server.auth.admin.deleteUser(data.user.id);return reply({error:cleanup.error?'O vínculo falhou. Remova o usuário sem vínculo no painel Auth antes de tentar novamente.':'O vínculo falhou; o cadastro foi revertido. Confira se a vaga ainda está livre.'},409);}
      return reply({ok:true});
    }
    if(!uuid(body.id)||body.id===auth.user.id||!rows.some(r=>r.usuario_id===body.id&&r.pessoa!=='p1'))return reply({error:'Usuário não autorizado para esta operação.'},403);
    if(body.action==='update'){
      const nome=typeof body.nome==='string'?body.nome.trim():'';if(!nome||nome.length>120||!role(body.papel))return reply({error:'Nome ou permissão inválidos.'},400);
      const {error}=await server.from('membros').update({nome_exibicao:nome,papel:body.papel}).eq('familia_id',familia).eq('usuario_id',body.id);
      if(error)return reply({error:'Não foi possível atualizar o membro.'},500);return reply({ok:true});
    }
    if(body.action==='remove'){
      // Excluir apenas o vínculo: não apagar credencial global nem registros financeiros.
      const {error}=await server.from('membros').delete().eq('familia_id',familia).eq('usuario_id',body.id);
      if(error)return reply({error:'Não foi possível revogar o acesso.'},500);return reply({ok:true});
    }
    return reply({error:'Operação desconhecida.'},400);
  }catch(_error){return reply({error:'Não foi possível concluir a operação.'},500);}
});

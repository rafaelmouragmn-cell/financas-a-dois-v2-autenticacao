'use strict';
const F=Finance,$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=F.money;
let state=null,month=mesSalvo(),page=document.body.dataset.page,filters={search:'',type:'',category:'',account:'',owner:'',status:''},onSave=null,timer;
/* O mês selecionado acompanha a navegação nesta aba. Dados financeiros carregados do PostgreSQL. */
function mesSalvo(){try{const m=sessionStorage.getItem('financas-mes');if(/^\d{4}-\d{2}$/.test(m||''))return m;}catch{}return F.today().slice(0,7);}
function salvarMes(){try{sessionStorage.setItem('financas-mes',month);}catch{}}
const owners=()=>[['couple','Casal'],['p1',state.settings.person1],['p2',state.settings.person2]],owner=id=>owners().find(x=>x[0]===id)?.[1]||id,acc=id=>state.accounts.find(a=>a.id===id),cat=id=>state.categories.find(a=>a.id===id),name=id=>acc(id)?.name||'—',sum=(arr,fn)=>arr.reduce((a,x)=>a+fn(x),0),current=()=>F.today().slice(0,7),asOf=()=>month===current()?F.today():F.end(month),balance=a=>F.balance(state,a.id,asOf()),byType=t=>state.accounts.filter(a=>a.type===t),total=t=>sum(byType(t),balance),tot=()=>F.totals(state,month),prev=()=>F.totals(state,F.shift(month,-1)),fmtDate=d=>d?d.split('-').reverse().join('/'):'—',fmtMonth=m=>new Date(m+'-01T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}),pct=n=>`${(n*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`,empty=s=>`<div class="empty">${esc(s)}</div>`;
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),3000)}
let saving=false, refreshing=false;
async function commit(next=state){
  if(saving||refreshing)throw Error('Aguarde a sincronização e tente novamente.');
  saving=true;
  try{await DB.save(next);state=next;render();toast('Alterações salvas no banco.');}
  catch(e){if(e.code==='40001'||String(e.message).includes('CONFLITO_REVISAO')){state=await DB.load();render();throw Error('Outro dispositivo alterou os dados. Feche o formulário e reabra para editar a versão atual.');}throw e;}
  finally{saving=false;}
}
function mutate(fn){const draft=structuredClone(state);fn(draft);return commit(draft)}
function closeMenu(){$('#sidebar').classList.remove('open');$('#toggle').setAttribute('aria-expanded','false')}
function preencher(id,html){const el=document.getElementById(id);if(!el)throw Error('Elemento da página não encontrado: '+id);el.innerHTML=html;}
function render(){
    $('#profile-name').textContent=state.settings.person1+' + '+state.settings.person2;
    $('#month').value=month;
    salvarMes();
    renderPage();
}

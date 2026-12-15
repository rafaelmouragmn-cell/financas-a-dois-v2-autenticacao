/* Dashboard: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    const t=tot(),p=prev(),difference=t.saving-p.saving,catlist=categoryBreakdown(),top=catlist.slice(0,3),rest=sum(catlist.slice(3),x=>x[1]),due=F.scheduled(state,month).filter(r=>!r.paid).sort((a,b)=>a.due.localeCompare(b.due)),pat=total('bank')+total('box')+total('investment')+total('credit');
    if(rest)top.push(['Demais categorias',rest]);
    preencher('dashboard-1-1', !state.accounts.length?`<div class="notice"><span><b>Bem-vindos!</b> Comecem cadastrando uma conta ou explorem o sistema com dados fictícios.</span>${actions(btn('Cadastrar conta','new-account'),btn('Carregar exemplo','demo','','secondary'))}</div>`:'');
    preencher('dashboard-2-2', state.demo?`<div class="notice"><span>Modo demonstração · valores fictícios.</span>${btn('Começar do zero','reset','','secondary small')}</div>`:'');
    preencher('patrimonio-liquido-3', metric('Patrimônio líquido',money(pat),'Contas + reservas + investimentos − dívidas',true));
    preencher('receitas-do-mes-4', metric('Receitas do mês',money(t.income),delta(t.income,p.income)));
    preencher('despesas-do-mes-5', metric('Despesas do mês',money(t.expense),delta(t.expense,p.expense),false,t.expense>p.expense));
    preencher('economia-do-mes-6', metric('Economia do mês',money(t.saving),`${pct(t.rate)} da renda poupada`,false,t.saving<0));
    preencher('fluxo-financeiro-1-7', barChart(history()));
    preencher('gastos-por-categoria-8', breakdown(top));
    preencher('contas-e-reservas-9', byType('bank').map(a=>row(a.name+' · '+owner(a.owner),money(balance(a)),(F.banks[a.bank]||F.banks.Outro)[1])).join(''));
    preencher('contas-e-reservas-10', row('Caixinhas',money(total('box')),'var(--green)'));
    preencher('contas-e-reservas-11', row('Investimentos',money(total('investment')),'var(--blue)'));
    preencher('contas-e-reservas-12', row('Dívidas dos cartões',money(Math.max(0,-total('credit'))),'var(--red)'));
    preencher('proximos-vencimentos-13', due.slice(0,4).map(r=>row(fmtDate(r.due).slice(0,5)+' · '+r.name,money(r.amount))).join(''));
    preencher('proximos-vencimentos-14', due.length?`<p class="good section-note">${money(sum(due,r=>r.amount))} em aberto</p>`:empty('Nenhuma conta fixa em aberto.'));
    preencher('dashboard-8-15', difference>=0?'Economia aumentou em':'Economia caiu em');
    preencher('dashboard-9-16', money(Math.abs(difference)));
    preencher('dashboard-10-17', esc(fmtMonth(F.shift(month,-1))));
    preencher('dashboard-11-18', money(p.saving));
    preencher('dashboard-12-19', esc(fmtMonth(month)));
    preencher('dashboard-13-20', money(t.saving));
}

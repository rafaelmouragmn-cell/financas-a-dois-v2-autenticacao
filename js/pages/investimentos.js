/* Investimentos: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    const items=byType('investment'),v=total('investment'),cost=sum(items,a=>F.portfolioCost(state,a));
    preencher('valor-atual-1', metric('Valor atual',money(v),'Saldo atualizado manualmente',true));
    preencher('capital-liquido-2', metric('Capital líquido',money(cost),'Aportes menos resgates'));
    preencher('diferenca-patrimonial-3', metric('Diferença patrimonial',money(v-cost),'Estimativa simples, não rentabilidade anual'));
    preencher('investimentos-1-4', items.map(a=>`<section class="card"><div class="bank-head">${bankLogo(a)}<div><h2>${esc(a.name)}</h2><p class="sub">${esc(a.bank)}</p></div></div><div class="balance">${money(balance(a))}</div>${row('Capital líquido',money(F.portfolioCost(state,a)))}${row('Diferença',money(balance(a)-F.portfolioCost(state,a)))}${actions(btn('Aportar','deposit',a.id,'small'),btn('Resgatar','withdraw',a.id,'secondary small'),btn('Atualizar saldo','adjust',a.id,'secondary small'),btn('Editar','edit-account',a.id,'secondary small'),btn('Excluir','delete-account',a.id,'danger small'))}</section>`).join('')||empty('Nenhum investimento cadastrado.'));
    preencher('movimentacoes-5', txTable(F.transactions(state,month).filter(t=>acc(t.account)?.type==='investment'||acc(t.destination)?.type==='investment')));
}

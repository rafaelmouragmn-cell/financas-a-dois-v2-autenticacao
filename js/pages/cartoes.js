/* Cartões de crédito: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    
    preencher('saldo-devedor-1', metric('Saldo devedor',money(Math.max(0,-total('credit'))),'Compras − pagamentos'));
    preencher('limite-disponivel-2', metric('Limite disponível',money(sum(byType('credit'),a=>a.limit+F.balance(state,a.id,F.today(),true))),'Inclui parcelas futuras'));
    preencher('parcelas-futuras-3', metric('Parcelas futuras',money(sum(state.transactions.filter(t=>t.installment&&t.date>F.today()&&acc(t.account)?.type==='credit'),t=>t.amount)),'Compras já registradas'));
    preencher('cartoes-de-credito-1-4', byType('credit').map(a=>`<section class="card"><div class="credit-card" style="background:${(F.banks[a.bank]||F.banks.Outro)[1]}"><b>${esc(a.bank)}</b><strong>${money(-balance(a))}</strong><span>${esc(a.name)} • ${esc(owner(a.owner))}</span></div>${row('Limite total',money(a.limit))}${row('Vencimento','Dia '+a.due)}${row('Fechamento','Dia '+a.close)}${progress(-F.balance(state,a.id,F.today(),true)/Math.max(1,a.limit))}${actions(btn('Nova compra','card-purchase',a.id,'small'),btn('Pagar fatura','pay-card',a.id,'small'),btn('Editar','edit-account',a.id,'secondary small'),btn('Excluir','delete-account',a.id,'danger small'))}</section>`).join('')||empty('Nenhum cartão cadastrado.'));
    preencher('compras-e-pagamentos-5', txTable(F.transactions(state,month).filter(t=>acc(t.account)?.type==='credit'||acc(t.destination)?.type==='credit')));
}

/* Contas bancárias: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    
    preencher('saldo-disponivel-1', metric('Saldo disponível',money(total('bank')),'Contas correntes',true));
    preencher('reservado-2', metric('Reservado',money(total('box')),'Caixinhas'));
    preencher('investido-3', metric('Investido',money(total('investment')),'Carteira'));
    preencher('contas-bancarias-1-4', byType('bank').map(a=>`<section class="card"><div class="bank-head">${bankLogo(a)}<div><h2>${esc(a.name)}</h2><p class="sub">${esc(owner(a.owner))} · ${esc(a.bank)}</p></div></div><p class="sub">Saldo disponível</p><div class="balance">${money(balance(a))}</div>${actions(btn('Transferir','move',a.id,'small'),btn('Editar','edit-account',a.id,'secondary small'),btn('Excluir','delete-account',a.id,'danger small'))}</section>`).join('')||empty('Cadastrem a primeira conta.'));
    preencher('transferencias-5', txTable(F.transactions(state,month).filter(t=>t.type==='transfer')));
}

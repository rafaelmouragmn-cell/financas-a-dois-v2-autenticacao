/* Caixinhas: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    
    preencher('total-reservado-1', metric('Total reservado',money(total('box')),'Caixinhas ativas',true));
    preencher('aportes-liquidos-do-mes-2', metric('Aportes líquidos do mês',money(sum(F.transactions(state,month).filter(t=>t.status==='paid'&&t.type==='transfer'),t=>(acc(t.destination)?.type==='box'?t.amount:0)-(acc(t.account)?.type==='box'?t.amount:0))),'Transferências internas'));
    preencher('disponivel-3', metric('Disponível',money(total('bank')),'Fora das reservas'));
    preencher('caixinhas-1-4', byType('box').map(a=>goalCard(a,state.goals.find(g=>g.account===a.id))).join('')||empty('Criem uma caixinha para começar.'));
    preencher('historico-de-aportes-e-resgates-5', txTable(F.transactions(state,month).filter(t=>acc(t.account)?.type==='box'||acc(t.destination)?.type==='box')));
}

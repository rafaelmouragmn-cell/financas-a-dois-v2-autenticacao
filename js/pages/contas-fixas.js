/* Contas fixas: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    const list=F.scheduled(state,month),paid=sum(list.filter(x=>x.paid),x=>x.amount),all=sum(list,x=>x.amount);
    preencher('total-mensal-1', metric('Total mensal',money(all),'Contas recorrentes'));
    preencher('ja-pagas-2', metric('Já pagas',money(paid),'Confirmadas'));
    preencher('a-pagar-3', metric('A pagar',money(all-paid),'Em aberto'));
    preencher('agenda-de-pagamentos-4', table(['Conta','Categoria','Vencimento','Responsável','Valor','Situação','Ações'],list.map(r=>[esc(r.name),esc(cat(r.category)?.name),fmtDate(r.due),esc(owner(r.owner)),money(r.amount),r.paid?pill('Pago'):pill(r.due<F.today()?'Vencida':'A vencer',r.due<F.today()?'overdue':'pending'),actions(!r.paid?btn('Pagar','pay-recurring',r.id,'small'):'',btn('Editar','edit-recurring',r.id,'secondary small'),btn('Encerrar','end-recurring',r.id,'danger small'))])));
    preencher('todas-as-recorrencias-5', table(['Conta','Início','Fim','Valor','Ações'],state.recurring.map(r=>[esc(r.name),esc(r.start),esc(r.end||'—'),money(r.amount),actions(btn('Editar','edit-recurring',r.id,'secondary small'),btn('Excluir','delete-recurring',r.id,'danger small'))])));
}

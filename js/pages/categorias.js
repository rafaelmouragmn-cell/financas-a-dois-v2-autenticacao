/* Categorias: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    const exp=state.categories.filter(c=>c.type==='expense'),planned=sum(exp,c=>c.limit),spent=sum(exp,c=>F.categoryTotal(state,month,c.id));
    preencher('orcamento-1', metric('Orçamento',money(planned),'Limites cadastrados'));
    preencher('gastos-2', metric('Gastos',money(spent),'Confirmados no mês'));
    preencher('saldo-do-orcamento-3', metric('Saldo do orçamento',money(planned-spent),'Limite − despesas',false,planned<spent));
    preencher('categorias-de-despesas-4', table(['Categoria','Gasto no mês','Limite mensal','Disponível','Progresso','Ações'],exp.map(c=>{let v=F.categoryTotal(state,month,c.id);return [esc(c.name),money(v),c.limit?money(c.limit):'Sem limite',c.limit?money(c.limit-v):'—',c.limit?progress(v/c.limit,v>c.limit?'var(--red)':'var(--green)'):'—',actions(btn('Editar','edit-category',c.id,'secondary small'),btn('Excluir','delete-category',c.id,'danger small'))]})));
    preencher('categorias-de-receitas-5', table(['Categoria','Ações'],state.categories.filter(c=>c.type==='income').map(c=>[esc(c.name),actions(btn('Editar','edit-category',c.id,'secondary small'),btn('Excluir','delete-category',c.id,'danger small'))])));
}

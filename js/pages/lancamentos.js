/* Lançamentos: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    const t=tot();
    preencher('receitas-1', metric('Receitas',money(t.income),'Confirmadas'));
    preencher('despesas-2', metric('Despesas',money(t.expense),'Confirmadas'));
    preencher('economia-3', metric('Economia',money(t.saving),'Receitas − despesas'));
    preencher('pendentes-4', metric('Pendentes',money(sum(F.transactions(state,month).filter(t=>t.status==='pending'&&t.type==='expense'),t=>t.amount)),'Aguardando confirmação'));
    preencherFiltros();
    preencher('tx-results', txTable(filtered()));
}

function preencherFiltros(){
    $('[data-filter="search"]').value=filters.search;
    const opcoes={type:[['','Todos os tipos'],['income','Receitas'],['expense','Despesas'],['transfer','Transferências'],['adjustment','Ajustes']],category:[['','Todas categorias'],...state.categories.map(c=>[c.id,c.name])],account:[['','Todas contas'],...state.accounts.map(a=>[a.id,a.name])],owner:[['','Todos responsáveis'],...owners()],status:[['','Todos status'],['paid','Confirmados'],['pending','Pendentes']]};
    for(const [key,items] of Object.entries(opcoes)) $('[data-filter="'+key+'"]').innerHTML=optionHTML(items,filters[key]);
}

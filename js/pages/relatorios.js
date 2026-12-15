/* Relatórios: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    const t=tot(),p=prev(),byOwner=owners().map(([id,label])=>[label,sum(F.transactions(state,month).filter(t=>t.type==='expense'&&t.status==='paid'&&t.owner===id),t=>t.amount)]);
    preencher('receitas-1', metric('Receitas',money(t.income),delta(t.income,p.income)));
    preencher('despesas-2', metric('Despesas',money(t.expense),delta(t.expense,p.expense)));
    preencher('economia-3', metric('Economia',money(t.saving),delta(t.saving,p.saving)));
    preencher('taxa-de-economia-4', metric('Taxa de economia',pct(t.rate),`${((t.rate-p.rate)*100).toFixed(1)} p.p. vs. anterior`));
    preencher('comparativo-mensal-5', barChart(history()));
    preencher('despesas-por-responsavel-6', breakdown(byOwner));
    preencher('mes-anterior-mes-atual-7', table(['Indicador',fmtMonth(F.shift(month,-1)),fmtMonth(month),'Diferença'],[['Receitas',p.income,t.income],['Despesas',p.expense,t.expense],['Economia',p.saving,t.saving]].map(x=>[x[0],money(x[1]),money(x[2]),money(x[2]-x[1])])));
    preencher('despesas-por-categoria-8', breakdown(categoryBreakdown()));
}

/* Metas: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    const g=state.goals,amount=sum(g,x=>balance(acc(x.account))),target=sum(g,x=>x.target);
    preencher('metas-ativas-1', metric('Metas ativas',String(g.length),'Planejamento do casal'));
    preencher('progresso-total-2', metric('Progresso total',money(amount),`De ${money(target)}`));
    preencher('economia-do-mes-3', metric('Economia do mês',money(tot().saving),`Meta ${money(state.settings.savingGoal)}`));
    preencher('metas-1-4', g.map(x=>goalCard(acc(x.account),x)).join('')||empty('Criem uma meta e vinculem uma caixinha.'));
}

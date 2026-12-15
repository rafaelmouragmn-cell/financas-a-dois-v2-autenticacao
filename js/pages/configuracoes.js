/* Configurações: atualiza somente os dados dinâmicos desta página. */
'use strict';
function renderPage() {
    
    preencher('pessoas-do-espaco-1', row('Pessoa 1',state.settings.person1));
    preencher('pessoas-do-espaco-2', row('Pessoa 2',state.settings.person2));
    preencher('pessoas-do-espaco-3', btn('Editar perfis','settings','','secondary'));
    preencher('preferencias-4', row('Moeda','Real brasileiro (BRL)'));
    preencher('preferencias-5', row('Meta mensal de economia',money(state.settings.savingGoal)));
    preencher('preferencias-6', btn('Editar preferências','settings','','secondary'));
    preencher('dados-e-seguranca-1-7', btn('Exportar CSV do mês','export-csv'));
    preencher('dados-e-seguranca-2-8', btn('Exportar backup JSON','backup','','secondary'));
    preencher('dados-e-seguranca-3-9', btn('Importar backup','import','','secondary'));
    preencher('dados-e-seguranca-4-10', btn('Carregar demonstração','demo','','secondary'));
    preencher('dados-e-seguranca-5-11', btn('Limpar todos os dados','reset','','danger'));
}

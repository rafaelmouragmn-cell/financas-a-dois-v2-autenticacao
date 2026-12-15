# Finanças a Dois — versão 1.2 — autenticação e páginas separadas

Sistema de finanças pessoais para um casal, baseado no protótipo do Figma. HTML5, CSS3 e JavaScript puro; sem necessidade de npm; requer internet para autenticação pelo Supabase e carregamento de sua biblioteca.

## Como abrir no VS Code

1. Extraia o arquivo ZIP inteiro.
2. No VS Code, abra a pasta `financas-a-dois-v2` (Arquivo > Abrir Pasta).
3. Instale a extensão Live Server, se ainda não tiver.
4. Clique com o botão direito em `login.html` > Open with Live Server. Entre com o usuário cadastrado no Supabase.
5. No Dashboard, cadastre uma conta ou clique em **Carregar exemplo** para testar os dados fictícios.

Use Live Server para que todas as páginas compartilhem a mesma origem. Abrir arquivos diretamente pelo protocolo file:// pode gerar armazenamentos diferentes entre páginas. O LocalStorage depende da origem e do perfil de navegador.

## Estrutura (MPA — Multi-Page Application)

Cada tela agora tem seu próprio arquivo HTML, com cabeçalho, menu, seções e pontos de atualização dos dados. Os links do menu navegam de verdade entre arquivos; não há roteador por hash. O JavaScript preenche valores, tabelas e listas dinâmicas, sem reconstruir a página inteira.

```
financas-a-dois-v2/
├── login.html             # Autenticação
├── index.html             # Dashboard
├── lancamentos.html       # Receitas, despesas e transferências
├── contas.html            # Contas bancárias
├── cartoes.html           # Cartões de crédito
├── contas-fixas.html      # Recorrências
├── caixinhas.html         # Reservas
├── metas.html             # Objetivos
├── investimentos.html    # Carteira
├── categorias.html        # Categorias e orçamento
├── relatorios.html        # Comparações
├── configuracoes.html     # Preferências e backups
├── css/
│   ├── global.css         # Tema e componentes visuais
│   ├── login.css          # Tela de login
│   └── responsivo.css     # Regras para celulares
└── js/
    ├── supabase.js        # Cliente Supabase (chave pública)
    ├── auth.js            # Login e logout
    ├── guard.js           # Autenticação e vínculo com família
    ├── login.js           # Formulário de login
    ├── model.js           # Dados, armazenamento, cálculos
    ├── core.js            # Estado compartilhado e renderização
    ├── components.js      # Tabelas, cartões, gráficos, filtros
    ├── forms.js           # Formulários e validações
    ├── actions.js         # Ações, exclusões e exportações
    ├── init.js            # Eventos comuns e inicialização
    └── pages/             # Um arquivo JS por tela
```

Para mudar títulos, seções ou links, edite o HTML da tela. Para mudar seus dados dinâmicos, edite o JS correspondente em `js/pages/`. O CSS global mantém a mesma identidade visual em todas as páginas. O menu e a estrutura do diálogo aparecem em cada HTML, para facilitar o estudo; os comportamentos e estilos são compartilhados.

A chave do LocalStorage permanece `financas-a-dois-v1`, igual à versão anterior. Ao trocar de pasta ou endereço, faça um backup JSON da versão antiga e importe na nova em Configurações. O mês selecionado é mantido na navegação da mesma aba via SessionStorage.

## Fluxos de uso

- Cadastre suas contas com saldo inicial e data de referência. Registre os movimentos posteriores a essa data, evitando contar duas vezes o saldo inicial.
- Lance despesas, receitas, transferências e ajustes. Selecione categoria, conta, responsável e situação. Pendentes não alteram saldos até serem confirmados.
- Contas fixas aparecem a cada mês. O botão Pagar gera um lançamento de despesa associado àquele mês. Para desfazer, exclua o pagamento em Lançamentos.
- Caixinhas e investimentos são registros de saldos separados. Guardar, resgatar e aportar são transferências internas, não despesas.
- Metas são vinculadas a uma caixinha, sem duplicar seu saldo. Configure o valor desejado e o prazo.
- Cadastre cartões, limite, fechamento e vencimento. Em Nova compra, informe o valor total e a quantidade de parcelas. O sistema divide o valor em centavos e registra as parcelas nos meses correspondentes. Pagar fatura é uma transferência da conta para o cartão.
- O fechamento e o vencimento são informações de referência, não existe motor de fechamento de faturas por ciclo; a dívida exibida considera as parcelas com data até o dia de referência e o limite inclui parcelas futuras. Relatórios de compras são por mês de reconhecimento da parcela, não regime de caixa puro.
- Atualize o valor atual dos investimentos manualmente. A diferença entre valor atual e capital líquido é uma estimativa simples (não é rentabilidade anual, nem calcula IR, taxas ou preços de mercado).
- Selecione o mês no topo. Os indicadores de receitas e despesas consideram lançamentos confirmados no mês selecionado. Os saldos consideram a data de referência (hoje, para o mês atual; final do mês, para os demais). Registros futuros confirmados são projeções no relatório mensal.
- Em Configurações, altere os nomes dos responsáveis, defina uma meta mensal, exporte CSV ou JSON e importe um backup.

## Limitações e cuidados

- Esta versão usa Supabase Auth para login e verifica o vínculo com a família, mas os dados financeiros ainda ficam no LocalStorage, sem criptografia ou sincronização. A proteção visual não protege o armazenamento local de quem tem acesso ao mesmo navegador. Não insira senhas, dados completos de cartão ou credenciais bancárias.
- O sistema não se conecta a bancos. As marcas bancárias são identificações tipográficas simplificadas, não logos oficiais.
- Dados ficam no navegador e podem ser perdidos ao limpar dados do site, trocar de dispositivo, perfil ou endereço. Faça backups JSON. O CSV serve para análise, não restauração.
- A opção Carregar demonstração substitui os dados atuais após confirmação. Começar do zero também apaga os dados após confirmação.
- Ainda é uma versão inicial de uso pessoal; revise os valores e concilie com extratos. Alterações retroativas podem gerar inconsistências de saldo. Não há integração automática, conciliação, controle de concorrência ou armazenamento financeiro remoto.
- Próxima etapa: integrar os dados financeiros ao PostgreSQL, validar permissões e políticas RLS com usuários reais e implementar sincronização.

## Validação

A refatoração preserva o modelo e as regras financeiras da versão anterior. Os scripts foram verificados com Node.js e os vínculos entre páginas e arquivos foram conferidos. O navegador de testes apresentou restrições de navegação local; valide os fluxos completos via Live Server antes de usar informações reais. O login e a verificação de membro foram integrados; a persistência financeira ainda é local. A autenticação precisa ser testada no projeto Supabase real pelo usuário.

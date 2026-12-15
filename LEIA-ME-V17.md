# Finanças a Dois — V1.7 Performance

Atualização incremental para a V1.6 publicada. Não envie a pasta externa do ZIP: envie seu conteúdo para a raiz do repositório.

## Ordem obrigatória
1. Antes de instalar, exporte um backup JSON em Configurações e guarde-o em local privado. Não envie backups ao GitHub.
2. No Supabase do projeto existente, abra SQL Editor > nova consulta e execute integralmente `supabase/migrations/20261215_performance.sql`. O SQL cria duas funções, não modifica registros nem remove as funções anteriores ao instalar. O resultado esperado contém `financas_salvar_incremental` e `financas_sincronizar`. Se houver erro, não publique os arquivos JS.
3. No GitHub, envie o conteúdo do ZIP na raiz, preservando `js/`, `css/`, `supabase/migrations/` e `tests/`. Commit na main: V1.7 - Otimização de desempenho. A Vercel deve publicar a alteração automaticamente se o projeto continuar conectado à main.
4. Após deploy, atualize a página e teste login, logout, dashboard, navegação, registro e exclusão de uma despesa fictícia, alteração de uma conta, transferências, contas fixas e metas. Compare com os dados anteriores e teste no celular. Abra dois navegadores e faça alterações simultâneas: uma gravação com revisão antiga deve ser rejeitada. Verifique que usuários removidos e anônimos não leem ou gravam dados, e que o administrador ainda gerencia os usuários. Teste também o modo escuro e os efeitos natalinos. Não utilize dados reais novos até validar.

## Mudanças
- Uma RPC de abertura reúne verificação de vínculo e leitura dos dados. O servidor valida a identidade, a família e a condição de bloqueio do usuário. A sessão continua sendo gerenciada pelo Supabase.
- Sincronização a cada 20 segundos somente com aba ativa: se a revisão não mudou, a função retorna apenas a revisão e informações do próprio membro, sem o histórico financeiro. As alterações de papel também são verificadas.
- Gravações incrementais por diferença: o cliente ainda envia o conjunto completo validado, mas o SQL escreve apenas linhas novas, alteradas ou removidas. A revisão otimista, o lock, as restrições e a transação atômica são mantidos. Operações complexas com referências/uniquidade podem voltar ao algoritmo antigo dentro da mesma transação. As funções anteriores são preservadas.
- Indicador de carregamento sem mostrar dados antes da autorização, prefetch limitado de páginas estáticas e efeitos natalinos mais leves, pausados quando a aba está invisível. Modo claro/escuro e preferências preservados.

## Limites e testes
O histórico ainda é carregado no primeiro acesso à página para manter todos os cálculos de saldo corretos. A paginação, PWA e cache persistente financeiro não foram implementados. Não há estimativa de ganho em segundos sem medição em produção. O JavaScript passou na verificação de sintaxe, referências e testes de API simulada (`node tests/performance.test.cjs`, com Node 18+ e arquivos originais). O ambiente não permitiu testar a navegação real nem executar o SQL em PostgreSQL; valide no Supabase antes de usar em produção. Não altere a Edge Function nem as chaves.

## Reversão
Caso o deploy falhe, reverta o commit web no GitHub para a V1.6. As funções antigas permanecem no banco e a V1.6 continua compatível. Não execute novamente o schema inicial, não apague tabelas e não restaure backups sem conferir os dados.

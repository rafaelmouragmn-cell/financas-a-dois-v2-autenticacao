# Finanças a Dois — V1.3 (online)

HTML, CSS e JavaScript puro, com 12 páginas protegidas e login separado. Usa Supabase Auth e PostgreSQL para compartilhar os registros financeiros do casal. O código está preparado para hospedagem estática, mas exige os passos de instalação abaixo antes de funcionar online.

## Instalação: faça nesta ordem

1. Na versão 1.2, exporte um backup JSON em Configurações caso haja registros que queira preservar. Não envie esse backup ao GitHub. Dados de demonstração não devem ser importados.
2. No projeto Supabase existente (`financas-a-dois`), confirme que as sete tabelas originais e o vínculo do administrador já existem. Não recrie tabelas nem apague dados.
3. Em SQL Editor > New query, cole todo o arquivo `supabase/migrations/20261215_online.sql` e clique Run. Ao final, devem aparecer `financas_carregar` e `financas_salvar`. A migração acrescenta `familias.revisao` e `membros.nome_exibicao`, cria as duas funções e restringe as gravações diretas. Não apaga dados ao instalar. Não reexecute o schema original depois da migração, pois ele restaura permissões diretas.
4. No Supabase, abra Edge Functions e crie/deploy uma função chamada **gerenciar-usuarios**. Cole o conteúdo completo de `supabase/functions/gerenciar-usuarios/index.ts` no editor da função e publique. Se a opção estiver disponível, configure **Verify JWT** do gateway como desativado (a função valida cada token com `auth.getUser` antes de verificar o vínculo e o papel de administrador). O `supabase/config.toml` documenta a mesma configuração para deploy via CLI. Use as variáveis de ambiente de servidor `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` fornecidas pelo Supabase. Se não estiverem disponíveis, configure-as exclusivamente no ambiente da função, nunca no site, GitHub ou chat. Não é necessário fornecer chaves secretas para o JavaScript do navegador. Mantenha os cadastros públicos e anônimos desativados.
5. Extraia esta pasta e abra `login.html` com Live Server, usando o e-mail e a senha já cadastrados. Se a migração não tiver sido aplicada, o site mostra erro de conexão; não cai em armazenamento local. O arquivo `js/supabase.js` mantém URL e chave pública já configuradas. Se alterar o projeto, substitua apenas esses valores públicos.
6. Faça os testes abaixo com dados fictícios. Após validar, se desejar, importe o backup real em Configurações. A importação substitui o conjunto online inteiro da família após confirmação; exporte um backup online antes e não use demonstrações.
7. Para publicar, envie os arquivos da pasta extraída (não o ZIP) ao repositório privado. Recomenda-se uma branch e revisão. Na Vercel, importe o repositório, selecione framework Other, raiz da aplicação onde `index.html` fica, sem comando de build. A pasta `supabase/` contém somente o código de instalação; não coloque segredos no repositório. Configure em Supabase Auth > URL Configuration o endereço de produção para fluxos de e-mail. HTTPS é obrigatório para produção. Não insira dados reais antes de validar as permissões de ponta a ponta.

## Funcionamento

- `js/database.js` traduz o modelo existente para as tabelas relacionais `contas`, `categorias`, `transacoes`, `contas_fixas`, `metas` e `familias`.
- `financas_carregar` consulta uma única família autorizada em uma operação. `financas_salvar` grava o conjunto da família em uma transação atômica com revisão otimista: alterações concorrentes são rejeitadas e a interface pede para reabrir o formulário. O mecanismo é adequado ao volume pequeno de um casal; cada gravação reescreve os registros da família dentro da transação, preservando IDs e metadados de autoria/data existentes. Para grande volume, migrar para operações incrementais.
- A interface carrega os dados do banco ao navegar e atualiza em até aproximadamente 20 segundos quando a aba está visível, sem formulário aberto; também verifica ao voltar à aba. Não há cache financeiro em LocalStorage e não há modo offline. Sessão de login e mês de referência podem ser armazenados pelo navegador.
- Apenas membros autorizados consultam e gravam. As funções `security definer` verificam `auth.uid()` e o vínculo explicitamente, fixam `search_path` e restringem EXECUTE a autenticados. As tabelas mantêm RLS. A autenticação do frontend não é a única proteção.
- Em Usuários, o administrador vê os membros da própria família e pode cadastrar a segunda pessoa (senha inicial com pelo menos 12 caracteres), editar nome/permissão e excluir acesso. A conta principal (p1) não pode ser removida ou rebaixada pela tela. Um usuário comum pode alterar a própria senha. O nome de exibição do membro e o nome financeiro p1/p2 nas Configurações são independentes. A exclusão remove o vínculo com a família, não apaga a conta global do Supabase Auth nem o histórico financeiro. Para reutilizar um e-mail já existente, é necessário vincular o usuário existente via administração do banco; a tela não faz isso automaticamente.
- A Edge Function executa as operações privilegiadas somente no servidor, valida token e papel real no banco, não confia em permissões vindas do navegador. Não guarda senhas no PostgreSQL da aplicação ou no código.
- Categorias padrão aparecem no primeiro carregamento de uma família vazia e são persistidas na primeira gravação. Carregar demonstração e limpar todos os dados foram desativados na versão online. Exportação CSV e backup JSON permanecem.

## Testes de aceite no Supabase real

Use dados fictícios: cadastre uma conta de R$ 1.000, receita de R$ 500, despesa de R$ 100 e transfira R$ 400 para uma caixinha. Verifique saldo da conta R$ 1.000, reserva R$ 400 e patrimônio R$ 1.400. Confira as tabelas no Table Editor. Atualize e abra em outro navegador: os registros devem persistir. Faça duas edições simultâneas para testar conflitos. Valide cartões/parcelas, contas fixas, investimentos, metas e categorias. Cadastre um segundo usuário, teste login, edição, remoção de acesso e que não pode administrar se for membro. Tente consultar RPCs com usuário não vinculado e sem login: devem falhar; teste uma família diferente para garantir isolamento. Teste logout e alteração de senha. Exporte backup. Só então utilize dados reais.

## Estrutura

- Páginas HTML independentes, `css/` e `js/pages/` por funcionalidade; `usuarios.html` é nova.
- `js/model.js`: validações e cálculos em centavos inteiros; `js/core.js`: estado de tela; `js/database.js`: persistência.
- `js/guard.js`: acesso autenticado e vínculo; `js/auth.js`: login/logout; `js/pages/usuarios.js`: gerenciamento de acesso.
- `supabase/migrations/20261215_online.sql`: migração para o schema inicial de 7 tabelas.
- `supabase/functions/gerenciar-usuarios/index.ts`: operações administrativas no servidor.
- `tests/database.test.cjs`: teste do mapeamento dos dados e revisão com API simulada (`node tests/database.test.cjs`).

## Limitações

O projeto continua sem integração bancária automática. Logos de bancos são representações simplificadas. Faturas são baseadas nas parcelas e datas registradas; não há motor de fechamento por ciclo. Rendimentos de investimentos são manuais. Não exponha credenciais, chaves secretas ou backups. A migração e Edge Function precisam ser publicadas e verificadas no seu Supabase real; os testes locais não substituem essa validação de segurança.

# Falha de migrações no Supabase Preview

Em 22/12/2026, a branch `main` do Supabase apresentava `MIGRATIONS_FAILED`. O log do
workflow confirmou `Remote migration versions not found in local migrations directory`
após ignorar ficheiros sem o formato `<timestamp>_<name>.sql`.

A correção renomeia 46 ficheiros com as versões já registadas no Supabase e mantém o
ficheiro que já tinha uma versão. Os testes de contrato apontam para os novos caminhos e
verificam versões únicas.

A primeira reconstrução local revelou uma segunda falha. A migração `20260818120659` tentava
revogar permissões de `public.rls_auto_enable()` mesmo quando a função não existia. A
revogação para `public`, `anon` e `authenticated` agora corre quando a função está presente.
O restante SQL ficou igual. A repetição em PostgreSQL 15 local aplicou as 47 migrações e
uma consulta confirmou os registos de histórico e as tabelas `point_ledger` e `plans`.

O deploy de produção no Vercel estava `READY` e `/api/health` devolveu HTTP 200 com
`state=ready` e uma leitura à base de dados. Esta verificação cobre o endpoint de saúde.
O log de autenticação também continha dois HTTP 400 `invalid_credentials`, para os quais
o diagnóstico requer a identificação do fluxo ou da conta afetada.

## Verificação após o merge do PR #5

Em 23/12/2026, foi verificada a publicação de
[`627f5c9`](https://github.com/Nunes99/VUYELA/commit/627f5c9bc49d469275e18f055bc58cdf0a1405b0).

- O [check Supabase na main](https://github.com/Nunes99/VUYELA/runs/157986201021)
  passou. O workflow de 22/12 às 19h57 UTC registou `All migrations are up to date`.
  Os 47 pares de versão e nome coincidem com os ficheiros SQL do repositório. O projeto
  indicava `ACTIVE_HEALTHY` e a branch `main` indicava `FUNCTIONS_DEPLOYED`.
- O [check Supabase do PR #5](https://github.com/Nunes99/VUYELA/runs/157985706262)
  ficou em `skipped`. A integração tem a criação de branches de Preview por PR desativada.
  Só a branch protegida executou o workflow alojado. A reconstrução integral foi local.
- A publicação de produção da Vercel para o mesmo commit indicava `READY`. Em 23/12,
  `/api/health` devolveu HTTP 200, `state=ready` e uma leitura de planos em 568 ms.
  O teste não cobre sessões autenticadas, entregas de e-mail ou transações.

Esta verificação não alterou a configuração da integração, credenciais, dados ou
histórico de migrações alojado. O marcador local `supabase/.branches/_current_branch`
e o diretório temporário da CLI passam a ficar fora do Git.

## Falhas do Playwright no GitHub Actions

O [job do PR #5](https://github.com/Nunes99/VUYELA/actions/runs/51155169822/job/157985716071)
falhou no Admin a 320 px. O [job da main](https://github.com/Nunes99/VUYELA/actions/runs/51155206592/job/157985849598)
também excedeu o tempo na recuperação de acesso. Nessas execuções o lint, os tipos,
os 351 testes unitários e de integração e o build passaram.

Na reprodução local a 320 px, a média mensal ultrapassava a borda do cartão mesmo
quando a página ainda cabia no ecrã. O novo teste detetou essa saída antes da correção.
O cabeçalho pode agora quebrar a linha em ecrãs estreitos. O teste verifica o título,
a média em MZN e os limites do cartão entre 320 e 430 px, além da largura da página
nas oito dimensões habituais.

Na recuperação de acesso, os dois traces locais mostravam o POST com HTTP 200 e o
alerta correto já visível, mas o teste continuava à espera do fim do stream. Agora
verifica a resposta do POST e o alerta visível, o botão ativo e a ausência de uma
confirmação de envio. Mantêm-se os limites de tempo e o isolamento de credenciais.

## Validação local em 23/12/2026

- Passaram o lint, os tipos da aplicação e do pacote, os 351 testes unitários e de
  integração em 75 ficheiros, o build do design system e o build de produção isolado.
- A repetição inicial dos dois casos afetados passou nos dois perfis. A execução
  alargada com Chromium e Pixel 5 emulado passou 26 de 26 casos em seis minutos,
  sem exclusões nem resultados instáveis. Cobriu Admin, recuperação de acesso,
  proteção do Cliente e redirecionamento POS.
- A revisão das capturas a 320, 390 e 1440 px confirmou que a média mensal fica no
  cartão. O scroll da navegação inferior permanece independente da página.
- O relatório JSON e as capturas locais ficam em
  `playwright-report/fluid-evidence/supabase-preview-validation/`. Os traces de
  diagnóstico e as imagens estão fora do repositório. A suite completa em Linux
  é executada pelo workflow `Quality gate` do PR.

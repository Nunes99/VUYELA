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

O check Supabase de um PR ainda precisa de confirmar o Preview alojado. A branch usa as
versões já registadas, pelo que o histórico remoto deve ser preservado durante a verificação.

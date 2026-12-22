# Falha de migrações no Supabase Preview

Em 22/12/2026, a branch `main` do Supabase apresentava `MIGRATIONS_FAILED`. O log do
workflow confirmou `Remote migration versions not found in local migrations directory`
após ignorar ficheiros sem o formato `<timestamp>_<name>.sql`.

A correção renomeia 46 ficheiros com as versões já registadas no Supabase e mantém o
ficheiro que já tinha uma versão. Foram comparadas as 47 versões e o conteúdo local antes
e depois. Os testes de contrato apontam para os novos caminhos e verificam versões únicas.

O deploy de produção no Vercel estava `READY` e `/api/health` devolveu HTTP 200 com
`state=ready` e uma leitura à base de dados. Esta verificação cobre o endpoint de saúde.
O log de autenticação também continha dois HTTP 400 `invalid_credentials`, para os quais
o diagnóstico requer a identificação do fluxo ou da conta afetada.

Confirmar no check Supabase de um PR que as migrações são reconhecidas. A branch usa as
versões já registadas, pelo que o histórico remoto deve ser preservado durante a verificação.

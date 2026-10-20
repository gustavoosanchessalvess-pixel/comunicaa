# Login com Google no CAA

O botão **Continuar com Google** em `login.html` chama `CAA.auth.entrarComGoogle()`. Em `auth.js`, a biblioteca Supabase usa `signInWithOAuth({ provider: 'google' })` com `redirectTo` apontando para `index.html`. O navegador sai para a página segura do Google e volta com uma sessão Supabase. O fluxo usa PKCE; nenhuma senha Google passa pelo código do CAA.

## Configuração necessária

1. No [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure audiência, marca e um cliente OAuth do tipo **Web application**. Use `https://comunicaa.vercel.app` como origem do site; inclua `http://localhost:5500` somente se for testar localmente.
2. No projeto `xpjiqtyumspnfkpqcrlh` do Supabase, abra **Authentication → Sign In / Providers → Google** e copie o **Callback URL** mostrado ali. Cadastre exatamente esse endereço entre os redirecionamentos autorizados do cliente Google.
3. Cole o Client ID e o Client Secret do Google no provedor Google do Supabase e ative o provedor. **O Client Secret fica apenas no painel do Supabase.**
4. Em **Authentication → URL Configuration**, defina a URL principal `https://comunicaa.vercel.app` e permita `https://comunicaa.vercel.app/index.html`. Inclua `http://localhost:5500/index.html` só para teste local.
5. Teste com uma conta autorizada pela configuração da audiência Google. Confirme que o retorno abre a Casa e que a linha da conta foi criada na tabela `usuario`.

O projeto não precisa de `GOOGLE_CLIENT_ID` em `.env` ou Vercel: o redirecionamento é feito pelo Supabase. `SUPABASE_URL` e `SUPABASE_KEY` pública continuam necessários para inicializar o cliente.

## Se falhar

- `redirect_uri_mismatch`: compare o Callback URL do Supabase com o cadastrado no Google.
- `redirect_to is not allowed`: confira a lista de Redirect URLs no Supabase.
- `provider is not enabled`: ative o provedor Google e salve.
- Volta ao login: confira a sessão, a URL de retorno e os erros do navegador.

Fontes oficiais: [Google no Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google) e [URLs de redirecionamento](https://supabase.com/docs/guides/auth/redirect-urls).

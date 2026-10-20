# E-mails profissionais do CAA no Supabase

Os arquivos HTML já preparados ficam em:

- `supabase/templates/confirmacao.html`
- `supabase/templates/redefinir-senha.html`

Eles usam a marca CAA, textos em português, botão destacado e o contato
`suporte.comunica@gmail.com`. No projeto hospedado, o Supabase só passa a usar
esses modelos depois que alguém com acesso administrativo os copia para o
Dashboard.

## Configuração rápida

1. No Supabase, abra **Authentication → Email Templates**.
2. Em **Confirm signup**, coloque o assunto `Confirme sua conta CAA` e cole o
   conteúdo de `confirmacao.html`.
3. Em **Reset password**, coloque o assunto `Crie uma nova senha — CAA` e cole
   o conteúdo de `redefinir-senha.html`.
4. Abra **Authentication → URL Configuration** e confira:
   - Site URL: `https://comunicaa.vercel.app`
   - Redirect permitido: `https://comunicaa.vercel.app/login.html?redefinir=1`
5. Abra **Authentication → SMTP Settings**, ative o SMTP personalizado e
   preencha os dados do provedor escolhido.
6. Use como nome do remetente **Suporte CAA**. Para produção, prefira um
   endereço do domínio do projeto; o Gmail informado continua visível como
   canal de atendimento.
7. Envie um teste de confirmação e outro de redefinição. Verifique caixa de
   entrada, spam, nome do remetente, logo, botão e redirecionamento.

## Qual SMTP usar?

Serviços transacionais como Resend, Brevo, Postmark ou Amazon SES são mais
adequados para produção. Eles permitem autenticar o domínio com SPF, DKIM e
DMARC, o que melhora a entrega e reduz a chance de o e-mail cair no spam.

Usar Gmail SMTP é possível para um protótipo, mas exige autenticação em dois
fatores e senha de aplicativo, tem limites menores e não deve colocar senha ou
token dentro do código. Credenciais ficam apenas no cofre do Supabase.

## O que nunca deve ir para o GitHub

- senha do Gmail ou senha de aplicativo;
- senha SMTP;
- chave `service_role` do Supabase;
- tokens de provedores de e-mail.

O e-mail de suporte pode aparecer no HTML porque é um contato público. Senhas,
tokens e chaves administrativas nunca podem aparecer no navegador.

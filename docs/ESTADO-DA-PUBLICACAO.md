# Estado da publicação — 20/10/2026

## O que está no ar

- **Site público:** <https://comunicaa.vercel.app>
- **Projeto Vercel:** `play-one-cine-s-projects/comunicaa` (`prj_1xzpxdZrjJM2UCN0qXzkXxMvvU54`).
- **Deploy de produção:** `dpl_13q7sNobj3gU5qYv2LbAZTcB4kAt`, concluído e associado ao endereço público em 20/10/2026.
- **Código implantado:** a implementação HTML, CSS e JavaScript desta pasta `comunicaa/`. O projeto usa as variáveis `SUPABASE_URL`, `SUPABASE_KEY` (chave pública) e `GOOGLE_CLIENT_ID` já configuradas na Vercel; os valores não aparecem neste documento.

Nesta revisão, o preview `dpl_81VdXfD9WX5taQZDNfGuaR6g37tF` e o deploy final concluíram o build. No endereço público, `/login.html` respondeu `200`; os bytes de `treinos.js`, `estilo.css`, `service-worker.js` e da figura refeita de **Ler** coincidiram com os arquivos locais. O cabeçalho CSP permite os arquivos do VLibras no CDN e restringe a conexão de dados ao caminho versionado do widget. O ícone oficial carregou, o painel abriu e o avatar apareceu no navegador limpo após cerca de 30 segundos de inicialização.

Passaram localmente `npm run build`, `npm run test:offline`, `npm run test:voice`, `python scripts/verificar-html.py` e `node --check` nos módulos alterados. Gustavo entrou pelo navegador na conta, e Casa e Tabelas carregaram com o catálogo real. Em navegador limpo com largura efetiva de 390 px, o login não apresentou rolagem horizontal; os controles dos dois prints foram capturados em temas escuro e alto contraste. Não houve teste de voz e animação completa do VLibras em telefone físico nem auditoria manual WCAG AAA.

## Relação com o GitHub oficial

O [repositório oficial informado por Gustavo](https://github.com/Gustavoooooooooooooooo/caa-plataforma) existe e contém **outra implementação** do CAA: Next.js, React e TypeScript, com diretórios `app/`, `components/` e `lib/`. A implementação publicada em `comunicaa.vercel.app` é o projeto estático desta pasta. A Vercel também possui um projeto separado chamado `caa-plataforma`; ele não foi modificado nesta revisão.

Nenhum arquivo desta revisão foi enviado ao repositório oficial. Um teste de push sem alteração (`--dry-run`) recebeu HTTP 403: a credencial Git atual pertence a `gustavoosanchessalvess-pixel`, sem permissão de escrita em `Gustavoooooooooooooooo/caa-plataforma`. Substituir a branch principal do repositório Next.js pelo app estático também mudaria a arquitetura e poderia remover funções. A integração entre os dois projetos precisa ser planejada e testada antes de qualquer alteração nesse repositório.

## Arquivos para o grupo

O pacote `COMUNICA-A-CODIGO-E-DOCUMENTACAO-2026-10-20.zip`, na pasta `drive/` do espaço de trabalho, reúne os arquivos versionados deste projeto: código, imagens, migrações, README, `.md`, capítulo técnico em Word e diário de bordo. Ele exclui `.git/`, `.vercel/`, backups, `node_modules/`, configuração gerada e arquivos `.env` com dados locais. Após abrir o ZIP, comece pelo [README](../README.md), pela [documentação do código](DOCUMENTACAO-DO-CODIGO.md) e pelo [capítulo técnico](CAPITULO-3-CODIGO-COMPLETO.docx).

O diário de bordo é um TXT único atualizado com os prompts e as respostas registradas nesta conversa. O ZIP deve ser recriado após cada atualização final do diário para permanecer coerente com a versão entregue.

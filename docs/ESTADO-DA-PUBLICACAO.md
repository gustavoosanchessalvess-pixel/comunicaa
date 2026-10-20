# Estado da publicação — 20/10/2026

## O que está no ar

- **Site público:** <https://comunicaa.vercel.app>
- **Projeto Vercel:** `play-one-cine-s-projects/comunicaa` (`prj_1xzpxdZrjJM2UCN0qXzkXxMvvU54`).
- **Deploy de produção:** `dpl_FVrJ4oJ98AJn6GbXhBVuK9GoQ5q1`, concluído e associado ao endereço público em 20/10/2026.
- **Código implantado:** a implementação HTML, CSS e JavaScript desta pasta `comunicaa/`. O projeto usa as variáveis `SUPABASE_URL`, `SUPABASE_KEY` (chave pública) e `GOOGLE_CLIENT_ID` já configuradas na Vercel; os valores não aparecem neste documento.

Antes do deploy de produção, foi criado um preview (`dpl_BaQZGBbunjp88N82vQJaLTojtuTM`). O build terminou sem erro. As rotas `/login.html`, `/ajustes.html`, `/assets/js/config.js`, `/service-worker.js` e uma figura PNG do catálogo responderam `200` no preview. Depois da publicação, a página pública de login abriu no navegador.

Também passaram localmente `npm run build`, `npm run test:offline`, `npm run test:voice` e `python scripts/verificar-html.py`. Esses testes cobrem estrutura e alguns fluxos; login autenticado, uso prolongado sem rede, áudio em aparelhos reais, VLibras e todas as telas móveis ainda precisam de ensaio humano. A tentativa de simular 390 px no navegador disponível manteve uma largura efetiva de 667 px, portanto não serve como prova de um teste em celular.

## Relação com o GitHub oficial

O [repositório oficial informado por Gustavo](https://github.com/Gustavoooooooooooooooo/caa-plataforma) existe e contém **outra implementação** do CAA: Next.js, React e TypeScript, com diretórios `app/`, `components/` e `lib/`. A implementação publicada em `comunicaa.vercel.app` é o projeto estático desta pasta. A Vercel também possui um projeto separado chamado `caa-plataforma`; ele não foi modificado nesta revisão.

Nenhum arquivo desta revisão foi enviado ao repositório oficial. Um teste de push sem alteração (`--dry-run`) recebeu HTTP 403: a credencial Git atual pertence a `gustavoosanchessalvess-pixel`, sem permissão de escrita em `Gustavoooooooooooooooo/caa-plataforma`. Substituir a branch principal do repositório Next.js pelo app estático também mudaria a arquitetura e poderia remover funções. A integração entre os dois projetos precisa ser planejada e testada antes de qualquer alteração nesse repositório.

## Arquivos para o grupo

O pacote `COMUNICA-A-CODIGO-E-DOCUMENTACAO-2026-10-20.zip`, na pasta `drive/` do espaço de trabalho, reúne os arquivos versionados deste projeto: código, imagens, migrações, README, `.md`, capítulo técnico em Word e diário de bordo. Ele exclui `.git/`, `.vercel/`, backups, `node_modules/`, configuração gerada e arquivos `.env` com dados locais. Após abrir o ZIP, comece pelo [README](../README.md), pela [documentação do código](DOCUMENTACAO-DO-CODIGO.md) e pelo [capítulo técnico](CAPITULO-3-CODIGO-COMPLETO.docx).

O diário de bordo é um arquivo separado que será atualizado a cada resposta registrada nesta conversa; uma versão nova do ZIP deve ser criada após a atualização final do diário.

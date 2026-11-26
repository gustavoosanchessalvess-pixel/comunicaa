# Revisão mobile e catálogo — 26/10/2026

## Estado publicado

A versão foi publicada no projeto Vercel `comunicaa`, deploy `dpl_GaY2M7NMxMoa8FBGLBaUPGLx9jr6`, associado ao domínio https://comunicaa.vercel.app. O build da Vercel terminou e o alias de produção foi atribuído.

O repositório conectado ao deploy não é o GitHub oficial informado pelo usuário. O checkout local aponta para `gustavoosanchessalvess-pixel/comunicaa`; o link oficial enviado foi `Gustavoooooooooooooooo/caa-plataforma`. Nenhum push foi feito para um repositório diferente do oficial.

## Packs e legendas

Foram preservados os dez PNGs indicados, que representam nove conceitos (duas opções para “Você”). Os dez arquivos conferem byte a byte com o backup original e têm 256 × 256 px. A fonte oficial Tobii Dynavox consultada oferece licenciamento/software e um índice público de exemplos que não contém esses símbolos. Não foi localizada uma exportação oficial em maior resolução para os mesmos desenhos. Assim, não houve substituição por arte inventada nem ampliação artificial. A equipe pode fornecer os mesmos símbolos exportados pelo catálogo licenciado para uma troca sem alterar os desenhos.

O JavaScript agora apresenta o rótulo completo do banco. A tela publicada no Chrome exibiu “Me ajuda”, “Jogar bola” e “Ver tv” por inteiro, além das demais legendas. A mudança não altera os IDs, a contagem de cartões ou os caminhos das imagens.

## Ajustes mobile realizados

Em larguras até 640 px, a grade PECS agora força duas colunas fluidas; antes os cartões mantinham largura fixa de 256 px e formavam uma coluna. O menu inferior passa a usar quatro colunas, evitando que “Perfil” caia para uma segunda linha.

No Chrome autenticado, Casa carregou 24 figuras, VLibras ficou presente na árvore de acessibilidade e o fluxo de tocar uma figura e limpar a frase respondeu corretamente. Tabelas carregou as 54 categorias usuais e nove categorias por tipo de palavra. Ajustes foi revisado anteriormente em tema claro, escuro e contraste alto; as preferências foram restauradas ao padrão.

## Verificações executadas

- `node --check public/assets/js/catalogo.js`: aprovado.
- `node scripts/testar-fila.mjs`: aprovado; cobre rascunho, queda de rede, sincronização e falha de armazenamento.
- `node scripts/testar-voz.mjs`: aprovado; cobre ordenação e interrupção de pedidos de voz.
- `python scripts/verificar-html.py`: aprovado; IDs e referências locais.
- Chrome autenticado: Casa e Tabelas carregaram; adicionar cartão e limpar frase funcionaram; rótulos compostos apareceram completos.
- Chrome não forneceu captura de tela nesta rodada (o comando de captura expirou). Portanto, o Word não pode afirmar inspeção visual com screenshots desta publicação.
- O ambiente do Codex não tem LibreOffice instalado. O Word com os 52 arquivos de código foi gerado, mas a renderização automática para conferir cada página falhou. O relatório ainda não inclui capturas integrais desktop/mobile por página.
- A reprodução acústica real da voz não foi validada: o ambiente automatizado não expõe `speechSynthesis`. O teste existente confirma a lógica de fila/parada, não a saída sonora do aparelho.
- A abertura visual do painel de tradução VLibras também ficou sem confirmação de screenshot; a presença do botão oficial está confirmada na árvore de acessibilidade.

## Fonte oficial consultada

- Tobii Dynavox, página oficial PCS: https://us.tobiidynavox.com/pages/pcs-picture-communication-symbols
- Tobii Dynavox, amostra pública consultada: https://brandhub.dynavoxgroup.com/m/66446851d1242f91/original/PCS-Sample-Index-Global.pdf


## Prévia de super-resolução sem IA

Foi criado um lote separado com 20 derivados de 1024 × 1024 px a partir dos arquivos de 256 × 256 px, usando interpolação Lanczos e nitidez leve. O peso total passou de 702.570 bytes para 5.900.016 bytes. A inspeção do símbolo “Ler” mostrou a ampliação do mesmo padrão de pixels, sem recuperação de linhas ou detalhes. Nenhum derivado foi copiado para o app nem implantado. Assim, o aumento de resolução por si só não atende à exigência de alta qualidade.

A ferramenta de imagem generativa não está disponível nesta sessão. A skill local informa que o fallback CLI exige configuração explícita de API key e autorização explícita para esse caminho; por isso, não foi usado. Uma saída generativa também precisaria de validação humana de fidelidade antes de publicação.

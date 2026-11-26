# ARASAAC no catálogo CAA

**Data:** 26/10/2026  
**Deploy de produção:** READY, `dpl_D7isojaZtczR45rcQEBzC1iYmTD1`  
**Endereço:** https://comunicaa.vercel.app

## O que foi publicado

O catálogo em português contém 1.106 cartões. O texto visível de cada cartão foi comparado com as palavras-chave oficiais dos 13.891 pictogramas da API ARASAAC. O mapa usa apenas rótulos normalizados que têm correspondência exata. Quando há várias imagens para uma palavra, o ID é escolhido pelo resultado exato mais bem ranqueado pela busca oficial.

| Medida | Resultado |
| --- | ---: |
| Cartões no app | 1.106 |
| Rótulos distintos depois de normalizar acentos e caixa | 1.067 |
| Rótulos com pictograma exato | 741 |
| Cartões cobertos pelo mapa | 772 |
| Imagens locais únicas de reserva, 500 × 500 px | 734 |
| Tamanho total das reservas locais | 14.890.714 bytes |
| Rótulos sem correspondência exata | 326 |
| Cartões que mantêm a imagem anterior | 334 |

O carregamento é progressivo: primeiro o cartão exibe o PNG local de 500 × 500 px, que o service worker pode guardar; depois tenta substituir pela imagem oficial de até 2.500 px no domínio `static.arasaac.org`. Se a CDN falhar, a reserva permanece na tela. As imagens só são carregadas conforme aparecem.

## Limite da correspondência

Os 326 rótulos sem palavra-chave exata são frases ou termos que não aparecem como tal no catálogo oficial, ou que exigiriam escolher entre sentidos diferentes. Eles mantêm a figura previamente aprovada. Não foram substituídos por um símbolo aproximado, porque numa prancha de comunicação uma imagem ambígua pode mudar o que a pessoa consegue dizer.

O seletor de busca livre não foi publicado nesta entrega. Ele depende da migração `supabase/migrations/20261026190000_pictogramas_arasaac.sql`, que cria o armazenamento com RLS e a função transacional de salvamento. A sessão de acesso ao Supabase não estava autenticada, então não alterei o banco remoto. A publicação das imagens não depende dessa migração.

O projeto tem aproximadamente 64 MB de arquivos públicos depois desta alteração. Isso permanece abaixo do limite documentado de 100 MB por envio de arquivos estáticos no plano Hobby da Vercel. Baixar também todas as versões de 2.500 px para o próprio deploy ultrapassaria o limite; por isso elas são servidas pela CDN oficial e as cópias leves ficam locais.

## Crédito e licença

Os pictogramas são de Sergio Palao e propriedade do Governo de Aragão. A página pública `creditos.html` identifica a ARASAAC e a licença Creative Commons BY-NC-SA. Os termos exigem atribuição, compartilhamento sob a mesma licença e proíbem uso comercial. Fonte oficial: https://aulaabierta.arasaac.org/pt-pt/termos-de-utilizacao.

## Verificações de publicação

- Build da Vercel concluído; deploy final de produção `READY`.
- `index.html`, `service-worker.js`, `creditos.html`, `arasaac-mapa.js` e a reserva `assets/arasaac/9853_500.png` retornaram HTTP 200.
- CSP da produção permite `static.arasaac.org` como origem de imagem e a CDN responde HTTP 200 para arquivos 2.500 px verificados.
- O service worker publicado anuncia a versão v5 e o HTML de produção carrega o mapa antes do catálogo.
- O deploy não publicou a busca livre dependente da migração Supabase pendente.

## Refinamento de contraste e pesquisa de símbolos — 26/10/2026

O selo de quantidade das tabelas agora mantém a cor de cada categoria na borda e usa um fundo claro com 16% da cor original. O texto permanece escuro. Para os tons base e as paletas de daltonismo configuradas no CSS, o menor contraste calculado foi 12,23:1, acima do critério AAA de 7:1 para texto normal da WCAG 2.2. No modo de alto contraste, o selo usa fundo amarelo, texto e borda pretos, com contorno branco.

O fallback para navegadores sem `color-mix()` continua claro e legível. O service worker foi atualizado para `caa-estatico-2026-10-26-v6`, para trocar a folha de estilo previamente cacheada nos aparelhos.

### Pesquisa de bibliotecas

- Mulberry Symbols: o site oficial publica símbolos SVG vetoriais e o catálogo atual sob Creative Commons BY-SA 4.0. É permitida a distribuição com atribuição; derivações precisam permanecer sob licença compatível. A edição atual consultada foi v3.6.1. Fonte: https://mulberrysymbols.org/.
- Sclera: os pacotes de figuras podem ser baixados gratuitamente, mas o site exige atribuição e restringe o uso comercial sem autorização explícita. Os pacotes oficiais estão disponíveis em inglês, neerlandês, francês, alemão, espanhol e polonês; não há pacote português indicado. Fontes: https://www.sclera.be/en/picto/downloads e https://www.sclera.be/en/picto/copyright.
- Global Symbols: a documentação oficial informa que a API v2 exige chave e limita a taxa a 100 pedidos por minuto; a API legada v1 está perto de ser descontinuada. Não se adicionou dependência no front-end nem chave secreta ao site. Fonte: https://globalsymbols.com/developer?locale=en.

### Catálogo remanescente

A auditoria anterior encontrou 326 rótulos (334 cartões) sem correspondência literal na lista portuguesa da ARASAAC. Como o texto dos cartões deve permanecer exatamente como aprovado, os pacotes em outros idiomas exigem curadoria semântica individual antes de trocar qualquer ilustração. Nesta etapa, nenhum desses 326 símbolos foi substituído: traduções aproximadas, figuras parecidas e associações automáticas poderiam mudar a mensagem comunicada. A cobertura remanescente segue aberta para revisão em lote com fonte, licença, rótulo original, candidato visual e validação semântica.

### Referências para os critérios de contraste

WCAG 2.2, critério 1.4.6 (Enhanced Contrast): https://www.w3.org/TR/WCAG22/#contrast-enhanced. O cálculo comparou o texto `#17202a` ao fundo gerado pelo tom de categoria com 16% de mistura sobre branco; modo de alto contraste usa preto sobre `#ffeb3b`.

## Publicação e checagem visual — revisão 26/10/2026

A correção de contraste está em produção no deploy Vercel `dpl_BReNWaqAKY5W4jZLFHnVXHRq7XhG`, estado READY, alias https://comunicaa.vercel.app. A folha `assets/css/estilo.css` e o `service-worker.js` da produção responderam HTTP 200. O service worker publicado está na versão v8. As regras para o selo claro e para o modo de alto contraste foram conferidas no conteúdo servido pelo domínio.

A tela Tabelas foi examinada no Chrome em desktop e numa largura mobile de 434 px CSS. O grid manteve duas colunas, o selo “24 figuras” teve fundo claro e letra escura legível, e a largura rolável do documento (422 px) permaneceu menor que a viewport (434 px), sem rolagem horizontal. As miniaturas da página da prancha carregaram versões de 2.500 px da CDN ARASAAC após o carregamento inicial local.

### Limite encontrado no botão VLibras

No teste mobile, o botão oficial flutuante continua no centro vertical e pode cobrir uma parte do conteúdo enquanto a pessoa percorre os cartões. O botão é renderizado em Shadow DOM, e seu conteúdo interno tem posicionamento fixo separado do host externo; uma regra CSS aplicada ao host não desloca o botão. A documentação oficial permite definir a posição horizontal inicial como direita ou esquerda e permite ao usuário arrastar a janela aberta; não documenta uma opção de integração para ancorar o botão no rodapé. A tentativa de CSS ao host foi removida antes da publicação final. Fontes oficiais: https://www.vlibras.gov.br/doc/widget/installation/webpageintegration.html e https://www.vlibras.gov.br/doc/widget/functionalities/widget-position.html.

Os 326 rótulos sem correspondência ARASAAC seguem sem substituição nesta entrega. Os catálogos Mulberry e Sclera têm licenças úteis, mas não oferecem uma lista pública em português que faça o pareamento completo automaticamente; a correspondência de imagens estrangeiras precisa de revisão semântica para preservar o sentido. Nenhuma figura ou texto foi alterado nesta publicação.


# Auditoria das figuras de comunicação — 26/10/2026

## Resultado da correção

Foram preservados os dez PNGs apontados pela equipe: são nove conceitos e dez arquivos, pois “Você” tem duas figuras. No checkout, cópias de backup de 256 × 256 px haviam substituído os arquivos maiores já presentes no commit publicado. As dez versões de 1.254 × 1.254 px foram restauradas do commit `c758a9e` e verificadas no site de produção.

| Legenda original | Arquivo |
|---|---|
| Ler | `pcs-p19-11.png` |
| Descansar | `pcs-p11-07.png` |
| Você (variação 1) | `pcs-p01-11.png` |
| Você (variação 2) | `pcs-p15-03.png` |
| Quero | `pcs-p01-12.png` |
| TV | `pcs-p19-20.png` |
| Pintar | `pcs-p19-15.png` |
| Quarto | `pcs-p26-03.png` |
| Sair | `pcs-p17-21.png` |
| Música | `pcs-p39-09.png` |

Os dez arquivos não foram gerados, filtrados ou redesenhados nesta correção; foram recuperadas as variantes de alta resolução já versionadas no repositório e usadas na produção. No deploy de 26/10/2026, a página oficial serviu `pcs-p19-11.png` com 1.254 × 1.254 px. O service worker passou para `caa-estatico-2026-10-26-v4`, descarta o cache de versão anterior e ignora o cache HTTP antigo quando busca uma figura ausente no cache offline.

O catálogo tem 1.103 arquivos. A correção de alta resolução cobriu os dez símbolos solicitados; os demais 1.093 continuam nas dimensões previamente versionadas e não foram ampliados.

## Fonte oficial consultada

A página oficial da Tobii Dynavox informa que PCS é uma biblioteca de símbolos oferecida em estilos próprios e por licenciamento. O material público “PCS Sample Index” é um índice de exemplos que incluem pessoas e não oferece os nove símbolos desta lista em resolução original. Ele não foi usado para substituir as figuras.

- Página oficial: https://us.tobiidynavox.com/pages/pcs-picture-communication-symbols
- Índice oficial consultado: https://brandhub.dynavoxgroup.com/m/66446851d1242f91/original/PCS-Sample-Index-Global.pdf

Para obter os outros símbolos em resolução maior, é necessário exportar os mesmos desenhos do catálogo/licença da equipe. Outros estilos, cores, pessoas ou variantes PCS não são substitutos equivalentes.

## Legendas do catálogo

O catálogo agora exibe o texto completo aprovado no banco, sem reduzir frases compostas a uma palavra. A fala continua recebendo o texto original do registro. O patch não altera a quantidade de cartões, os IDs ou as referências das imagens.

## Integração ARASAAC — deploy de 26/10/2026

A produção passou a usar pictogramas ARASAAC de até 2.500 px para 741 rótulos com palavra-chave exata, cobrindo 772 cartões. Existem cópias locais de reserva em 500 × 500 px para 734 imagens únicas. Os outros 326 rótulos (334 cartões) continuam usando as imagens já aprovadas, pois não foi localizada uma correspondência exata que preserve o significado. Detalhes, limites e verificações estão em [ARASAAC-IMPLEMENTACAO-2026-10-26.md](ARASAAC-IMPLEMENTACAO-2026-10-26.md).

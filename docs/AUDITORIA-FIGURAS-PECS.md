# Auditoria das figuras PECS

Data da verificação: 20 de outubro de 2026

## Resultado

- O catálogo contém 1.103 arquivos PNG.
- Todos os arquivos têm exatamente 256 por 256 pixels.
- Não há arquivo abaixo de 256 pixels em qualquer dimensão.
- A regra que forçava `-webkit-optimize-contrast` foi removida; a interpolação normal do navegador reduz bordas serrilhadas ao redimensionar. A grade não amplia a imagem além de sua fonte de 256 pixels.
- O atributo `object-fit: contain` preserva toda a figura, sem corte.

## Limite técnico

Aumentar um PNG de 256 para 512 pixels por interpolação cria mais pixels, mas não cria detalhes reais. Por isso esta versão preserva a fonte acadêmica e impede ampliação visual indevida. Para uma melhoria real de definição, a equipe precisa obter arquivos originais licenciados em resolução maior junto à fonte das figuras e substituir os PNGs mantendo os mesmos nomes.

## Regra de uma palavra

`catalogo.js` cria um campo visual chamado `rotulo`, sempre com uma palavra. O texto original do banco continua disponível para fala, busca e histórico. Exemplo: o cartão mostra `Ajuda`, mas a voz pode dizer `Me ajuda`. Essa separação reduz a carga visual sem perder a naturalidade da comunicação oral.

## Verificação desta revisão

Todos os 1.103 PNG abriram no Pillow e mantêm 256 × 256 pixels. Não houve substituição por imagens externas ou criação de detalhes artificiais. A nitidez percebida ainda precisa ser conferida nas telas reais e, quando necessário, com os originais licenciados.

Os originais locais em `backups/pcs-original` e `_original_zip` também têm 256 × 256 pixels; eles não oferecem definição maior. Foi localizada uma [versão do flipbook na ARASAAC](https://arasaac.org/materials/en/4528), mas ela usa pictogramas e [licença próprios](https://arasaac.org/terms-of-use). Misturar automaticamente esses desenhos ao catálogo PCS atual mudaria a identidade visual, exigiria correspondência figura a figura e revisão da atribuição. Por isso nenhum arquivo foi substituído sem essa curadoria.

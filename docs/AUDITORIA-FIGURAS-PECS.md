# Auditoria das figuras de comunicação — 20/10/2026

O catálogo contém 1.103 PNG. A maioria permanece com 256 × 256 pixels, resolução da fonte acadêmica fornecida. Dez arquivos ligados a nove conceitos citados por Gustavo foram refeitos em 1254 × 1254 pixels, preservando o nome do arquivo e as referências existentes no banco. Não houve alteração dos dados das pessoas.

| Conceito | Arquivo em `public/assets/pcs/` |
|---|---|
| Ler | `pcs-p19-11.png` |
| Descansar | `pcs-p11-07.png` |
| Você | `pcs-p01-11.png`, `pcs-p15-03.png` |
| Quero | `pcs-p01-12.png` |
| TV | `pcs-p19-20.png` |
| Pintar | `pcs-p19-15.png` |
| Quarto | `pcs-p26-03.png` |
| Sair | `pcs-p17-21.png` |
| Música | `pcs-p39-09.png` |

## Como foram feitas

Modo: edição de imagem com ImageGen, usando cada PNG original como referência visual. O pedido para cada geração foi refazer o mesmo conceito e gesto, em pictograma simples, com fundo branco, contorno nítido, sem texto e com aparência compatível com as figuras existentes. As saídas aprovadas foram copiadas para os caminhos da tabela. Os originais anteriores estão em `backups/pcs-original-2026-10-20/`, fora do pacote de distribuição; o histórico Git também permite restaurá-los.

Os arquivos novos foram abertos pelo Pillow e medidos em 1254 × 1254 pixels. A ilustração gerada é uma interpretação do pictograma anterior; cabe à equipe e às pessoas usuárias confirmar se cada figura comunica o conceito esperado. Não se declara equivalência clínica com a fonte original.

As outras 1.093 imagens continuam com a resolução recebida. `object-fit: contain` evita cortes, mas não cria detalhes. Se mais figuras forem substituídas, mantenha os nomes, confira a correspondência com a palavra do banco e documente origem/licença ou geração.

## Texto dos cartões

`catalogo.js` mostra um `rotulo` curto sem alterar o texto original do banco usado pela fala e pela busca. Exemplo: o cartão mostra **Ajuda**, enquanto a voz pode pronunciar **Me ajuda**.

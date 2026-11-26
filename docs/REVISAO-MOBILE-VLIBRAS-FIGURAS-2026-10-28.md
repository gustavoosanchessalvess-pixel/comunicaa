# Revisão mobile, VLibras e figuras — 28/10/2026

**Quem fez:** Claude Code (modelo Claude Sonnet 5.5, da Anthropic) no app desktop, a pedido de Gustavo Sanches Alves, continuando o trabalho que o Codex fez em 26/10/2026.
**Estado:** código alterado **localmente**; **não foi feito deploy** nesta sessão (o site comunicaa.vercel.app ainda está na versão de 26/10). Para publicar: `vercel deploy --prod` na pasta do projeto.

## 1. O que foi testado no celular

Método: o app foi aberto no Chrome em modo celular (390 × 844 px, escala 2, toque, Android), com o código atual e o catálogo oficial (1.103 figuras, 64 categorias) servido por um "banco de mentira" local que lê as migrações SQL. Assim foi possível testar **todas as telas logadas** sem usar a conta real. A produção também foi aberta no Chrome do Gustavo para confirmar que o VLibras aparece.

| Verificação | Resultado |
|---|---|
| Rolagem horizontal nas 11 páginas | nenhuma (largura do documento = 390 px) |
| Figuras quebradas (11 páginas + 64 tabelas) | nenhuma |
| Erros de JavaScript nos fluxos | nenhum |
| Roteiro de toque (21 verificações: montar, apagar, limpar, falar, rascunho, busca, tabela, treino, tema, VLibras) | **21 de 21** |
| `node scripts/testar-fila.mjs` | OK (o teste estava desatualizado e foi corrigido) |
| `node scripts/testar-voz.mjs` | OK |
| `python scripts/verificar-html.py` | OK |

## 2. Problemas encontrados e corrigidos

1. **VLibras cobria a busca e as figuras.** O botão novo (v7.12) vive num Shadow DOM aberto e fica no meio da lateral; o CSS da página não entra lá. Solução: `acessibilidade.js` injeta uma folha de estilo **dentro** do Shadow DOM e ancora o botão no canto de baixo, 20 px acima das abas (no computador, 24 px do fundo). Se o governo fechar o Shadow DOM, o `try/catch` mantém a posição original sem erro. Verificado: o botão aparece, fica em y = 712 de 844 px e **tocar nele abre o painel "VLibras Widget v7.12.2"**.
2. **Tema Escuro:** a aba ativa do menu inferior tinha contraste **2,47 : 1** (mínimo AA = 4,5). Agora usa azul claro `#7ab8ff`; mínimo medido em todo o tema: **7,06 : 1**.
3. **Tema Contraste:** botões verde/azul com letra branca sobre cor clara tinham **1,87 : 1** e **2,18 : 1**. Agora o botão usa a versão escura da cor, letra branca (regra da equipe) e borda branca; mínimo medido: **6,39 : 1**.
4. **Alvos de toque:** 18 ocorrências (em 6 telas) tinham entre 18 e 42 px de altura (chips, "Esqueci minha senha", "Remover" foto, "Treinar", "Ouvir exemplo", resumo da legenda, links do rodapé). Todos passaram a ter **44 px** (WCAG 2.5.5). Medido de novo: 0 abaixo de 44 px.
5. **`service-worker.js` com erro de sintaxe** no arquivo local (terminava com uma barra-n literal, resto de uma edição). Corrigido; `node --check` passa. Versão do cache: `caa-estatico-2026-10-28-v9`.
6. **`scripts/testar-fila.mjs` falhava** (`aplicarImagem is not a function`) porque o teste não conhecia a função nova do catálogo. Ator de mentira acrescentado.

O que **não** pôde ser verificado aqui: o som da voz e a animação do avatar do VLibras (exigem um celular físico).

## 3. Figuras (ARASAAC)

- Antes: 772 cartões em alta qualidade (741 rótulos por palavra-chave exata). Faltavam 326 rótulos / 334 cartões.
- Agora: **1.057 de 1.103 cartões** em ARASAAC (1.020 rótulos: 741 exatos + 279 pela curadoria) — e, na segunda rodada, mais 29 criados no Google Flow, restando 17 com a figura original (ver seção 6).
- Como a curadoria foi feita: para cada rótulo sem palavra-chave exata, foram buscados candidatos na ARASAAC por sinônimos em **português de Portugal** (a biblioteca usa "frigorífico", "casa de banho", "autocarro"), inglês e espanhol; o Claude comparou **visualmente** (em folhas de contato, candidato por candidato) cada opção com a figura PCS original e só aceitou quando o sentido é o mesmo. A equipe pode revisar qualquer par em `scripts/curadoria-arasaac.json` e trocar o número. Pictogramas marcados pela API como sexo ou violência são excluídos. 43 dos 50 pares da curadoria que o Codex já tinha começado coincidiram com a escolha independente desta revisão.
- **Texto e cor das bordas não foram alterados.** Cores simples (Azul escuro, Pink, Cinza, Azul claro, Marrom), "Quadrado" e cartões só de texto (TÃO, QUASE, BASTANTE) ficaram com o original, porque a cor exata é o conteúdo da figura.
- Arquivos: `scripts/curadoria-arasaac.json` (279 pares), `scripts/gerar-arasaac.mjs` (agora lê a curadoria), `public/assets/js/arasaac-mapa.js` (gerado), `public/assets/arasaac/*_500.png` (987 cópias locais de 500 px, ~20 MB). O projeto público continua com ~50 MB (limite da Vercel: 100 MB).
- Licença: ARASAAC / Sergio Palao / Governo de Aragão, CC BY-NC-SA (uso não comercial, com atribuição). Já consta na página Créditos.
- Limite honesto: a troca muda o **estilo do desenho** (de PCS para ARASAAC) nesses cartões. Para manter os desenhos PCS idênticos em alta resolução é preciso a exportação licenciada da Tobii Dynavox; nenhuma figura foi copiada de fonte não oficial.

## 4. Código comentado

Foram acrescentados **97 comentários nas 11 páginas HTML** e **63 em scripts** (`treinos.js`, `ajustes.js`, `perfil.js`, `dicionario.js`, `prancha.js`, `arasaac.js`, `service-worker.js` e testes), todos com parábolas. Nenhuma linha de código foi alterada por esses comentários (conferido com `node --check` em todos os `.js`/`.mjs`).

## 5. Como repetir o teste

```bash
cd _ferramentas-teste          # pasta incluída no ZIP
pip install playwright pillow pygments python-docx
python capturar.py              # fotografa as 11 páginas (computador e celular)
python fluxo_mobile.py          # roteiro de toque (21 verificações)
python contraste.py             # contraste WCAG por tema
python alvos_toque.py           # alvos de toque >= 44 px
python montar_word.py           # remonta o Word com o código atual
```


## 6. Segunda rodada (28/10/2026, à tarde): fidelidade das PECS, Google Flow e visual

**Auditoria das 1.103 PECS contra a biblioteca (arquivo-fonte `supabase/fonte/dados-catalogo.js`):**
- Texto: 1.102 de 1.103 idênticos. O único diferente era a figura 37 ("Ir no banheiro" na biblioteca, "Banheiro" no banco por causa da migração 4). O site passou a mostrar "Ir no banheiro" (corretor em `catalogo.js`) e foi criada a migração `supabase/migrations/20261028000001_restaurar_ir_no_banheiro.sql` para corrigir o banco. **A migração foi aplicada no banco real** (Supabase CLI, `db push`, com autorização do Gustavo; só ela, a de 26/10 da busca ARASAAC continua pendente de propósito). O corretor em `catalogo.js` fica como rede de segurança. 207 cartões têm mais de uma palavra na biblioteca ("O que", "Por que", "Não quero estudar") e todos aparecem com o texto completo.
- Cor das bordas: 1.103 de 1.103 iguais à classe de Fitzgerald da biblioteca (nenhum cartão sem classe, nenhum com duas).
- Qualidade: 1.057 cartões em ARASAAC (até 2.500 px) + 29 criados no Google Flow (1024 px) + 17 ainda na figura original de 256 px (ver abaixo).

**Google Flow:** abriu-se um projeto no Flow (Chrome do Gustavo, modelo Nano Banana 2.1) e foram geradas, uma a uma, 31 ilustrações em estilo de pictograma (fundo branco, contorno fino, sem texto). Cada imagem foi comparada com a figura original do cartão; 29 foram aprovadas e recortadas em quadrado de 1024 px (`public/assets/figuras-hd/`, mapa em `public/assets/js/figuras-extras.js`). Ficaram com a figura original de propósito: **Usar insta** e **Ver vídeos** (logotipos do Instagram e do YouTube, que a IA não reproduz fielmente), **Já vou** (seta verde), as cores simples, formas (Quadrado, Linhas, Parênteses, Português, Geografia-ícone etc.) e cartões só de texto (TÃO, QUASE, BASTANTE, 20___, Por/pelo). Atenção: são ilustrações de IA no estilo PCS, não os desenhos PCS exatos; a Créditos informa isso.

**Visual (computador e celular):** no computador a grade tinha um vazio à direita (cartões presos em 256 px): agora crescem de 220 a 280 px e se centralizam. O botão do VLibras em páginas sem as abas do celular (Login, Cadastro, Créditos...) ficava alto demais; agora a distância vem de uma variável CSS (`--vlibras-baixo`). Service worker v10.

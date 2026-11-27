# CAA · Comunicação Aumentativa e Alternativa

Aplicativo web de comunicação por figuras, frases e voz para pessoas autistas. TCC da Etec, 2026. A interface oferece uma conta infantil acompanhada pelo responsável; o banco preserva marcadores históricos de contas antigas.

**Equipe:** Giovanna Caroline Ferreira Vieira, Gustavo Henrique Zamparo Vieira, Gustavo Sanches Alves, Isadora Luana Fornarolli e Maria Clara Aquino Bezerra. **Orientador:** Prof. Dr. Carlos Alberto Diniz.

Site publicado: [comunicaa.vercel.app](https://comunicaa.vercel.app) (deploy atualizado em 26/10/2026). O [repositório oficial informado pela equipe](https://github.com/Gustavoooooooooooooooo/caa-plataforma) contém outra implementação, em Next.js/TypeScript. Esta pasta contém a implementação HTML/CSS/JavaScript que já estava no endereço público; os códigos das duas implementações não foram mesclados. Veja o [estado da publicação](docs/ESTADO-DA-PUBLICACAO.md) antes de editar ou enviar arquivos ao GitHub.

## Por que essas tecnologias?

| Tecnologia | Uso | Decisão |
|---|---|---|
| HTML semântico | Estrutura, formulários e navegação | O navegador oferece botões, rótulos e foco sem um framework. |
| CSS | Layout responsivo, temas e contraste | Variáveis centralizam cores; regras por componente evitam alterações espalhadas. |
| JavaScript | Interações, voz, cache e fila local | Módulos pequenos por assunto; sem compilação obrigatória. |
| Web Speech API | Síntese de fala em português | Usa vozes disponíveis no navegador/aparelho. Qualidade e disponibilidade variam. |
| Service Worker | Cache das páginas e arquivos estáticos | Permite reabrir o app após a primeira visita, mesmo sem rede. |
| Supabase Auth + PostgreSQL | Login, catálogo e frases | Auth guarda credenciais; SQL permite transações e RLS por pessoa. |
| Vercel | Entrega dos arquivos de `public/` | Hospedagem estática com cabeçalhos de segurança. |

O cliente usa a **chave pública** do Supabase. Ela aparece no navegador por projeto; a segurança dos dados depende de Auth, permissões e RLS. Chaves secretas e `service_role` nunca devem entrar no frontend.

## Telas e arquivos

| Tela | HTML | JavaScript principal | Finalidade |
|---|---|---|---|
| Entrar | `public/login.html` | `login.js`, `auth.js` | Login Google ou e-mail, redefinição de senha. |
| Criar conta | `public/cadastro.html` | `cadastro.js`, `auth.js` | Registro e primeiro perfil. |
| Casa | `public/index.html` | `prancha.js`, `crianca.js`, `catalogo.js` | Montar, falar e guardar frases. |
| Tabelas | `public/tabelas.html` | `tabelas.js` | Navegar por assuntos e classes. |
| Treinos | `public/treinos.html` | `treinos.js` | Reconhecimento opcional com pastas práticas embaralhadas e resposta sem punição. |
| Perfil | `public/perfil.html` | `perfil.js` | Nome, nascimento, foto local, suporte e acesso às métricas. |
| Métricas | `public/dicionario.html` | `dicionario.js`, `graficos.js` | Histórico e indicadores da própria conta. |
| Ajustes | `public/ajustes.html` | `ajustes.js`, `acessibilidade.js`, `voz.js` | Temas, visão de cores, texto, movimento e fala. |
| Informativas | `creditos.html`, `termos.html`, `privacidade.html` | `base.js` | Autoria, regras e privacidade. |

`base.js` inicializa Supabase e utilitários em `window.CAA`. `interface.js` monta a navegação compartilhada. `estilo.css` contém o visual. `service-worker.js` guarda apenas recursos estáticos. `scripts/gerar-config.mjs` gera `config.js` com URL e chave pública a partir do ambiente. `supabase/gerar-catalogo.mjs` gera a migração do catálogo a partir de `supabase/fonte/dados-catalogo.js`.

Explicação de funções, nomes e decisões: [Documentação do código](docs/DOCUMENTACAO-DO-CODIGO.md).

## O que acontece quando uma frase é salva?

1. Cada toque altera o rascunho e grava os IDs das figuras no `localStorage` da conta.
2. Ao tocar **Salvar** (ou **Falar** no Modo Criança), o app cria um identificador UUID e grava o pedido pendente no aparelho **antes** de tentar a rede.
3. Com conexão, `salvar_frase_confiavel` valida a pessoa, o tipo e de 1 a 40 figuras. Em uma transação, grava `frase`, `cria` e `contem`.
4. A função associa a chave UUID à frase. Se a resposta se perder e o pedido for repetido, devolve o ID já gravado.
5. Só depois da confirmação o app remove o pedido local. Sem conexão, mostra a quantidade pendente e tenta novamente ao voltar a rede, abrir a aba ou entrar na Casa.

O cache local não é um backup externo: limpar os dados do navegador, desinstalar o app ou trocar de aparelho antes da sincronização pode apagar pedidos pendentes. O cache de figuras e páginas é preenchido após a primeira visita; uma figura ainda não aberta pode não aparecer offline.

## Banco e segurança

O modelo mantém as sete tabelas do DER: `usuario`, `frase`, `categoria`, `palavras_pecs`, `cria`, `contem` e `tem`. As colunas operacionais `frase.chave_cliente` e `contem.ordem` protegem contra duplicação e preservam a sequência. `contem` usa `(id_frase, ordem)` como chave primária, permitindo repetir a mesma figura em posições diferentes.

- RLS está ligado nas sete tabelas. Visitantes sem login não recebem acesso ao catálogo nem a dados pessoais.
- Pessoas autenticadas leem o catálogo; cada pessoa lê e atualiza seu próprio `usuario` e vê somente frases ligadas a ela por `cria`.
- O frontend não tem permissão direta para inserir frases: usa a função validada `salvar_frase_confiavel`. `minhas_frases` lê o histórico com RLS e ordem explícita.
- A coluna `usuario.senha` do DER fica nula; a senha real pertence ao Supabase Auth.
- Foto, telefone, frase-chave das métricas e preferências ficam no navegador e são isolados por conta. O rascunho do perfil também é local.
- `supabase/pending/20261001000005_conta_infantil_unica.sql` é uma **proposta não aplicada** de reescrita dos marcadores de perfil. Ela está fora de `migrations/` para preservar os valores históricos.

As migrações aplicadas no projeto Supabase `comunicaa` são 1 a 4 e as versões `20261020170447` e `20261020171051`. A pasta `supabase/migrations/` deve espelhar esse histórico.

### Biblioteca ARASAAC

Em produção, o catálogo troca a imagem por um pictograma ARASAAC somente quando o rótulo completo da palavra corresponde a uma palavra-chave oficial ou consta na curadoria revisada. A versão oficial de até 2.500 px é servida pela CDN ARASAAC; uma cópia local de 500 × 500 px serve de reserva caso a conexão falhe. A busca usa o ranking oficial para escolher entre resultados exatos. O mapa reproduzível e o gerador estão em `public/assets/js/arasaac-mapa.js` e `scripts/gerar-arasaac.mjs`.

O banco tem 1.103 cartões (1.106 no arquivo-fonte, que inclui 3 bebidas alcoólicas fora da prancha infantil). Em 28/10/2026 o mapa passou a cobrir 1.020 rótulos, ou **1.057 cartões em ARASAAC**: 741 rótulos por palavra-chave exata da API e 279 pela curadoria revisada (`scripts/curadoria-arasaac.json`), na qual cada par cartão → pictograma foi comparado visualmente com a figura original (sinônimos em português de Portugal, inglês e espanhol; pictogramas marcados como sexo ou violência são excluídos). Para outros **29 cartões** sem equivalente (frases como "Não quero estudar" e "Como foi teu dia?", Polenta, Peso, Terapia...) foram criadas ilustrações no **Google Flow** (IA), 1024 px, aprovadas uma a uma contra a figura original (`public/assets/figuras-hd/`, mapa em `public/assets/js/figuras-extras.js`). Os **17 cartões restantes** mantêm a figura original de propósito: cores simples (a cor exata é o conteúdo da figura), formas (Quadrado, Linhas, Parênteses), cartões só de texto (TÃO, QUASE, BASTANTE, 20___, Português, Por/pelo), a seta "Já vou" e os logotipos Usar insta e Ver vídeos. O texto do cartão e a cor da borda nunca são alterados. Para regerar o mapa: `node scripts/gerar-arasaac.mjs`. Detalhes: `docs/REVISAO-MOBILE-VLIBRAS-FIGURAS-2026-10-28.md` e `docs/ARASAAC-IMPLEMENTACAO-2026-10-26.md`.

O seletor de busca livre da biblioteca requer aplicar a migração `supabase/migrations/20261026190000_pictogramas_arasaac.sql` antes de publicá-lo: ela cria a tabela de referências com RLS e a função transacional de gravação. Essa migração ainda não foi aplicada ao projeto remoto. O deploy atual cobre as imagens correspondentes sem alterar dados ou schema do Supabase.

Os pictogramas ARASAAC são de Sergio Palao, propriedade do Governo de Aragão, e estão sob licença Creative Commons BY-NC-SA. Atribuição e compartilhamento pela mesma licença são obrigatórios, e a autorização pública exclui o uso comercial. O app mostra esses créditos junto à busca e na página Créditos. Se o projeto tiver uso comercial, é necessário obter autorização antes de usar esse catálogo. ARASAAC é uma biblioteca de CAA diferente do método e da marca PECS.

## Acessibilidade e imagens

Todas as páginas incluem o [script oficial do VLibras](https://www.vlibras.gov.br/doc/widget/installation/webpageintegration.html). A política de segurança da Vercel permite o script e os ícones redirecionados para o CDN oficial usado pelo widget. Há foco visível, rótulos, link para pular ao conteúdo, suporte a teclado, texto maior, redução de movimento, alto contraste e voz opcional. A leitura ao navegar anuncia nomes e estados dos controles por foco ou toque, sem pronunciar o que foi digitado. Ajustes de visão de cores mudam a paleta e aplicam filtro à página inteira, inclusive logo, fotografias e figuras. Os nomes e contornos continuam visíveis sem depender apenas de cor.

Dez PNGs de nove conceitos agora usam as versões de 1.254 × 1.254 px que já estavam no commit publicado do repositório; duas figuras representam “Você”. A troca removeu cópias locais menores de 256 × 256 px. A integração ARASAAC agora fornece imagens oficiais de 2.500 px para os rótulos exatos; os demais mantêm a figura existente. Veja a [auditoria das figuras](docs/AUDITORIA-FIGURAS-PECS.md) e o [relatório de cobertura ARASAAC](docs/ARASAAC-IMPLEMENTACAO-2026-10-26.md).

**Não há certificação WCAG AAA.** Ela exige avaliação manual de cada página e fluxo, inclusive teclado, leitor de tela, áudio, zoom e contrastes em todos os modos. A referência é a [WCAG 2.2 do W3C](https://www.w3.org/TR/WCAG22/). O VLibras complementa a acessibilidade, sem substituir legendas, texto acessível ou interpretação humana.

## Rodar e verificar

Requer Node.js 18+ e Python 3 para o verificador HTML.

```bash
# Copie .env.example para .env e defina SUPABASE_URL e SUPABASE_KEY (pública).
npm run build
npm run dev
node scripts/testar-fila.mjs
node scripts/testar-voz.mjs
python scripts/verificar-html.py
```

`npm run dev` abre `http://localhost:5500`. O arquivo `config.js` gerado, `.env`, `.env.local` e `.env.db` ficam fora do Git. O deploy atual foi enviado diretamente ao projeto Vercel `play-one-cine-s-projects/comunicaa`, que controla `comunicaa.vercel.app`. O repositório oficial em Next.js é um projeto distinto; não substitua sua branch principal pelos arquivos desta pasta sem um trabalho específico de integração e validação.

## Materiais de apoio

- [Capítulo 3 com 52 arquivos de código em Word](docs/CAPITULO-3-CODIGO-COMPLETO.docx)
- [Diário de bordo de 26/10/2026](docs/DIARIO-DE-BORDO-2026-10-26.txt)
- [Relatório da revisão final](docs/RELATORIO-REVISAO-FINAL.md)
- [Estado da publicação e relação com o GitHub oficial](docs/ESTADO-DA-PUBLICACAO.md)
- [Documentação do código e perguntas da banca](docs/DOCUMENTACAO-DO-CODIGO.md)
- [Proposta pedagógica](docs/PROPOSTA-PEDAGOGICA-CAA.md)
- [Auditoria das figuras](docs/AUDITORIA-FIGURAS-PECS.md)
- [Revisão mobile e packs de 26/10/2026](docs/REVISAO-MOBILE-PACKS-2026-10-26.md)
- [Login Google](docs/GUIA-LOGIN-GOOGLE.md)
- [E-mail no Supabase](docs/GUIA-EMAIL-SUPABASE.md)

Projeto acadêmico. O uso em contextos de cuidado ou educação precisa de avaliação com usuários e profissionais.

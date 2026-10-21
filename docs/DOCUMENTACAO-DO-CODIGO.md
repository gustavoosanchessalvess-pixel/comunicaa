# Guia técnico do CAA para a equipe e a banca

Este guia descreve o código em 20 de outubro de 2026. Leia primeiro o [README](../README.md), que apresenta arquitetura, dados e limites de verificação. Os comentários dentro dos arquivos mostram o contexto das funções; este documento liga os módulos entre si. Um comentário em cada linha repetiria a sintaxe e dificultaria localizar as regras importantes.

## 1. O mapa em um minuto

```text
Pessoa → HTML (controles) → JavaScript (interação) → Supabase Auth/RLS/PostgreSQL
                    ↘ CSS (aparência)       ↘ localStorage (rascunho/fila)
                    ↘ Web Speech API         ↘ service worker (páginas/figuras)
```

**Parábola:** o HTML é o desenho da casa, o CSS é a decoração, o JavaScript é quem acende a luz e abre as portas, e o banco é o arquivo guardado com chave. O RLS confere a identidade antes de mostrar cada ficha.

**Por que JavaScript puro?** O projeto é um site estático com poucas telas e interações diretas. Essa escolha reduz a infraestrutura de build e ajuda a equipe a acompanhar o fluxo no navegador. Não significa que frameworks sejam inseguros ou sempre lentos.

**Por que PostgreSQL?** Frase, autoria e sequência de figuras precisam ser gravadas juntas. Uma transação garante que o histórico não fique com metade da frase. Chaves estrangeiras evitam referências a figuras inexistentes.

## 2. Convenções de nomes e sintaxe

| Nome / sintaxe | Sentido no projeto |
|---|---|
| `CAA` | Objeto compartilhado em `window`; impede espalhar variáveis globais. |
| `CAA.db` | Cliente Supabase criado uma vez em `base.js`. A chave é pública, e o RLS protege linhas. |
| `CAA.usuario` | Linha do perfil na tabela `usuario`; é diferente da sessão de Auth. |
| `CAA.sessaoAtual.user.id` | UUID estável da conta autenticada; prefixa dados locais para não misturar contas. |
| `id_frase`, `id_palavra`, `id_usuario` | Identificadores relacionais inteiros do DER. |
| `p_...` em SQL | Parâmetro recebido pela função; `v_...` é variável interna. |
| `const` | Referência que não será reatribuída; um array `const` ainda pode receber itens. |
| `let` | Estado que muda, como `mensagem`, `salvando` e `filtro`. |
| `async/await` | Espera rede, banco ou voz sem travar o restante da página. |
| `try/catch/finally` | Trata falha e sempre libera botões/estado no `finally`. |
| `Map` | Busca figura por ID sem percorrer a lista inteira. |
| `?.` e `||` | Acessam dado opcional e usam valor alternativo quando ausente. |
| `textContent` | Exibe texto digitado como texto, evitando executar HTML fornecido por usuários. |
| `aria-*` | Informa nome/estado de controles às tecnologias assistivas. |

## 3. Inicialização de toda página

Os scripts no HTML usam `defer`: são baixados durante a leitura da página e executados depois, na ordem escrita. `config.js` define URL e chave pública; `supabase.js` fornece a biblioteca; `base.js` cria `CAA.db`; módulos seguintes usam `CAA`. Se mudar a ordem, um módulo pode tentar usar `CAA.db` antes de existir.

`interface.js` chama `CAA.auth.exigirUsuario()` nas telas internas, monta menu e abas, e esconde o carregamento. `auth.js` lê a sessão de Auth, procura a linha `usuario` sob RLS e a cria no primeiro acesso. Uma cópia local do perfil é usada somente quando a rede cai e a sessão ainda pertence à mesma conta. O servidor continua decidindo permissões quando a rede volta.

`service-worker.js` guarda páginas, CSS, JS, fontes e imagens abertas. Ele só intercepta requisições da origem do site, nunca chamadas ao Supabase. Na rede, busca conteúdo atualizado; sem rede, usa a cópia local. A primeira visita ainda precisa de conexão.

## 4. Como uma frase percorre o sistema

1. `catalogo.js` pagina as tabelas `categoria`, `palavras_pecs` e `tem` em blocos de até 1.000 linhas. Organiza os dados em `Map` e guarda o catálogo no navegador.
2. `prancha.js:escolher()` coloca o `id` da figura no array `mensagem`. A posição no array é a ordem da frase.
3. `mudouMensagem()` grava o rascunho por UUID da conta em `localStorage`. Se o navegador bloquear, tenta `sessionStorage` e avisa.
4. `desenharFrase()` transforma IDs em cartões visuais; `textoDaFrase()` une os textos para leitura. A imagem tem texto visível, então seu `alt` pode ficar vazio para não repetir a palavra.
5. `falarFrase()` entrega o texto a `voz.js`, que usa `speechSynthesis`. No Modo Criança, falar também pede salvamento silencioso.
6. `salvarFrase()` copia os IDs, classifica a intenção e cria um UUID. O pedido é gravado numa chave local própria antes do RPC. A mensagem só sai da faixa depois dessa gravação local.
7. `sincronizarPendentes()` envia cada pedido ao RPC `salvar_frase_confiavel`. Se falhar, mantém a chave e tenta depois. Se confirmar, apaga apenas aquela chave.
8. A função SQL usa um bloqueio transacional pela chave UUID e devolve o mesmo `id_frase` em tentativas repetidas. Insere frase, autoria e itens com `ordem` explícita. `minhas_frases` lê nessa ordem.

**Por que UUID?** Se a internet cair depois que o banco gravou e antes de o navegador receber a resposta, o app não sabe se deve reenviar. Reenviar com o mesmo UUID permite ao banco reconhecer o pedido anterior. É a etiqueta de uma encomenda: duas tentativas de entrega continuam sendo a mesma encomenda.

**Por que `contem.ordem`?** A posição física de uma linha no PostgreSQL (`ctid`) pode mudar. Uma coluna explícita conserva a ordem ao longo do tempo, inclusive quando uma figura se repete na mesma frase.

**O que a fila não promete:** o dado pendente existe só naquele navegador até sincronizar. Limpar o armazenamento ou perder o aparelho apaga o que ainda não chegou ao banco. Não existe sincronização entre dispositivos sem rede.

## 5. Banco, permissões e segurança

| Tabela | Conteúdo | Acesso no site |
|---|---|---|
| `usuario` | Nome, e-mail, nascimento, marcador histórico de perfil | Cada pessoa lê/edita a própria linha. |
| `frase` | Data, tipo, chave de idempotência | Cada pessoa lê/apaga apenas frases ligadas a ela. Inserção via RPC. |
| `cria` | Pessoa, frase, data, quantidade | Cada pessoa lê suas ligações. |
| `contem` | Frase, figura, posição | Cada pessoa lê os itens das próprias frases. |
| `categoria`, `palavras_pecs`, `tem` | Catálogo e categorias | Leitura para autenticados; edição pela equipe no banco. |

RLS está habilitado nas sete tabelas. `privado.meu_id_usuario()` associa o e-mail assinado no JWT à linha `usuario`. A função fica fora do esquema exposto. `salvar_frase_confiavel` é `SECURITY DEFINER` porque o frontend não tem permissão direta para escrever em três tabelas; ela valida identidade, quantidade, tipo e figuras. `minhas_frases` é `SECURITY INVOKER`: a leitura segue RLS. O aviso do Security Advisor sobre execução autenticada da função de gravação é esperado e deve ser reavaliado se a função mudar.

`senha` existe no DER, mas permanece nula; o Supabase Auth guarda e verifica a senha. `scripts/gerar-config.mjs` rejeita chaves secretas e gera apenas configuração pública. O Google usa OAuth por redirecionamento com PKCE, sem inserir senha Google no app.

A migração `supabase/pending/20261001000005_conta_infantil_unica.sql` não foi aplicada. Ela mudaria marcadores de perfil de contas antigas, então ficou preservada para avaliação separada. O frontend atual não reescreve esses marcadores automaticamente.

## 6. Mapa de arquivos JavaScript

| Arquivo | Responsabilidade | Funções/pontos para explicar |
|---|---|---|
| `base.js` | Cliente, preferências, foto, aviso, datas e registro do cache | `CAA.prefs.ler/salvar`, `CAA.toast`, `CAA.mensagemErro`. |
| `auth.js` | Sessão, cadastro da linha `usuario`, Google, sair | `exigirUsuario`, `criarUsuario`, `atualizarUsuario`. |
| `interface.js` | Menu, abas, cabeçalho e carregamento comuns | `paginasDo`, `CAA.iniciarPaginaInterna`. |
| `acessibilidade.js` | Aplicar tema, visão de cores, texto e movimento | `aplicar`, `salvar`, narrador no foco. |
| `ajustes.js` | Ligar controles e prévia da voz | `ligarAparencia`, `ligarVoz`, `ligarAlternador`. |
| `voz.js` | Escolher e usar uma voz pt-BR | `nota`, `vozAtual`, `textoParaFala`, `falar`. |
| `catalogo.js` | Buscar, organizar, rotular e armazenar figuras | `buscarTudo`, `organizar`, `criarCartao`, `minhasFiguras`. |
| `prancha.js` | Montar frase, falar, fila e sincronização | `escolher`, `salvarFrase`, `sincronizarPendentes`. |
| `crianca.js` | Pastas e paginação de figuras grandes | `montarPastas`, `desenhar`, `ligarCadeado`. |
| `tabelas.js` | Mostrar categorias e suas cores | `corDaCategoria`, `preencher`. |
| `treinos.js` | Embaralhar 19 pastas práticas, evitar respostas recentes, perguntar com duas figuras e dar retorno sem punição | `proximoGrupo`, `montarMissao`, `responder`. |
| `perfil.js` | Dados, rascunho, foto, cópia do contato de suporte e chave local das métricas | `ligarPerfil`, `ligarSuporte`, `reduzirImagem`, `ligarChave`. |
| `dicionario.js` | Indicadores, histórico e exportação | `indicadores`, `desenharTudo`, `apagarFrase`, `exportarCSV`. |
| `graficos.js` | Gráficos SVG sem biblioteca externa | `quadro`, `topoDaEscala`. |
| `login.js`, `cadastro.js` | Formulários de entrada | `avisar`, `ocupado`, `iniciar`. |

`config.example.js` mostra o formato esperado; `config.js` é gerado e ignorado pelo Git. O CSS usa variáveis `--fundo`, `--texto`, `--azul` etc.; `html[data-tema]` e `html[data-daltonismo]` trocam regras. A folha contém componentes, responsividade, estados e preferências visuais.

## 7. Acessibilidade: o que foi feito e o que falta provar

- HTML em pt-BR, nomes de controles, foco visível, link para pular conteúdo e ações possíveis por teclado.
- O seletor de voz abre com seta, navega com setas/Home/End e fecha com Escape.
- Botões principais na paleta padrão têm contraste calculado de pelo menos 7:1 para texto branco. Isso não certifica os demais elementos nem os modos com filtro.
- Toda figura possui legenda; a borda colorida é uma pista adicional. Texto maior e redução de movimento estão disponíveis.
- O [VLibras oficial](https://www.vlibras.gov.br/doc/widget/installation/webpageintegration.html) é carregado pelo script do governo em todas as páginas. O app não desenha um ícone próprio. `vercel.json` permite também os arquivos que o serviço redireciona para `cdn.jsdelivr.net`.
- A leitura opcional em `acessibilidade.js` anuncia o nome e o estado dos controles no foco e no toque. Para campos de entrada, anuncia o rótulo, sem ler o valor digitado.
- Os modos de daltonismo mudam a paleta e filtram a página inteira, incluindo logo, imagens, figuras e gráficos. Isso é uma preferência visual, não uma correção clínica nem uma simulação validada.
- A [WCAG 2.2](https://www.w3.org/TR/WCAG22/) exige atender A, AA e AAA em páginas completas para declarar AAA. Falta validação manual com leitores de tela, navegação por teclado em todos os fluxos, zoom, áudio e pessoas usuárias. Não declare conformidade AAA na apresentação.

## 8. Perguntas prováveis da banca

**Por que não há coluna de senha com texto?** Porque autenticação pertence ao Supabase Auth; uma senha em tabela de aplicação criaria exposição desnecessária.

**A chave pública no JavaScript libera os dados?** Não. Ela identifica o projeto. O JWT identifica a conta e o RLS limita linhas no PostgreSQL. Uma chave `service_role` seria perigosa no navegador e o gerador a recusa.

**Se a rede cair após salvar, duplicará?** O pedido local tem UUID. O banco grava esse UUID e devolve a frase já criada quando recebe novamente a mesma chave.

**Se a rede cair antes de salvar?** Os IDs da frase em edição ficam no armazenamento local da conta. Após a primeira visita, páginas e catálogo podem abrir do cache; conteúdo ainda não armazenado pode exigir rede.

**O responsável vê dados de outras contas?** Não pela interface e pelas políticas RLS. A chave local das métricas apenas evita abertura acidental no aparelho; não concede acesso a outro usuário e não substitui login.

**Por que `ctid` deixou de ser usado?** Ele representa posição física temporária no banco. `contem.ordem` é dado lógico estável e forma a chave primária junto ao ID da frase.

**Por que há `SECURITY DEFINER`?** O navegador não recebe `INSERT` direto nas três tabelas da frase. A função validada executa a gravação atômica. Ela tem `search_path` fixo, valida a conta e os parâmetros e só pode ser chamada por autenticados.

**A voz funciona igual em todos os aparelhos?** Não. A Web Speech API depende do navegador e das vozes instaladas ou fornecidas pelo sistema. Algumas vozes podem depender de rede. O texto permanece na tela se a fala falhar.

**As figuras são de alta resolução?** Todos os arquivos têm 256 × 256 pixels. Foi removida uma regra que podia forçar bordas serrilhadas. Mais pixels gerados não recuperam detalhes ausentes; originais licenciados melhores seriam necessários.

**O VLibras garante acessibilidade total?** Não. Ele é um recurso de tradução para Libras. Rótulos, foco, contraste, estrutura, teclado e testes com pessoas continuam necessários.

**O projeto está conforme AAA?** Não há evidência suficiente para afirmar isso. A equipe pode demonstrar os recursos implementados e a lista de verificações pendentes, sem usar selo de conformidade.

## 9. Verificação e publicação

`python scripts/verificar-html.py` verifica idioma, título, rótulos básicos, IDs repetidos e arquivos locais. `node scripts/testar-fila.mjs` exercita rascunho, rede e armazenamento; `node scripts/testar-voz.mjs` cobre toques rápidos e parada da fala. `node --check` em cada JS verifica sintaxe. A auditoria SQL confere RLS, políticas, colunas, ordem, contagens e avisos do Supabase. Essas checagens não substituem um teste com login real em desktop e celular.

Antes de publicar, confira o diff, não inclua `.env` nem `config.js`, compare migrações locais com o histórico remoto, gere o build e verifique cada fluxo autenticado em um deploy de prévia. O repositório remoto e a equipe Vercel precisam estar autenticados na conta que possui `comunicaa`. O arquivo `supabase/pending` não entra em uma aplicação automática de migrações.

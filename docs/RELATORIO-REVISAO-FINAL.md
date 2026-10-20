# Relatório da revisão final · 20/10/2026

## Estado verificado

| Área | Resultado e evidência |
|---|---|
| Banco | As sete tabelas públicas estão com RLS ativo. Antes e depois das migrações havia 6 frases; nenhuma figura ficou sem `ordem`. |
| Gravação | A função `salvar_frase_confiavel` foi testada em transação revertida: repetir o mesmo UUID devolveu a mesma frase. `anon` não tem permissão de execução; `authenticated` tem. |
| Fila local | `node scripts/testar-fila.mjs` passou para rascunho, rede indisponível, reenvio e recusa de armazenamento. |
| Voz | `node scripts/testar-voz.mjs` passou para toques rápidos e parada. A qualidade acústica depende do navegador/aparelho e exige ensaio real. |
| HTML | `python scripts/verificar-html.py` passou: idioma, títulos, rótulos básicos, IDs e referências locais. |
| JavaScript | `node --check` passou em todos os módulos, scripts e service worker. `node scripts/gerar-config.mjs` gerou a configuração pública. |
| VLibras | As 11 páginas usam o script oficial; não há botão local nem emoji de Libras. |
| Figuras | 1.103 PNG válidos de 256 × 256 px; regra de renderização serrilhada removida. Originais locais têm a mesma resolução. |
| Git | Revisão e ajuste responsivo registrados em commits locais até `52d19a5`. Backups e arquivos de ambiente não entram no Git. |
| Mobile | Auditoria estática das 11 páginas; treino reorganizado em uma coluna até 1100 px e modo criança com rolagem em telas abaixo de 540 px de altura. Sem ensaio visual em aparelho real. |
| Relatório técnico | Word de 181 páginas com os 52 arquivos de código versionados, função e relações; conteúdo textual comparado com o repositório e exportação conferida. |

## Melhorias aplicadas

- Rascunho da frase e do perfil salvo no aparelho; pedidos confirmados saem da fila local, falhas permanecem para nova tentativa.
- Cache de páginas, scripts, fontes e figuras já abertas para uso após a primeira visita sem rede.
- Identificador de pedido no banco para evitar duplicação após resposta perdida; posição explícita e chave primária em `contem`.
- Preferências pessoais vinculadas ao UUID da conta no aparelho; logout só redireciona depois de confirmação do Auth.
- Cores principais com contraste de texto branco de pelo menos 7:1 na paleta padrão; filtro visual aplicado a toda a página nos modos de visão de cores.
- Seletor de voz com setas, Home, End e Escape; fala anterior não volta após um toque rápido ou parada.
- README e guia técnico atualizados para o fluxo real.

## Limites e pendências

1. **Persistência local:** o armazenamento do navegador pode ser apagado pelo usuário ou pelo sistema. A fila reduz o risco de perda durante falta de rede, mas a confirmação definitiva só acontece quando o banco responde.
2. **Publicação:** os commits desta revisão ainda não chegaram ao GitHub. O terminal não conseguiu resolver o host do GitHub, o navegador estava sem sessão GitHub e a equipe Vercel aberta não continha o projeto `comunicaa`. O site público ainda serve a versão anterior.
3. **Teste visual e funcional autenticado:** o navegador de automação não conseguiu abrir o servidor local e bloqueou a URL `file:`. Portanto esta revisão não recebeu validação visual de todas as telas novas em desktop/celular nem teste real de login/voz/VLibras após deploy.
4. **WCAG AAA:** não foi certificado. É necessário ensaio manual de páginas completas, zoom, contraste nos cinco modos, teclado, leitores de tela e pessoas usuárias.
5. **Imagens:** não houve substituição por arquivos externos. A versão ARASAAC encontrada usa pictogramas e licença diferentes, exigindo mapeamento e atribuição antes de qualquer troca.
6. **Advisor Supabase:** permanecem avisos de funções `SECURITY DEFINER` chamáveis por autenticados (acesso intencional e validado no RPC) e de proteção contra senhas vazadas desativada. O último ajuste depende das configurações de Auth no painel.
7. **Migração de perfis históricos:** a revisão automática rejeitou aplicar `20261001000005_conta_infantil_unica.sql`, pois ela reescreveria marcadores de todas as contas antigas. Foi preservada em `supabase/pending` e o frontend deixou de reescrever esses marcadores sozinho.

## Sequência para concluir a publicação

1. Conectar a conta GitHub que controla `gustavoosanchessalvess-pixel/comunicaa` e enviar `main` (há commits locais à frente de `origin/main`).
2. Abrir a equipe Vercel proprietária de `prj_1xzpxdZrjJM2UCN0qXzkXxMvvU54`; validar as variáveis públicas e implantar um preview do commit.
3. Testar no preview: login, Casa, queda de rede com frase pendente, reabertura, voz, VLibras, Ajustes, Tabelas, Treinos, Perfil e Métricas em desktop/celular.
4. Promover o preview verificado para `comunicaa.vercel.app` e confirmar o conteúdo e logs do deploy.

Não execute automaticamente o SQL em `supabase/pending`. As migrações de gravação e ordem já estão no banco de produção.

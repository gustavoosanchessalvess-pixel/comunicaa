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
| VLibras | Script e imagens oficiais aparecem no domínio publicado. Com a conexão restrita aos dados versionados do widget, o avatar carregou e apareceu em ação no navegador. Ainda cabe ensaio em telefone real. |
| Figuras | Dez PNG de nove conceitos foram refeitos em 1254 × 1254 px; os demais preservam a resolução original de 256 × 256 px. |
| Git | Revisão salva localmente. A conta Git atual não possui escrita no repositório oficial Next.js informado pela equipe. |
| Mobile | Navegador limpo em 390 px: login sem rolagem horizontal, VLibras presente, controles escuro/alto contraste conferidos por captura. Ainda cabe testar em aparelhos reais. |
| Relatório técnico | Word com o código integral regenerado após as alterações; conferir o resultado de `verificar_capitulo.py` antes de apresentar. |

## Melhorias aplicadas

- Rascunho da frase e do perfil salvo no aparelho; pedidos confirmados saem da fila local, falhas permanecem para nova tentativa.
- Cache de páginas, scripts, fontes e figuras já abertas para uso após a primeira visita sem rede.
- Identificador de pedido no banco para evitar duplicação após resposta perdida; posição explícita e chave primária em `contem`.
- Preferências pessoais vinculadas ao UUID da conta no aparelho; logout só redireciona depois de confirmação do Auth.
- Cores principais com contraste de texto branco de pelo menos 7:1 na paleta padrão; filtro visual aplicado a toda a página nos modos de visão de cores.
- Seletor de voz com setas, Home, End e Escape; fala anterior não volta após um toque rápido ou parada.
- README e guia técnico atualizados para o fluxo real.

## Limites e pendências

1. **Persistência local:** limpar os dados do navegador pode apagar pedidos ainda não sincronizados; a confirmação definitiva ocorre quando o banco responde.
2. **Login:** Gustavo entrou na conta pelo navegador e a Casa e as Tabelas carregaram. A verificação não exigiu nem registrou sua senha.
3. **Teste em aparelho:** a largura de 390 px foi simulada no navegador. Voz, animação completa do VLibras e todos os fluxos precisam de conferência humana no telefone usado na apresentação.
4. **WCAG AAA:** não foi certificado. A avaliação precisa abranger páginas completas, zoom, teclado, leitor de tela, áudio e pessoas usuárias.
5. **GitHub oficial:** a credencial atual recebeu 403 no teste de escrita em `Gustavoooooooooooooooo/caa-plataforma`; esse repositório contém outra implementação Next.js. O ZIP e a Vercel trazem a versão estática em uso.
6. **Supabase:** a proposta `supabase/pending/20261001000005_conta_infantil_unica.sql` não foi aplicada porque reescreveria perfis antigos. As migrações de gravação e ordem já foram aplicadas.

Veja `ESTADO-DA-PUBLICACAO.md` para o ID do deploy final e `AUDITORIA-FIGURAS-PECS.md` para os arquivos refeitos.

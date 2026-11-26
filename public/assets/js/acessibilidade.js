// =====================================================================
// acessibilidade.js · PREFERÊNCIAS VISUAIS, NARRADOR E VLIBRAS
// ---------------------------------------------------------------------
// Este arquivo é carregado em todas as telas. As preferências ficam no
// aparelho para que a criança encontre o mesmo visual no próximo acesso.
// O VLibras é o widget oficial do Governo Digital e traduz textos para
// Libras. Ele complementa, mas não substitui, um intérprete humano.
// =====================================================================
'use strict';

(function () {
  const CHAVES = {
    tema: 'aparencia',
    daltonismo: 'daltonismo',
    texto: 'texto-grande',
    movimento: 'reduzir-movimento',
    narrador: 'narrador-foco',
  };

  // Aplica as preferências antes das interações para diminuir mudanças
  // visuais perceptíveis entre uma página e outra.
  function aplicar() {
    const tema = CAA.prefs.ler(CHAVES.tema, 'claro');
    const daltonismo = CAA.prefs.ler(CHAVES.daltonismo, 'padrao');
    document.documentElement.dataset.tema = ['escuro', 'contraste'].includes(tema) ? tema : 'claro';
    // Os quatro perfis preservam texto e ícones; eles só trocam a paleta
    // visual para reduzir pares de cores difíceis de diferenciar.
    if (['protanopia', 'deuteranopia', 'tritanopia', 'acromatopsia'].includes(daltonismo)) document.documentElement.dataset.daltonismo = daltonismo;
    else delete document.documentElement.dataset.daltonismo;
    document.documentElement.classList.toggle('texto-grande', CAA.prefs.ler(CHAVES.texto, false));
    document.documentElement.classList.toggle('movimento-reduzido', CAA.prefs.ler(CHAVES.movimento, false));
  }

  function salvar(chave, valor) {
    CAA.prefs.salvar(chave, valor);
    aplicar();
  }

  // O narrador opcional anuncia controles ao navegar com teclado ou tocar.
  // Ele lê o nome dos campos, nunca o conteúdo digitado (como uma senha).
  let ultimoTexto = '';
  let ultimaLeitura = 0;
  function lerControle(alvo) {
    if (!CAA.prefs.ler(CHAVES.narrador, false) || !CAA.voz) return;
    if (!(alvo instanceof Element)) return;
    const controle = alvo.closest('a, button, input, textarea, select, [role="button"], [role="tab"]');
    if (!controle || controle.disabled) return;
    const rotulo = controle.getAttribute('aria-label') ||
      (controle.labels && [...controle.labels].map((label) => label.textContent).join(' ')) ||
      (controle.id && document.querySelector('label[for="' + CSS.escape(controle.id) + '"]')?.textContent) ||
      (controle.tagName === 'INPUT' ? controle.placeholder : '') ||
      controle.innerText || controle.textContent || '';
    let texto = rotulo;
    if (controle.hasAttribute('aria-pressed')) texto += controle.getAttribute('aria-pressed') === 'true' ? ', ativado' : ', desativado';
    if (controle.hasAttribute('aria-selected')) texto += controle.getAttribute('aria-selected') === 'true' ? ', selecionado' : ', não selecionado';
    const limpo = texto.replace(/\s+/g, ' ').trim().slice(0, 180);
    if (!limpo || (limpo === ultimoTexto && Date.now() - ultimaLeitura < 1500)) return;
    ultimoTexto = limpo;
    ultimaLeitura = Date.now();
    CAA.voz.falar(limpo);
  }
  document.addEventListener('focusin', (evento) => lerControle(evento.target));
  document.addEventListener('click', (evento) => lerControle(evento.target), true);

  // O HTML de cada página inclui o script oficial, que inicializa o botão sozinho.

  // -------------------------------------------------------------------
  // POSIÇÃO DO BOTÃO DO VLIBRAS
  // O botão oficial nasce no meio da lateral direita e, no celular, cobre
  // a busca e as figuras. Ele mora dentro de um "quarto trancado só por
  // fora" (Shadow DOM aberto): o CSS da nossa página não entra lá. A saída
  // é deixar um bilhete DENTRO do quarto: uma folha de estilo própria que
  // ancora o botão no canto de baixo, acima do menu das abas do celular.
  // Se um dia o governo fechar esse quarto, o try/catch evita erro na tela
  // e o botão simplesmente volta ao lugar de fábrica.
  // -------------------------------------------------------------------
  const ESTILO_VLIBRAS = [
    // A distância do chão vem de --vlibras-baixo, definida em estilo.css. Variáveis CSS atravessam a parede do
    // Shadow DOM (como um "interfone" entre a página e o quarto trancado), então a página decide: 24 px do chão,
    // ou ~92 px quando existem as abas do celular (cerca de 72 px + área segura do aparelho).
    '#vlibras-access { top: auto !important; bottom: var(--vlibras-baixo, 24px) !important; right: 14px !important; }',
  ].join('\n');

  function posicionarVLibras() {
    const anfitriao = document.getElementById('vlibras-access-wrapper');
    if (!anfitriao || !anfitriao.shadowRoot || anfitriao.shadowRoot.querySelector('style[data-caa]')) return Boolean(anfitriao);
    try {
      const estilo = document.createElement('style');
      estilo.dataset.caa = 'posicao';
      estilo.textContent = ESTILO_VLIBRAS;
      anfitriao.shadowRoot.append(estilo);
    } catch (erro) { /* quarto fechado: mantém a posição original */ }
    return true;
  }

  // O widget chega depois da página (é baixado do governo): ficamos de
  // olho no <body> até ele aparecer e, então, paramos de observar.
  document.addEventListener('DOMContentLoaded', () => {
    if (posicionarVLibras()) return;
    const vigia = new MutationObserver(() => { if (posicionarVLibras()) vigia.disconnect(); });
    vigia.observe(document.body, { childList: true });
    setTimeout(() => vigia.disconnect(), 30000); // desiste depois de 30 s sem widget
  });

  // Transição entre arquivos HTML: a navegação continua segura e simples,
  // mas o recarregamento visual é encoberto por um fade com leve desfoque.
  function iniciarTransicoes() {
    document.addEventListener('click', (evento) => {
      const link = evento.target.closest && evento.target.closest('a[href]');
      if (!link || evento.defaultPrevented || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
      if (link.target || link.hasAttribute('download')) return;
      const destino = new URL(link.href, window.location.href);
      if (destino.origin !== window.location.origin || destino.protocol !== window.location.protocol) return;
      if (destino.pathname === window.location.pathname && destino.search === window.location.search && destino.hash) return;
      if (document.documentElement.classList.contains('movimento-reduzido')) return;
      evento.preventDefault();
      document.body.classList.add('pagina-saindo');
      setTimeout(() => { window.location.href = destino.href; }, 170);
    });
    window.addEventListener('pageshow', () => document.body.classList.remove('pagina-saindo'));
  }

  aplicar();
  document.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(() => document.body.classList.add('pagina-pronta'));
    iniciarTransicoes();
  });

  CAA.acessibilidade = { CHAVES, aplicar, salvar };
})();

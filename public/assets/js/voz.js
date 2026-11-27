// =====================================================================
// voz.js · O "LOCUTOR" DO CAA (texto -> fala)
// ---------------------------------------------------------------------
// Usamos a Web Speech API, que já vem dentro do navegador: é gratuita,
// funciona sem servidor e não envia a frase da criança para empresas.
//
// O segredo da voz "profissional" é ESCOLHER BEM a voz. Cada aparelho
// tem várias; algumas são robóticas e outras são neurais (naturais).
// Este arquivo dá uma NOTA para cada voz em português e escolhe a
// melhor automaticamente:
//   * Edge / Windows ....... "Microsoft Francisca/Thalita Online (Natural)"  -> neurais, as melhores
//   * Chrome ................ "Google português do Brasil"                    -> muito boa
//   * iPhone / iPad / Mac ... "Luciana (Aprimorada)", vozes "Premium"          -> muito boas
//   * Android ............... voz do Google no aparelho                        -> boa
//
// Parábola: é um "teste de elenco". Todas as vozes fazem teste, a que
// tirar a maior nota ganha o papel de narradora do CAA.
// =====================================================================
'use strict';

(function () {
  const sintetizador = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let vozes = [];
  let geracao = 0;
  let finalizarAnterior = null;

  // Velocidades oferecidas nos ajustes (1 = velocidade normal do aparelho).
  const VELOCIDADES = { devagar: 0.75, normal: 0.92, rapido: 1.1 };

  // ------------------------------------------------------------------
  // NOTA DE CADA VOZ (quanto maior, melhor)
  // ------------------------------------------------------------------
  function nota(voz) {
    const idioma = String(voz.lang || '').toLowerCase().replace('_', '-');
    const nome = String(voz.name || '').toLowerCase();
    let pontos = 0;

    if (idioma === 'pt-br') pontos += 100;       // português do Brasil
    else if (idioma.startsWith('pt')) pontos += 40; // português de Portugal (serve, mas soa diferente)
    else return -1;                              // outros idiomas ficam de fora

    if (/natural|neural|online/.test(nome)) pontos += 60;         // vozes neurais (Edge/Windows)
    if (/premium|enhanced|aprimorad|melhorad/.test(nome)) pontos += 45; // vozes melhoradas (Apple)
    if (/google/.test(nome)) pontos += 35;                          // Chrome / Android
    if (/francisca|thalita|luciana|fernanda|vit[oó]ria|camila|let[ií]cia|maria/.test(nome)) pontos += 10; // vozes femininas claras
    if (/compact|eloquence|espeak/.test(nome)) pontos -= 30;        // vozes mais robóticas
    return pontos;
  }

  function carregarVozes() {
    if (!sintetizador) return [];
    vozes = sintetizador.getVoices()
      .filter((voz) => nota(voz) >= 0)
      .sort((a, b) => nota(b) - nota(a));
    return vozes;
  }

  // Voz escolhida: a que a pessoa marcou nos ajustes, ou a de maior nota.
  function vozAtual() {
    const preferida = CAA.prefs.ler('voz-nome', '');
    return vozes.find((voz) => voz.voiceURI === preferida) || vozes[0] || null;
  }

  // ------------------------------------------------------------------
  // LIMPAR O TEXTO ANTES DE FALAR
  // Os cartões têm textos como "Bom/bem" ou "Outro (a)". Lidos ao pé da
  // letra, a voz diria "bom barra bem". Aqui deixamos natural.
  // ------------------------------------------------------------------
  const TROCAS = {
    'TO': 'terapeuta ocupacional',
    'Máq. lavar': 'máquina de lavar',
    'Ed. física': 'educação física',
    'Ç': 'cê cedilha',
    '20___': 'dois mil e',
  };
  function textoParaFala(texto) {
    let t = String(texto || '').trim();
    if (TROCAS[t]) return TROCAS[t];
    t = t.replace(/\bc\/\s*/gi, 'com ');    // "Água c/ gás" -> "Água com gás"
    t = t.replace(/\s*\([^)]*\)/g, '');     // "Outro (a)" -> "Outro"
    t = t.split(/\s*\/\s*/)[0];             // "Bom/bem" -> "Bom"
    t = t.replace(/´/g, "'");               // "Mc Donald´s" -> "Mc Donald's"
    return t;
  }

  // ------------------------------------------------------------------
  // FALAR
  //   falar('Eu quero água')
  //   falar(texto, { aoPassarPalavra: (indiceDoCaractere) => ... })
  // ------------------------------------------------------------------
  // ------------------------------------------------------------------
  // CELULAR: POR QUE A VOZ FICAVA MUDA E COMO ISTO RESOLVE
  //   * iPhone/iPad: o navegador só deixa o site falar se a fala começar
  //     NO MESMO INSTANTE do toque. Se o código espera (setTimeout), o
  //     iPhone recusa em silêncio. Por isso, quando não há nada tocando,
  //     a fala sai na hora, dentro do próprio toque.
  //   * Android: mandar "parar" (cancel) quando nada está tocando faz o
  //     Chrome do Android engolir a fala seguinte. Por isso só paramos
  //     quando existe mesmo uma fala em andamento.
  //   * Voz escolhida que o aparelho não consegue usar: se a fala não
  //     começar em 1,5 s, tentamos de novo com a voz padrão do aparelho.
  // Parábola: é como chamar alguém no interfone. Se ninguém atende, você
  // não desiste: aperta de novo, agora no apartamento do zelador.
  // ------------------------------------------------------------------
  const ERROS_DE_VOZ = ['synthesis-failed', 'synthesis-unavailable', 'voice-unavailable', 'language-unavailable', 'audio-busy', 'audio-hardware', 'network'];
  let avisouSemSom = false;

  // A primeira fala do celular precisa nascer de um toque: um "sussurro"
  // mudo no primeiro toque destrava a voz para o resto da visita.
  let destravado = false;
  let sussurrando = false; // true enquanto o sussurro mudo está na fila (não deve ser "interrompido")
  function destravar() {
    if (destravado || !sintetizador) return;
    destravado = true;
    try {
      const sussurro = new SpeechSynthesisUtterance(' ');
      sussurro.volume = 0;
      sussurro.lang = 'pt-BR';
      sussurro.onend = sussurro.onerror = () => { sussurrando = false; };
      sussurrando = true;
      sintetizador.speak(sussurro);
      setTimeout(() => { sussurrando = false; }, 1500);
    } catch (erro) { sussurrando = false; /* sem voz: o aviso aparece quando alguém tentar falar */ }
  }

  function avisarSemSom() {
    if (avisouSemSom) return;
    avisouSemSom = true;
    CAA.toast('Sem som? Aumente o volume de mídia do aparelho (no iPhone, tire do modo silencioso). A frase continua na tela.', 'erro');
  }

  function montarFala(texto, voz, opcoes, finalizar, aoComecar) {
    const fala = new SpeechSynthesisUtterance(texto);
    if (voz) fala.voice = voz;
    fala.lang = voz ? voz.lang : 'pt-BR';
    fala.rate = VELOCIDADES[CAA.prefs.ler('voz-velocidade', 'normal')] || VELOCIDADES.normal;
    fala.pitch = 1.05; // um tiquinho mais aguda: soa mais acolhedora
    fala.volume = 1;   // volume máximo da voz (o limite final é o volume do aparelho)
    if (opcoes.aoPassarPalavra) {
      // "boundary" avisa quando a voz chega em cada palavra (nem toda voz avisa).
      fala.onboundary = (evento) => { if (evento.name === 'word' || evento.name === undefined) opcoes.aoPassarPalavra(evento.charIndex); };
    }
    fala.onstart = aoComecar;
    fala.onend = () => finalizar(true);
    return fala;
  }

  function falar(texto, opcoes) {
    opcoes = opcoes || {};
    if (!sintetizador) {
      CAA.toast('Este navegador não tem voz. A mensagem continua na tela.', 'erro');
      return Promise.resolve(false);
    }
    if (!vozes.length) carregarVozes();
    destravado = true; // esta fala já nasce de um toque: não precisa do sussurro

    return new Promise((resolver) => {
      const minhaGeracao = ++geracao;
      if (finalizarAnterior) finalizarAnterior(false);
      let terminou = false;
      let comecou = false;
      let vigia = null;
      const finalizar = (resultado) => {
        if (terminou) return;
        terminou = true;
        clearTimeout(vigia);
        if (finalizarAnterior === finalizar) finalizarAnterior = null;
        resolver(resultado);
      };
      finalizarAnterior = finalizar;
      const aoComecar = () => { comecou = true; };

      // Plano B: tenta de novo com a voz padrão do aparelho (sem escolher voz).
      let jaTentouDeNovo = false;
      const tentarDeNovo = () => {
        if (jaTentouDeNovo || terminou || minhaGeracao !== geracao) { if (!terminou) { avisarSemSom(); finalizar(false); } return; }
        jaTentouDeNovo = true;
        if (sintetizador.speaking || sintetizador.pending) sintetizador.cancel();
        const reserva = montarFala(texto, null, opcoes, finalizar, aoComecar);
        reserva.onerror = (evento) => { if (!['canceled', 'interrupted'].includes(evento.error)) avisarSemSom(); finalizar(false); };
        setTimeout(() => {
          if (terminou || minhaGeracao !== geracao) return;
          try { sintetizador.speak(reserva); } catch (erro) { avisarSemSom(); finalizar(false); return; }
          vigia = setTimeout(() => { if (!comecou && !sintetizador.speaking && !terminou) { avisarSemSom(); finalizar(false); } }, 2500);
        }, 120);
      };

      const fala = montarFala(texto, vozAtual(), opcoes, finalizar, aoComecar);
      fala.onerror = (evento) => {
        if (['canceled', 'interrupted'].includes(evento.error)) { finalizar(false); return; }
        if (ERROS_DE_VOZ.includes(evento.error) || evento.error === 'not-allowed') tentarDeNovo();
        else { avisarSemSom(); finalizar(false); }
      };

      const soltar = () => {
        if (terminou || minhaGeracao !== geracao) { finalizar(false); return; }
        if (sintetizador.paused) sintetizador.resume();
        try { sintetizador.speak(fala); }
        catch (erro) { tentarDeNovo(); return; }
        // Vigia: se em 1,5 s a voz não começou e o aparelho não está falando, usa o plano B.
        vigia = setTimeout(() => { if (!comecou && !sintetizador.speaking && !terminou) tentarDeNovo(); }, 1500);
      };

      if ((sintetizador.speaking || sintetizador.pending) && !sussurrando) {
        // Já tem alguém falando: interrompe (toques rápidos não acumulam falas) e
        // espera um instante, porque o Chrome às vezes engole a fala nova logo após o cancel().
        sintetizador.cancel();
        setTimeout(soltar, 80);
      } else {
        soltar(); // nada tocando (ou só o sussurro mudo): fala NA HORA, dentro do toque (exigência do iPhone)
      }
    });
  }

  function parar() {
    geracao++;
    if (finalizarAnterior) finalizarAnterior(false);
    if (sintetizador) sintetizador.cancel();
  }

  // As vozes chegam "atrasadas" em alguns navegadores (Chrome).
  // Quando chegam, o evento voiceschanged avisa e recarregamos a lista.
  // Alguns navegadores não têm addEventListener no speechSynthesis (iPhone antigo): usa onvoiceschanged.
  if (sintetizador) {
    carregarVozes();
    const aoMudarVozes = () => {
      carregarVozes();
      document.dispatchEvent(new CustomEvent('caa:vozes'));
    };
    if (typeof sintetizador.addEventListener === 'function') sintetizador.addEventListener('voiceschanged', aoMudarVozes);
    else sintetizador.onvoiceschanged = aoMudarVozes;
    // Primeiro toque/tecla da visita destrava a voz (iPhone). "capture" = ouve antes de qualquer botão.
    ['touchend', 'click', 'keydown'].forEach((nome) => document.addEventListener(nome, destravar, { capture: true, passive: true }));
    // Chrome do Android às vezes "congela" a voz quando a aba volta do fundo: um cancel() limpa.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !sintetizador.speaking) { try { sintetizador.cancel(); } catch (erro) { /* nada */ } }
    });
  }

  // O que os outros arquivos podem usar: CAA.voz.falar(...), etc.
  CAA.voz = {
    disponivel: Boolean(sintetizador),
    falar,
    parar,
    textoParaFala,
    vozAtual,
    lista: () => (vozes.length ? vozes : carregarVozes()),
    VELOCIDADES,
  };
})();

// =====================================================================
// prancha.js · A PRANCHA DE COMUNICAÇÃO (tela Casa)
// ---------------------------------------------------------------------
// É aqui que a pessoa monta a mensagem:
//   1. toca nas figuras  -> elas entram na faixa da frase (e são faladas);
//   2. toca em FALAR     -> a voz lê a frase inteira, destacando cada figura;
//   3. toca em SALVAR    -> a frase vai para o banco (FRASE + CRIA + CONTEM)
//                           e aparece nas Métricas protegidas do perfil.
//
// Parábola: a faixa da frase é um "trenzinho". Cada figura tocada é um
// vagão que engata no fim. APAGAR tira o último vagão, LIMPAR desengata
// todos, e SALVAR manda o trem para a estação (o banco de dados).
// =====================================================================
'use strict';

(function () {
  const LIMITE_FIGURAS = 40;   // mesmo limite verificado no banco
  const POR_LOTE = 36;         // quantas figuras aparecem antes do "Mostrar mais"
  const ATALHOS = ['Não', 'Me ajuda', 'Pausa', 'Ir no banheiro'];
  const CATEGORIAS_ESSENCIAIS = ['Núcleo de comunicação', 'Necessidades e desconfortos', 'Sentimentos e sensações', 'Comidas'];
  const CHAVE_RASCUNHO = 'caa-mensagem-atual';
  const PREFIXO_PENDENTE = 'caa-frase-pendente:';

  let catalogo;                // tudo que veio do banco (catalogo.js)
  let mensagem = [];           // ids das figuras, na ordem em que foram tocadas
  let salvando = false;        // evita salvar duas vezes com toque duplo
  let filtro = null;           // categoria escolhida (id), 'minhas' ou 'todas'
  let minhas = [];             // "Minhas figuras": as mais usadas pela pessoa (catalogo.js)
  let limiteVisivel = POR_LOTE;
  let identidade = '';
  let sincronizando = null;
  let avisouArmazenamento = false;

  // Atalhos para os elementos da página (document.getElementById = "ache pelo id").
  const $ = (id) => document.getElementById(id);

  CAA.iniciarPaginaInterna('casa', async () => {
    identidade = CAA.sessaoAtual.user.id;
    catalogo = await CAA.catalogo.carregar();
    try { minhas = await CAA.catalogo.minhasFiguras(catalogo); } catch (erro) { minhas = []; }

    // Se veio da tela Tabelas (index.html?categoria=12), abre aquela categoria.
    const parametro = new URLSearchParams(window.location.search).get('categoria');
    const pedida = Number(parametro);
    if (parametro === 'minhas' && minhas.length) filtro = 'minhas';
    else filtro = catalogo.categorias.has(pedida) ? pedida : (catalogo.maisUsados ? catalogo.maisUsados.id : 'todas');

    // Recupera a mensagem que estava sendo montada (se a pessoa trocou de tela).
    try {
      const salvo = localStorage.getItem(CHAVE_RASCUNHO + ':' + identidade) || sessionStorage.getItem(CHAVE_RASCUNHO);
      mensagem = (JSON.parse(salvo) || []).filter((referencia) => Boolean(resolverReferencia(referencia)));
    } catch (erro) { mensagem = []; }

    montarAtalhos();
    ligarBotoes();
    iniciarArrastarESoltar();
    desenharFrase();
    atualizarPendencias();
    window.addEventListener('online', () => sincronizarPendentes());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) sincronizarPendentes();
    });
    window.addEventListener('storage', atualizarPendencias);
    setInterval(() => { if (chavesPendentes().length) sincronizarPendentes(); }, 60000);
    sincronizarPendentes();

    // "Porta" para o crianca.js usar as mesmas funções desta prancha.
    CAA.prancha = { escolher, catalogo: () => catalogo, minhas: () => minhas };

    if (document.body.classList.contains('crianca')) {
      CAA.crianca.iniciar();   // tela simples: pastas + páginas (crianca.js)
    } else {
      montarChips();
      montarLegenda();
      desenharGrade();
    }
  });

  // ------------------------------------------------------------------
  // TOCAR NUMA FIGURA
  // ------------------------------------------------------------------
  function escolher(palavra) {
    if (salvando) return;
    if (mensagem.length >= LIMITE_FIGURAS) {
      CAA.toast('A frase já tem ' + LIMITE_FIGURAS + ' figuras. Salve ou apague algumas.', 'erro');
      return;
    }
    const referencia = palavra.tipo === 'arasaac'
      ? { tipo: 'arasaac', id: Number(palavra.id), texto: String(palavra.texto || '').slice(0, 80) }
      : palavra.id;
    if (referencia.tipo === 'arasaac' && (!Number.isSafeInteger(referencia.id) || referencia.id <= 0 || !referencia.texto.trim())) return;
    mensagem.push(referencia);
    mudouMensagem();
    const faixa = $('frase-faixa');
    faixa.scrollLeft = faixa.scrollWidth; // rola até o último vagão
    if (CAA.prefs.ler('falar-ao-tocar', true)) CAA.voz.falar(CAA.voz.textoParaFala(palavra.texto));
  }

  // Toda vez que a frase muda, guarda um RASCUNHO no aparelho (um "post-it"). Se a aba fechar ou a internet cair, a frase continua lá.
  // Se o navegador recusar o armazenamento durável, usa o da aba e avisa uma única vez.
  function mudouMensagem() {
    try {
      localStorage.setItem(CHAVE_RASCUNHO + ':' + identidade, JSON.stringify(mensagem));
      sessionStorage.removeItem(CHAVE_RASCUNHO); // migração do rascunho antigo
    } catch (erro) {
      // A aba ainda protege o rascunho quando o navegador bloqueia o armazenamento durável.
      try { sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(mensagem)); } catch (_) { /* sem armazenamento */ }
      if (!avisouArmazenamento) {
        CAA.toast('O navegador não permitiu salvar o rascunho neste aparelho.', 'erro');
        avisouArmazenamento = true;
      }
    }
    desenharFrase();
  }

  // ------------------------------------------------------------------
  // DESENHAR A FAIXA DA FRASE
  // ------------------------------------------------------------------
  function desenharFrase() {
    const faixa = $('frase-faixa');
    faixa.replaceChildren();

    if (!mensagem.length) {
      const vazia = CAA.el('p', 'frase-vazia');
      vazia.append(CAA.icone('hand-index-thumb'), document.createTextNode('Toque nas figuras para montar sua frase'));
      faixa.append(vazia);
    }

    mensagem.forEach((referencia, posicao) => {
      const palavra = resolverReferencia(referencia);
      if (!palavra) return;
      const item = CAA.el('div', 'frase-item cl-' + palavra.classe);
      const imagem = document.createElement('img');
      CAA.catalogo.aplicarImagem(imagem, palavra);
      imagem.alt = '';
      const tirar = CAA.el('button', 'tirar', '×');
      tirar.type = 'button';
      tirar.setAttribute('aria-label', 'Tirar ' + palavra.texto + ' da frase');
      tirar.addEventListener('click', () => {
        if (salvando) return;
        mensagem.splice(posicao, 1); // splice = recorta 1 item daquela posição
        mudouMensagem();
      });
      item.append(imagem, CAA.el('strong', '', palavra.rotulo), tirar);
      faixa.append(item);
    });

    $('frase-texto').textContent = textoDaFrase();
    const vazia = mensagem.length === 0;
    $('falar').disabled = vazia;
    $('apagar').disabled = vazia || salvando;
    $('limpar').disabled = vazia || salvando;
    $('salvar').disabled = vazia || salvando;
    $('salvar').setAttribute('aria-busy', String(salvando));
  }

  // Junta os nomes das figuras num texto único, usado para falar e para mostrar a frase escrita.
  function textoDaFrase() {
    return mensagem.map((referencia) => resolverReferencia(referencia).texto).join(' ');
  }

  // Referências numéricas antigas continuam funcionando. Os novos símbolos
  // ARASAAC guardam só o ID e o rótulo; a URL vem sempre do domínio oficial.
  function resolverReferencia(referencia) {
    if (Number.isInteger(referencia)) return catalogo.palavras.get(referencia) || null;
    if (!referencia || referencia.tipo !== 'arasaac') return null;
    const id = Number(referencia.id);
    const texto = String(referencia.texto || '').trim().slice(0, 80);
    if (!Number.isSafeInteger(id) || id <= 0 || !texto) return null;
    return {
      id: 'arasaac:' + id,
      idArasaac: id,
      tipo: 'arasaac',
      texto,
      rotulo: texto,
      classe: 'diverso',
      busca: CAA.normalizar(texto),
      imagem: CAA.arasaac.imagem(id),
    };
  }

  // Traduz uma figura da frase para o formato do banco: do catálogo (só o número) ou da busca ARASAAC (número + texto).
  function itemParaSalvar(referencia) {
    if (Number.isInteger(referencia)) return { fonte: 'catalogo', id: referencia };
    const item = resolverReferencia(referencia);
    return item ? { fonte: 'arasaac', id: item.idArasaac, texto: item.texto } : null;
  }

  // ------------------------------------------------------------------
  // BOTÕES DA FRASE: Falar, Apagar, Limpar, Salvar
  // ------------------------------------------------------------------
  function ligarBotoes() {
    $('falar').addEventListener('click', falarFrase);

    $('apagar').addEventListener('click', () => {
      mensagem.pop(); // pop = tira o último
      mudouMensagem();
    });

    $('limpar').addEventListener('click', () => {
      CAA.voz.parar();
      mensagem = [];
      mudouMensagem();
    });

    $('salvar').addEventListener('click', () => salvarFrase());

    // Busca: a cada letra digitada, a grade é redesenhada.
    $('busca').addEventListener('input', () => { limiteVisivel = POR_LOTE; desenharGrade(); });
    $('mostrar-mais').addEventListener('click', () => { limiteVisivel += POR_LOTE; desenharGrade(); });
  }

  // Fala a frase inteira e "levanta" cada figura quando ela é dita.
  function falarFrase() {
    if (!mensagem.length) return;
    const itens = [...document.querySelectorAll('#frase-faixa .frase-item')];
    const pedacos = mensagem.map((referencia) => CAA.voz.textoParaFala(resolverReferencia(referencia).texto));

    // Descobre em qual letra começa cada figura dentro do texto falado.
    const inicios = [];
    let posicao = 0;
    pedacos.forEach((pedaco) => { inicios.push(posicao); posicao += pedaco.length + 1; });

    const destacar = (indice) => itens.forEach((item, i) => item.classList.toggle('falando', i === indice));
    destacar(0);
    CAA.voz.falar(pedacos.join(' '), {
      aoPassarPalavra: (letra) => {
        let indice = 0;
        inicios.forEach((inicio, i) => { if (letra >= inicio) indice = i; });
        destacar(indice);
      },
    }).then(() => destacar(-1));

    // No Modo Criança não existe botão "Salvar": falar a frase já guarda
    // no histórico (para o responsável acompanhar nas Métricas).
    if (document.body.classList.contains('crianca')) salvarFrase({ silencioso: true });
  }

  // ------------------------------------------------------------------
  // SALVAR NO BANCO
  // Chama a função salvar_frase do Supabase, que grava FRASE, CRIA e
  // CONTEM de uma vez só (ou nada, se der erro).
  // ------------------------------------------------------------------
  let ultimaSalva = '';          // evita salvar a mesma frase duas vezes seguidas
  // Lista os "envelopes" guardados NESTE aparelho que ainda não chegaram ao banco (cada um tem o número da conta no nome).
  function chavesPendentes() {
    const prefixo = PREFIXO_PENDENTE + identidade + ':';
    try { return Object.keys(localStorage).filter((chave) => chave.startsWith(prefixo)).sort(); }
    catch (erro) { return []; }
  }

  // Escreve o aviso "1 frase aguardando sincronização" conforme a quantidade de envelopes pendentes.
  function atualizarPendencias() {
    const aviso = $('sincronizacao');
    if (!aviso) return;
    const quantidade = chavesPendentes().length;
    aviso.textContent = quantidade ? quantidade + (quantidade === 1 ? ' frase aguardando sincronização.' : ' frases aguardando sincronização.') : '';
  }

  // Cada pedido tem uma chave própria no aparelho e no banco. Se a rede cair
  // depois da gravação, a nova tentativa recebe o mesmo id, sem duplicar.
  async function sincronizarPendentes() {
    if (sincronizando) return sincronizando;
    if (!navigator.onLine) { atualizarPendencias(); return; }
    sincronizando = (async () => {
      for (const chave of chavesPendentes()) {
        let pedido;
        try { pedido = JSON.parse(localStorage.getItem(chave)); } catch (erro) { continue; }
        if (!pedido || !pedido.id || (!Array.isArray(pedido.palavras) && !Array.isArray(pedido.itens))) continue;
        const controle = new AbortController();
        const prazo = setTimeout(() => controle.abort(), 15000);
        try {
          const gravacao = Array.isArray(pedido.itens)
            ? CAA.db.rpc('salvar_frase_arasaac', {
              p_tipo_frase: pedido.tipo, p_itens: pedido.itens, p_chave: pedido.id,
            })
            : CAA.db.rpc('salvar_frase_confiavel', {
              p_tipo_frase: pedido.tipo, p_palavras: pedido.palavras, p_chave: pedido.id,
            });
          const { error } = await gravacao.abortSignal(controle.signal);
          if (error) throw error;
          localStorage.removeItem(chave);
        } catch (erro) {
          console.error('Frase pendente; nova tentativa quando houver conexão:', erro);
          break; // mantém a frase para tentar de novo
        } finally {
          clearTimeout(prazo);
        }
      }
      atualizarPendencias();
    })();
    try { await sincronizando; } finally { sincronizando = null; }
  }

  // SALVAR = CARTA REGISTRADA, em 3 passos:
  //   1) escreve a frase num envelope com número único (UUID) e guarda no aparelho;
  //   2) tenta entregar ao banco;
  //   3) entregou? rasga o envelope. Não conseguiu? guarda para tentar depois, como o carteiro que volta no dia seguinte.
  // O número único garante que a mesma carta nunca é entregue duas vezes, mesmo se a internet cair no meio do caminho.
  async function salvarFrase(opcoes) {
    const silencioso = Boolean(opcoes && opcoes.silencioso);
    if (salvando || !mensagem.length) return;
    if (silencioso && JSON.stringify(mensagem) === ultimaSalva) return;
    const copia = [...mensagem];
    const externos = copia.some((referencia) => !Number.isInteger(referencia));
    const pedido = externos
      ? { id: crypto.randomUUID(), tipo: classificarFrase(), itens: copia.map(itemParaSalvar), criadoEm: new Date().toISOString() }
      : { id: crypto.randomUUID(), tipo: classificarFrase(), palavras: copia, criadoEm: new Date().toISOString() };
    if (externos && pedido.itens.some((item) => !item)) {
      CAA.toast('Não consegui validar um dos pictogramas. Remova e adicione a figura novamente.', 'erro');
      return;
    }
    // Primeiro grava no aparelho. Se isso falhar, a frase continua na tela.
    try {
      localStorage.setItem(PREFIXO_PENDENTE + identidade + ':' + pedido.id, JSON.stringify(pedido));
    } catch (erro) {
      CAA.toast('Sem espaço para salvar neste aparelho. Libere espaço e tente de novo.', 'erro');
      return;
    }
    ultimaSalva = JSON.stringify(copia);
    atualizarPendencias();
    salvando = true;
    if (!silencioso) { mensagem = []; mudouMensagem(); }
    else desenharFrase();
    try {
      await sincronizarPendentes();
      if (chavesPendentes().some((chave) => chave.endsWith(pedido.id))) {
        if (!silencioso) CAA.toast('Frase guardada neste aparelho. Será enviada quando a conexão voltar.', 'info', 6000);
        return;
      }
      if (!silencioso) comemorar();
      // Atualiza "Minhas figuras" com a frase que acabou de ser salva.
      try {
        const tinha = minhas.length > 0;
        minhas = await CAA.catalogo.minhasFiguras(catalogo);
        if (!tinha && minhas.length) montarChips();
        if (filtro === 'minhas') desenharGrade();
      } catch (erro) { /* não atrapalha o salvamento */ }
    } catch (erro) {
      console.error(erro);
      CAA.toast('Frase guardada neste aparelho e aguardando sincronização.', 'info');
    } finally {
      salvando = false;
      desenharFrase();
    }
  }

  // Descobre a INTENÇÃO da frase para a coluna tipo_frase:
  //   tem figura vermelha (dor, não, ajuda) ...... necessidade
  //   tem figura roxa (pergunta) ou "?" .......... pergunta
  //   tem "quero", "posso", "preciso" ............ pedido
  //   qualquer outra ............................. expressao
  function classificarFrase() {
    const palavras = mensagem.map((referencia) => resolverReferencia(referencia));
    if (palavras.some((p) => p.classe === 'importante')) return 'necessidade';
    if (palavras.some((p) => p.classe === 'pergunta' || p.texto.includes('?'))) return 'pergunta';
    if (palavras.some((p) => /^(quero|posso|preciso|me da|pode)/.test(p.busca))) return 'pedido';
    return 'expressao';
  }

  // Estrelinha + confetes, como uma pequena conquista do Duolingo.
  // Comemoração curta; quem pede "menos movimento" no aparelho não vê animação (CSS).
  function comemorar() {
    const festa = CAA.el('div', 'festa');
    festa.setAttribute('role', 'status');
    const cartao = CAA.el('div', 'festa-cartao');
    const estrela = CAA.icone('star-fill');
    estrela.classList.add('estrela');
    cartao.append(estrela, CAA.el('strong', '', 'Muito bem!'), CAA.el('span', '', 'A frase foi guardada nas Métricas.'));
    festa.append(cartao);

    {
      const cores = ['#37c26a', '#ffc43d', '#ff7bac', '#3fa9f5', '#a66bf0', '#ff9a3d'];
      for (let i = 0; i < 26; i++) {
        const confete = CAA.el('i', 'confete');
        const angulo = (Math.PI * 2 * i) / 26;
        const distancia = 140 + Math.random() * 120;
        // style.setProperty = define as "variáveis" que a animação do CSS usa.
        confete.style.setProperty('--x', Math.cos(angulo) * distancia + 'px');
        confete.style.setProperty('--y', Math.sin(angulo) * distancia + 'px');
        confete.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
        confete.style.background = cores[i % cores.length];
        festa.append(confete);
      }
    }
    document.body.append(festa);
    setTimeout(() => festa.classList.add('saindo'), 1500);
    setTimeout(() => festa.remove(), 1800);
  }

  // ------------------------------------------------------------------
  // ATALHOS "Preciso dizer" (sempre visíveis, em qualquer categoria)
  // ------------------------------------------------------------------
  function montarAtalhos() {
    const caixa = $('atalhos-lista');
    ATALHOS.forEach((texto) => {
      const palavra = CAA.catalogo.acharPorTexto(catalogo, texto);
      if (!palavra) return;
      const botao = CAA.el('button', 'atalho');
      botao.type = 'button';
      const imagem = document.createElement('img');
      CAA.catalogo.aplicarImagem(imagem, palavra);
      imagem.alt = '';
      botao.append(imagem, CAA.el('span', '', palavra.rotulo));
      botao.addEventListener('click', () => escolher(palavra));
      caixa.append(botao);
    });
  }

  // ------------------------------------------------------------------
  // PÍLULAS DE CATEGORIA (Mais usados, Comidas, Sentimentos, ..., Todas)
  // ------------------------------------------------------------------
  function montarChips() {
    const caixa = $('chips');
    caixa.replaceChildren();
    const opcoes = [];
    if (catalogo.maisUsados) opcoes.push({ id: catalogo.maisUsados.id, nome: '⭐ Mais usados' });
    CATEGORIAS_ESSENCIAIS.forEach((nome) => {
      const categoria = catalogo.assuntos.find((item) => item.nome === nome);
      if (!categoria) return;
      opcoes.push({
        id: categoria.id,
        nome: nome === 'Núcleo de comunicação' ? 'Fundamentos da comunicação' : nome,
      });
    });

    // Ao voltar de Tabelas, a categoria escolhida ocupa o último lugar.
    const pedida = catalogo.categorias.get(filtro);
    if (pedida && !opcoes.some((opcao) => opcao.id === pedida.id)) {
      opcoes.splice(Math.max(1, opcoes.length - 1), 1, { id: pedida.id, nome: pedida.nome });
    }

    opcoes.forEach((opcao) => {
      const chip = CAA.el('button', 'chip', opcao.nome);
      chip.type = 'button';
      chip.dataset.filtro = String(opcao.id);
      chip.setAttribute('aria-pressed', String(opcao.id === filtro));
      chip.addEventListener('click', () => {
        filtro = opcao.id;
        limiteVisivel = POR_LOTE;
        $('busca').value = '';
        caixa.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
        desenharGrade();
      });
      caixa.append(chip);
    });

    // Rola as pílulas até a escolhida ficar visível.
    const ativa = caixa.querySelector('[aria-pressed="true"]');
    if (ativa) ativa.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  // Arrastar funciona como alternativa ao toque em computadores e tablets
  // compatíveis com HTML Drag and Drop. A faixa continua totalmente
  // operável por toque e teclado.
  function iniciarArrastarESoltar() {
    const faixa = $('frase-faixa');
    faixa.addEventListener('dragover', (evento) => {
      if (!evento.dataTransfer.types.includes('text/caa-palavra')) return;
      evento.preventDefault();
      faixa.classList.add('recebendo');
      evento.dataTransfer.dropEffect = 'copy';
    });
    faixa.addEventListener('dragleave', () => faixa.classList.remove('recebendo'));
    faixa.addEventListener('drop', (evento) => {
      evento.preventDefault();
      faixa.classList.remove('recebendo');
      const palavra = catalogo.palavras.get(Number(evento.dataTransfer.getData('text/caa-palavra')));
      if (palavra) escolher(palavra);
    });
  }

  // ------------------------------------------------------------------
  // GRADE DE FIGURAS
  // ------------------------------------------------------------------
  function idsVisiveis() {
    const termo = CAA.normalizar($('busca').value.trim());
    // Com busca digitada, procura no catálogo INTEIRO.
    if (termo) return catalogo.todas.filter((id) => catalogo.palavras.get(id).busca.includes(termo));
    if (filtro === 'todas') return catalogo.todas;
    if (filtro === 'minhas') return minhas;
    const categoria = catalogo.categorias.get(filtro);
    return categoria ? categoria.palavras : [];
  }

  // Desenha os cartões da página atual (respeitando o botão "Mostrar mais") ou uma mensagem amigável quando nada combina com a busca.
  function desenharGrade() {
    const grade = $('grade');
    const ids = idsVisiveis();
    grade.replaceChildren();

    ids.slice(0, limiteVisivel).forEach((id) => {
      grade.append(CAA.catalogo.criarCartao(catalogo.palavras.get(id), escolher));
    });

    if (!ids.length) {
      const vazio = CAA.el('p', 'estado-vazio');
      vazio.append(CAA.icone('search'), document.createTextNode('Nenhuma figura encontrada. Tente outra palavra.'));
      grade.append(vazio);
    }

    $('mostrar-mais').hidden = ids.length <= limiteVisivel;
    $('contador').textContent = ids.length ? ids.length + (ids.length === 1 ? ' figura' : ' figuras') : '';
  }

  // Legenda das cores (lida das próprias categorias do banco).
  function montarLegenda() {
    const lista = $('legenda-lista');
    catalogo.classes.forEach((classe) => {
      lista.append(CAA.el('span', 'cl-' + classe.classe, classe.nome));
    });
  }

})();

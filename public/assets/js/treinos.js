// treinos.js · jogo opcional de duas figuras, sem pontuação ou punição.
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  // Pastas com situações que a criança encontra no cotidiano. A seleção
  // dentro delas continua aleatória e percorre centenas de figuras.
  const TEMAS_TREINO = new Set([
    'Núcleo de comunicação', 'Necessidades e desconfortos', 'Sentimentos e sensações',
    'Pessoas e família', 'Ações', 'Higiene', 'Ações em casa', 'Estudo e ações',
    'Tempo livre', 'Comidas', 'Bebidas', 'Frutas', 'Jogos e esportes',
    'Entretenimento', 'Animais domésticos', 'Roupas', 'Corpo', 'Transportes',
    'Espaços escolares',
  ]);
  let catalogo; let grupos = []; let baralho = []; let recentes = [];
  let ultimaCategoria = ''; let correta; let acertou = false;

  CAA.iniciarPaginaInterna('tabelas', async () => {
    catalogo = await CAA.catalogo.carregar();
    // Cada grupo é uma pasta temática. O baralho percorre todas antes de repetir.
    grupos = [...catalogo.categorias.values()]
      .filter((categoria) => categoria.tipo === 'assunto' && TEMAS_TREINO.has(categoria.nome))
      .map((categoria) => ({
        nome: categoria.nome,
        palavras: categoria.palavras.map((id) => catalogo.palavras.get(id))
          .filter((palavra) => palavra && palavra.imagem && palavra.rotulo && palavra.rotulo.length >= 2),
      }))
      .filter((grupo) => grupo.palavras.some((palavra) => grupo.palavras.some((outra) =>
        outra.id !== palavra.id && outra.imagem !== palavra.imagem && outra.rotulo !== palavra.rotulo)));
    $('ouvir-pergunta').addEventListener('click', falarPergunta);
    montarMissao();
  });

  function embaralhar(itens) {
    const copia = [...itens];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  function proximoGrupo() {
    if (!baralho.length) {
      baralho = embaralhar(grupos);
      if (baralho.length > 1 && baralho[baralho.length - 1].nome === ultimaCategoria) {
        [baralho[0], baralho[baralho.length - 1]] = [baralho[baralho.length - 1], baralho[0]];
      }
    }
    const grupo = baralho.pop();
    ultimaCategoria = grupo.nome;
    return grupo;
  }

  function montarMissao() {
    acertou = false;
    $('treino-feedback').textContent = '';
    const lista = $('opcoes-treino'); lista.replaceChildren();
    if (!grupos.length) {
      $('treino-pergunta').textContent = 'Adicione mais figuras para começar o treino.';
      $('treino-categoria').textContent = '';
      correta = null;
      return;
    }
    // As últimas 12 respostas saem da seleção quando possível.
    let grupo; let disponiveis; let tentativas = 0;
    do {
      grupo = proximoGrupo();
      disponiveis = grupo.palavras.filter((palavra) => !recentes.includes(palavra.id) &&
        grupo.palavras.some((outra) => outra.id !== palavra.id && outra.imagem !== palavra.imagem && outra.rotulo !== palavra.rotulo));
      tentativas += 1;
    } while (!disponiveis.length && tentativas < grupos.length);
    if (!disponiveis.length) disponiveis = grupo.palavras;
    correta = embaralhar(disponiveis)[0];
    const outras = grupo.palavras.filter((palavra) => palavra.id !== correta.id &&
      palavra.imagem !== correta.imagem && palavra.rotulo !== correta.rotulo);
    const errada = embaralhar(outras)[0];
    if (!errada) { baralho = []; montarMissao(); return; }
    recentes.push(correta.id);
    if (recentes.length > 12) recentes.shift();
    $('treino-categoria').textContent = 'Pack: ' + grupo.nome;
    $('treino-pergunta').textContent = correta.rotulo;
    embaralhar([correta, errada]).forEach((palavra) => {
      const botao = CAA.el('button', 'opcao-treino cl-' + palavra.classe);
      botao.type = 'button'; botao.setAttribute('aria-label', 'Figura ' + palavra.rotulo);
      const imagem = document.createElement('img');
      imagem.src = palavra.imagem; imagem.alt = ''; imagem.width = 256; imagem.height = 256;
      botao.append(imagem, CAA.el('strong', '', palavra.rotulo));
      botao.addEventListener('click', () => responder(palavra, botao)); lista.append(botao);
    });
  }
  function falarPergunta() { if (correta) CAA.voz.falar(correta.rotulo); }
  function responder(palavra, botao) {
    if (acertou) return;
    botao.classList.add('revelada');
    if (palavra.id !== correta.id) { botao.classList.remove('errou'); void botao.offsetWidth; botao.classList.add('errou'); $('treino-feedback').textContent = 'Esta figura é ' + palavra.rotulo + '. Tente outra vez.'; CAA.voz.falar('Tente outra vez.'); return; }
    acertou = true; botao.classList.add('acertou'); $('treino-feedback').textContent = 'Muito bem! Você encontrou ' + correta.rotulo + '.'; CAA.voz.falar('Muito bem!'); comemorar(); setTimeout(montarMissao, 1550);
  }
  function comemorar() {
    const festa = CAA.el('div', 'festa'); festa.setAttribute('role', 'status');
    const cartao = CAA.el('div', 'festa-cartao'); cartao.append(CAA.el('i', 'bi bi-star-fill estrela'), CAA.el('strong', '', 'Você acertou!'), CAA.el('span', '', 'Muito bem!'));
    festa.append(cartao); const cores = ['#ffcb45', '#5ad66f', '#39a9f0', '#b45cff', '#ff6b7d'];
    for (let indice = 0; indice < 24; indice += 1) { const parte = CAA.el('i', 'confete'); const angulo = (Math.PI * 2 * indice) / 24; const distancia = 90 + (indice % 6) * 24; parte.style.setProperty('--x', Math.cos(angulo) * distancia + 'px'); parte.style.setProperty('--y', Math.sin(angulo) * distancia + 'px'); parte.style.setProperty('--r', (indice * 71) + 'deg'); parte.style.background = cores[indice % cores.length]; festa.append(parte); }
    document.body.append(festa); setTimeout(() => festa.classList.add('saindo'), 1300); setTimeout(() => festa.remove(), 1600);
  }
})();

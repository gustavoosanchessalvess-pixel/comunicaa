// treinos.js · jogo opcional de duas escolhas para reconhecer figuras PECS.
// Não avalia a criança: erro apenas convida a tentar de novo e não tira pontos.
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const ALVOS = ['banheiro', 'agua', 'ajuda', 'comer', 'brincar'];
  let catalogo; let correta; let acertou = false;

  CAA.iniciarPaginaInterna('tabelas', async () => {
    catalogo = await CAA.catalogo.carregar();
    $('ouvir-pergunta').addEventListener('click', falarPergunta);
    montarMissao();
  });

  function montarMissao() {
    acertou = false; $('treino-feedback').textContent = '';
    const candidatos = ALVOS.map((texto) => achar(texto)).filter(Boolean);
    const universo = candidatos.length >= 2 ? candidatos : [...catalogo.palavras.values()];
    correta = universo[Math.floor(Math.random() * universo.length)];
    let errada = universo.find((item) => item.id !== correta.id && item.classe !== correta.classe) || universo.find((item) => item.id !== correta.id);
    if (!errada) { $('treino-pergunta').textContent = 'Adicione mais figuras para começar o treino.'; return; }
    const opcoes = Math.random() > .5 ? [correta, errada] : [errada, correta];
    $('treino-pergunta').textContent = correta.rotulo;
    const lista = $('opcoes-treino'); lista.replaceChildren();
    opcoes.forEach((palavra) => {
      const botao = CAA.el('button', 'opcao-treino cl-' + palavra.classe); botao.type = 'button';
      const imagem = document.createElement('img'); imagem.src = palavra.imagem; imagem.alt = ''; imagem.width = 256; imagem.height = 256;
      botao.append(imagem, CAA.el('strong', '', palavra.rotulo));
      botao.setAttribute('aria-label', palavra.rotulo); botao.addEventListener('click', () => responder(palavra, botao)); lista.append(botao);
    });
  }
  function achar(texto) { const alvo = CAA.normalizar(texto); return [...catalogo.palavras.values()].find((item) => item.busca.includes(alvo)); }
  function falarPergunta() { CAA.voz.falar(correta.rotulo); }
  function responder(palavra, botao) {
    if (acertou) return;
    if (palavra.id !== correta.id) { botao.classList.remove('errou'); void botao.offsetWidth; botao.classList.add('errou'); $('treino-feedback').textContent = 'Tente outra vez.'; CAA.voz.falar('Tente outra vez.'); return; }
    acertou = true; botao.classList.add('acertou'); $('treino-feedback').textContent = 'Muito bem!'; CAA.voz.falar('Muito bem!'); comemorar(); setTimeout(montarMissao, 1550);
  }
  function comemorar() {
    const festa = CAA.el('div', 'festa'); festa.setAttribute('role', 'status');
    const cartao = CAA.el('div', 'festa-cartao'); cartao.append(CAA.el('i', 'bi bi-star-fill estrela'), CAA.el('strong', '', 'Você acertou!'), CAA.el('span', '', 'Muito bem!'));
    festa.append(cartao); const cores = ['#ffcb45', '#5ad66f', '#39a9f0', '#b45cff', '#ff6b7d'];
    for (let indice = 0; indice < 24; indice += 1) { const parte = CAA.el('i', 'confete'); const angulo = (Math.PI * 2 * indice) / 24; const distancia = 90 + (indice % 6) * 24; parte.style.setProperty('--x', Math.cos(angulo) * distancia + 'px'); parte.style.setProperty('--y', Math.sin(angulo) * distancia + 'px'); parte.style.setProperty('--r', (indice * 71) + 'deg'); parte.style.background = cores[indice % cores.length]; festa.append(parte); }
    document.body.append(festa); setTimeout(() => festa.classList.add('saindo'), 1300); setTimeout(() => festa.remove(), 1600);
  }
})();

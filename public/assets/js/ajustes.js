// ajustes.js · Preferências de acessibilidade em uma página própria.
// Mantém os controles grandes, o estado salvo e o VLibras fora de modais.
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);

  // PORTEIRO da tela Ajustes: confere o login e, em seguida, liga cada grupo de controles (aparência, voz e leitura).
  CAA.iniciarPaginaInterna('ajustes', () => {
    ligarAparencia();
    ligarVoz();
    ligarLeitura();
  });

  // APARÊNCIA: marca na tela o que já está salvo e, a cada toque, guarda a nova escolha NO APARELHO (acessibilidade.js aplica na hora).
  // Aqui moram o tema (claro, escuro, contraste), os interruptores de texto maior e menos animação, e o modo de daltonismo.
  // aria-pressed é o que faz o leitor de tela dizer "ativado" ou "desativado".
  function ligarAparencia() {
    const atual = CAA.prefs.ler('aparencia', 'claro');
    document.querySelectorAll('#aparencia button').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.valor === atual));
      botao.addEventListener('click', () => {
        CAA.acessibilidade.salvar('aparencia', botao.dataset.valor);
        document.querySelectorAll('#aparencia button').forEach((item) => item.setAttribute('aria-pressed', String(item === botao)));
      });
    });
    ligarAlternador('texto-grande', 'texto-grande');
    ligarAlternador('reduzir-movimento', 'reduzir-movimento');
    const modoDaltonismo = CAA.prefs.ler('daltonismo', 'padrao');
    document.querySelectorAll('#daltonismo button').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.valor === modoDaltonismo));
      botao.addEventListener('click', () => {
        CAA.acessibilidade.salvar('daltonismo', botao.dataset.valor);
        document.querySelectorAll('#daltonismo button').forEach((item) => item.setAttribute('aria-pressed', String(item === botao)));
      });
    });
  }

  // VOZ: um "menu suspenso" feito à mão (o padrão do navegador é difícil de usar com toque grande e leitor de tela).
  // Funciona também só com o teclado: setas, Home, End e Esc. Também guarda a velocidade da fala e liga os interruptores da voz.
  function ligarVoz() {
    const seletor = $('voz-escolha');
    const texto = $('voz-escolha-texto');
    const opcoes = $('voz-opcoes');
    // Fechar o menu de vozes: esconde a lista e avisa o leitor de tela (aria-expanded = falso).
    const fechar = () => { opcoes.hidden = true; seletor.setAttribute('aria-expanded', 'false'); };
    // Monta a lista de vozes: a opção "Automática" (o app escolhe a melhor) e todas as vozes em português do aparelho.
    // A escolhida recebe um "✓" e, ao tocar numa voz, ela já fala uma frase de exemplo, como um teste de elenco.
    const preencher = () => {
      const atual = CAA.prefs.ler('voz-nome', '');
      const itens = [{ nome: 'Automática (melhor voz do aparelho)', valor: '' }].concat(CAA.voz.lista().map((voz) => ({ nome: voz.name.replace(/\s*-\s*Portuguese.*$/i, ''), valor: voz.voiceURI })));
      const selecionada = itens.find((item) => item.valor === atual) || itens[0];
      texto.textContent = selecionada.nome;
      opcoes.replaceChildren();
      itens.forEach((item) => {
        const botao = CAA.el('button', 'seletor-app-opcao');
        botao.type = 'button'; botao.setAttribute('role', 'option');
        botao.setAttribute('aria-selected', String(item.valor === selecionada.valor));
        botao.append(CAA.el('span', '', item.nome));
        if (item.valor === selecionada.valor) botao.append(CAA.icone('check-lg'));
        botao.addEventListener('click', () => { CAA.prefs.salvar('voz-nome', item.valor); fechar(); preencher(); CAA.voz.falar('Olá! Esta é a minha voz.'); });
        opcoes.append(botao);
      });
      if (!CAA.voz.disponivel) { seletor.disabled = true; $('voz-aviso').textContent = 'Este navegador não oferece voz. Tente Chrome, Edge ou Safari.'; }
    };
    preencher();
    document.addEventListener('caa:vozes', preencher);
    seletor.addEventListener('click', () => { const abrir = opcoes.hidden; opcoes.hidden = !abrir; seletor.setAttribute('aria-expanded', String(abrir)); });
    seletor.addEventListener('keydown', (evento) => {
      if (!['ArrowDown', 'ArrowUp'].includes(evento.key)) return;
      evento.preventDefault();
      opcoes.hidden = false;
      seletor.setAttribute('aria-expanded', 'true');
      const botoes = opcoes.querySelectorAll('button');
      const escolhido = opcoes.querySelector('[aria-selected="true"]');
      (escolhido || botoes[0])?.focus();
    });
    opcoes.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape') { fechar(); seletor.focus(); return; }
      const botoes = [...opcoes.querySelectorAll('button')];
      const atual = botoes.indexOf(document.activeElement);
      const proximo = evento.key === 'Home' ? 0 : evento.key === 'End' ? botoes.length - 1 :
        evento.key === 'ArrowDown' ? (atual + 1) % botoes.length :
          evento.key === 'ArrowUp' ? (atual - 1 + botoes.length) % botoes.length : -1;
      if (proximo >= 0) { evento.preventDefault(); botoes[proximo].focus(); }
    });
    document.addEventListener('click', (evento) => { if (!evento.target.closest('#seletor-voz')) fechar(); });

    const velocidade = CAA.prefs.ler('voz-velocidade', 'normal');
    document.querySelectorAll('#voz-velocidade button').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.valor === velocidade));
      botao.addEventListener('click', () => { CAA.prefs.salvar('voz-velocidade', botao.dataset.valor); document.querySelectorAll('#voz-velocidade button').forEach((item) => item.setAttribute('aria-pressed', String(item === botao))); CAA.voz.falar('Vamos conversar?'); });
    });
    ligarAlternador('voz-ao-tocar', 'falar-ao-tocar', true);
    ligarAlternador('narrador-foco', 'narrador-foco');
  }

  // INTERRUPTOR: transforma um botão em liga/desliga. O estado fica em aria-pressed (para o leitor de tela) e a escolha é salva no aparelho.
  function ligarAlternador(id, chave, padrao) {
    const botao = $(id); const ligado = CAA.prefs.ler(chave, Boolean(padrao));
    botao.setAttribute('aria-pressed', String(ligado));
    botao.addEventListener('click', () => { const novo = botao.getAttribute('aria-pressed') !== 'true'; botao.setAttribute('aria-pressed', String(novo)); CAA.acessibilidade.salvar(chave, novo); });
  }

  // Botões de teste da voz: "Ouvir exemplo" fala uma frase curta e "Parar voz" interrompe a fala na hora.
  function ligarLeitura() {
    $('testar-voz').addEventListener('click', () => CAA.voz.falar('Oi! Eu sou a voz do CAA. Vamos conversar?'));
    $('parar-voz').addEventListener('click', () => CAA.voz.parar());
  }
})();

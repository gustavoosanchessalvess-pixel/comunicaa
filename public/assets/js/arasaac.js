// =====================================================================
// arasaac.js · BUSCA OPCIONAL DE PICTOGRAMAS NA ARASAAC
// ---------------------------------------------------------------------
// A biblioteca fica nos servidores oficiais. O app consulta os resultados
// quando a pessoa pesquisa, em vez de copiar dezenas de milhares de arquivos.
// Cada escolha entra na frase com o ID e o texto; o banco guarda a referência
// e a frase continua protegida pelo mesmo fluxo autenticado e idempotente.
// =====================================================================
'use strict';

(function () {
  const API = 'https://api.arasaac.org/v1';
  const IMAGENS = 'https://static.arasaac.org/pictograms';
  const RESOLUCAO = 500; // boa nitidez para cartões de até 256 px, sem baixar 2.500 px no celular
  const LIMITE = 24;
  const ATRASO = 350;
  const $ = (id) => document.getElementById(id);

  // PORTEIRO DOS NÚMEROS: só deixa passar inteiro positivo. Assim nenhum texto vindo da internet entra no endereço de uma imagem.
  function idValido(id) {
    const numero = Number(id);
    return Number.isSafeInteger(numero) && numero > 0 ? numero : 0;
  }

  // A URL é montada com o identificador numérico, nunca com texto da API.
  function imagem(id, resolucao = RESOLUCAO) {
    const numero = idValido(id);
    const tamanho = resolucao === 2500 ? 2500 : RESOLUCAO;
    return numero ? IMAGENS + '/' + numero + '/' + numero + '_' + tamanho + '.png' : '';
  }

  CAA.arasaac = { imagem };

  const campo = $('busca-arasaac');
  const estado = $('estado-arasaac');
  const resultados = $('resultados-arasaac');
  if (!campo || !estado || !resultados) return;

  let temporizador;
  let pedidoAtual;
  let sequencia = 0;

  campo.addEventListener('input', () => {
    sequencia += 1; // resultados antigos não podem substituir a busca mais nova
    clearTimeout(temporizador);
    if (pedidoAtual) pedidoAtual.abort();
    resultados.replaceChildren();

    const termo = campo.value.trim();
    if (termo.length < 2) {
      estado.textContent = termo ? 'Digite pelo menos duas letras.' : 'Digite uma palavra para buscar na ARASAAC.';
      return;
    }

    estado.textContent = 'Aguardando você terminar de digitar…';
    temporizador = setTimeout(() => buscar(termo), ATRASO);
  });

  // BUSCA com cancelamento (AbortController): se a pessoa continua digitando, a busca antiga é cancelada, como desligar a ligação antiga
  // quando chega uma nova. Só o resultado da busca MAIS RECENTE aparece, e há um limite de 10 s de espera.
  async function buscar(termo) {
    if (pedidoAtual) pedidoAtual.abort();
    const controle = new AbortController();
    pedidoAtual = controle;
    const numeroPedido = ++sequencia;
    const prazo = setTimeout(() => controle.abort(), 10000);
    estado.textContent = 'Buscando pictogramas…';

    try {
      const url = API + '/pictograms/pt/search/' + encodeURIComponent(termo);
      const resposta = await fetch(url, { signal: controle.signal, headers: { Accept: 'application/json' } });
      if (!resposta.ok) throw new Error('A API respondeu com status ' + resposta.status);
      const dados = await resposta.json();
      if (numeroPedido !== sequencia) return;
      if (!Array.isArray(dados)) throw new Error('Formato de resposta inesperado.');

      const validos = dados.filter((item) => item && idValido(item._id)).slice(0, LIMITE);
      validos.forEach((pictograma) => desenharResultado(pictograma, termo));
      estado.textContent = validos.length
        ? validos.length + (validos.length === 1 ? ' resultado mostrado.' : ' resultados mostrados.')
        : 'Nenhum pictograma encontrado. Tente outro termo.';
    } catch (erro) {
      if (erro.name === 'AbortError') {
        if (numeroPedido === sequencia && campo.value.trim().length >= 2) {
          estado.textContent = 'A busca demorou demais. Tente novamente quando a conexão estiver estável.';
        }
        return;
      }
      console.error('Busca ARASAAC indisponível:', erro);
      if (numeroPedido === sequencia) estado.textContent = 'Não foi possível acessar a biblioteca agora. O catálogo principal continua disponível.';
    } finally {
      clearTimeout(prazo);
    }
  }

  // Escolhe o texto do cartão: a primeira palavra-chave em português da figura (até 80 letras).
  function rotuloDo(pictograma, termo) {
    const palavras = Array.isArray(pictograma.keywords) ? pictograma.keywords : [];
    const primeira = palavras.find((item) => item && typeof item.keyword === 'string' && item.keyword.trim());
    const rotulo = primeira ? primeira.keyword.trim() : (pictograma.desc || termo).trim();
    return String(rotulo).slice(0, 80);
  }

  // Cria o cartão de um resultado da busca. Se a imagem falhar, o cartão continua utilizável só com o texto.
  function desenharResultado(pictograma, termo) {
    const id = idValido(pictograma._id);
    const texto = rotuloDo(pictograma, termo);
    const cartao = CAA.el('button', 'cartao cl-diverso');
    cartao.type = 'button';
    cartao.setAttribute('aria-label', 'Adicionar ' + texto + ' à frase');

    const figura = document.createElement('img');
    figura.src = imagem(id);
    figura.alt = '';
    figura.width = RESOLUCAO;
    figura.height = RESOLUCAO;
    figura.loading = 'lazy';
    figura.decoding = 'async';
    figura.referrerPolicy = 'no-referrer';
    figura.addEventListener('error', () => {
      figura.remove();
      cartao.classList.add('sem-imagem');
    }, { once: true });

    cartao.append(figura, CAA.el('strong', '', texto));
    cartao.addEventListener('click', () => {
      if (!CAA.prancha || typeof CAA.prancha.escolher !== 'function') {
        estado.textContent = 'A prancha ainda está carregando. Tente novamente em alguns segundos.';
        return;
      }
      CAA.prancha.escolher({ tipo: 'arasaac', id, texto });
      estado.textContent = texto + ' foi adicionada à frase.';
    });
    resultados.append(cartao);
  }
})();

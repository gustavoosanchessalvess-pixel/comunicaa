// =====================================================================
// catalogo.js · BUSCA AS FIGURAS PECS NO BANCO E MONTA OS CARTÕES
// ---------------------------------------------------------------------
// Lê três tabelas do DER:
//   CATEGORIA ....... os assuntos (Comidas, Sentimentos...) e as cores
//   PALAVRAS_PECS ... as figuras (texto + imagem)
//   TEM ............. qual figura está em qual categoria (e em que ordem)
//
// Parábola: é como montar um ÁLBUM DE FIGURINHAS. PALAVRAS_PECS são
// as figurinhas, CATEGORIA são as páginas do álbum, e TEM diz em qual
// página cada figurinha deve ser colada (e em qual posição).
// =====================================================================
'use strict';

(function () {
  // Categorias especiais que representam a CHAVE DE CORES de Fitzgerald.
  // Os nomes são exatamente os mesmos gravados no banco (migração 3).
  // "classe" vira a classe CSS da borda colorida (ex.: cl-verbo = verde).
  const CLASSES = {
    'Classe: Expressões sociais e preposições': { classe: 'social',      rotulo: 'Expressões sociais', cor: 'rosa' },
    'Classe: Pessoas e pronomes':               { classe: 'pessoa',      rotulo: 'Pessoas e pronomes', cor: 'amarelo' },
    'Classe: Ações e verbos':                   { classe: 'verbo',       rotulo: 'Ações e verbos', cor: 'verde' },
    'Classe: Objetos e substantivos':           { classe: 'substantivo', rotulo: 'Objetos e substantivos', cor: 'laranja' },
    'Classe: Qualidades e adjetivos':           { classe: 'adjetivo',    rotulo: 'Qualidades e adjetivos', cor: 'azul' },
    'Classe: Perguntas':                        { classe: 'pergunta',    rotulo: 'Perguntas', cor: 'roxo' },
    'Classe: Advérbios':                        { classe: 'adverbio',    rotulo: 'Advérbios', cor: 'marrom' },
    'Classe: Recusa, ajuda e desconforto':      { classe: 'importante',  rotulo: 'Recusa, ajuda e desconforto', cor: 'vermelho' },
    'Classe: Outros símbolos':                  { classe: 'diverso',     rotulo: 'Outros símbolos', cor: 'branco' },
  };
  const NOME_MAIS_USADOS = 'Mais usados no dia a dia';
  const CHAVE_CACHE = 'caa-catalogo-v4'; // troque o número quando o catálogo do banco mudar
  const TAMANHO_LOTE = 1000; // o Supabase entrega no máximo 1000 linhas por pedido

  // A prancha mostra UMA palavra por figura para reduzir a carga visual.
  // O texto original é preservado para a voz, busca e histórico: assim
  // "Me ajuda" aparece como "Ajuda", mas continua sendo falado de modo
  // natural. Para expressões longas escolhemos a palavra mais informativa.
  const ROTULOS_DIRETOS = {
    'o que': 'Quê', 'por que': 'Porquê', 'ir no banheiro': 'Banheiro',
    'me ajuda': 'Ajuda', 'ver tv': 'TV', 'televisao': 'TV',
    'nao quero estudar': 'Estudar', 'nao entendo': 'Entendo',
    'minha vez': 'Vez', 'por favor': 'Favor', 'com licenca': 'Licença',
    'bom dia': 'Dia', 'boa tarde': 'Tarde', 'boa noite': 'Noite',
  };
  const PALAVRAS_FRACAS = new Set(['a', 'ao', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'eu', 'me', 'meu', 'minha', 'na', 'nas', 'no', 'nos', 'o', 'os', 'para', 'por', 'que', 'se', 'te', 'um', 'uma', 'este', 'esta']);

  function rotuloUmaPalavra(texto) {
    const chave = CAA.normalizar(texto).replace(/[^a-z0-9\s/]/g, '').trim();
    if (ROTULOS_DIRETOS[chave]) return ROTULOS_DIRETOS[chave];
    const primeiraOpcao = String(texto).split('/')[0].trim();
    const palavras = primeiraOpcao.match(/[\p{L}\p{N}]+/gu) || [];
    if (palavras.length <= 1) return palavras[0] || texto;
    const fortes = palavras.filter((palavra) => !PALAVRAS_FRACAS.has(CAA.normalizar(palavra)));
    const escolhida = (fortes.length ? fortes : palavras)
      .sort((a, b) => b.length - a.length)[0];
    return escolhida || palavras[0];
  }

  // Busca TODAS as linhas de uma tabela, de 1000 em 1000 (paginação).
  async function buscarTudo(tabela, colunas, ordem) {
    const linhas = [];
    for (let inicio = 0; ; inicio += TAMANHO_LOTE) {
      let consulta = CAA.db.from(tabela).select(colunas);
      ordem.forEach((coluna) => { consulta = consulta.order(coluna, { ascending: true }); });
      const { data, error } = await consulta.range(inicio, inicio + TAMANHO_LOTE - 1);
      if (error) throw error;
      linhas.push(...data);
      if (data.length < TAMANHO_LOTE) break;
    }
    return linhas;
  }

  // Organiza as linhas cruas do banco em algo fácil de usar na tela.
  function organizar(categoriasBanco, palavrasBanco, temBanco) {
    const palavras = new Map();   // id_palavra -> figura
    const categorias = new Map(); // id_categoria -> categoria

    palavrasBanco.forEach((p) => {
      palavras.set(p.id_palavra, {
        id: p.id_palavra,
        texto: p.txt_palavra,
        rotulo: rotuloUmaPalavra(p.txt_palavra),
        imagem: p.imagem_pecs,
        classe: 'diverso', // cor padrão; trocada abaixo se a figura tiver classe
        busca: CAA.normalizar(p.txt_palavra + ' ' + rotuloUmaPalavra(p.txt_palavra)),
      });
    });

    categoriasBanco.forEach((c) => {
      const infoClasse = CLASSES[c.nome_categoria];
      categorias.set(c.id_categoria, {
        id: c.id_categoria,
        nome: infoClasse ? infoClasse.rotulo : c.nome_categoria,
        descricao: c.desc_categoria || '',
        tipo: infoClasse ? 'classe' : (c.nome_categoria === NOME_MAIS_USADOS ? 'inicio' : 'assunto'),
        classe: infoClasse ? infoClasse.classe : null,
        itens: [], // [{ id, data }] -> vira lista de ids ordenada
      });
    });

    temBanco.forEach((t) => {
      const categoria = categorias.get(t.id_categoria);
      const palavra = palavras.get(t.id_palavra);
      if (!categoria || !palavra) return;
      categoria.itens.push({ id: t.id_palavra, data: t.data_criacao });
      if (categoria.tipo === 'classe') palavra.classe = categoria.classe;
    });

    // Ordem das figuras dentro de cada categoria = data_criacao da TEM.
    categorias.forEach((categoria) => {
      categoria.palavras = categoria.itens
        .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.id - b.id))
        .map((item) => item.id);
      delete categoria.itens;
    });

    return { palavras, categorias };
  }

  // Guarda o catálogo no aparelho para a prancha abrir mesmo sem internet
  // depois do primeiro acesso. O catálogo é comum a todas as contas.
  function salvarCache(bruto) {
    try { localStorage.setItem(CHAVE_CACHE, JSON.stringify(bruto)); }
    catch (erro) { try { sessionStorage.setItem(CHAVE_CACHE, JSON.stringify(bruto)); } catch (_) { /* sem espaço */ } }
  }
  function lerCache() {
    try {
      const texto = localStorage.getItem(CHAVE_CACHE) || sessionStorage.getItem(CHAVE_CACHE) || sessionStorage.getItem('caa-catalogo-v3');
      const bruto = texto ? JSON.parse(texto) : null;
      if (bruto && !localStorage.getItem(CHAVE_CACHE)) salvarCache(bruto);
      return bruto;
    }
    catch (erro) { return null; }
  }

  CAA.catalogo = {
    CLASSES,

    // Carrega o catálogo (do cache ou do banco) e devolve:
    // { palavras: Map, categorias: Map, maisUsados, assuntos, classes, todas }
    async carregar() {
      let bruto = lerCache();
      if (!bruto) {
        const [categoriasBanco, palavrasBanco, temBanco] = await Promise.all([
          buscarTudo('categoria', 'id_categoria, nome_categoria, desc_categoria', ['id_categoria']),
          buscarTudo('palavras_pecs', 'id_palavra, txt_palavra, imagem_pecs', ['id_palavra']),
          buscarTudo('tem', 'id_categoria, id_palavra, data_criacao', ['id_categoria', 'id_palavra']),
        ]);
        bruto = { categoriasBanco, palavrasBanco, temBanco };
        if (palavrasBanco.length) salvarCache(bruto);
      }
      const { palavras, categorias } = organizar(bruto.categoriasBanco, bruto.palavrasBanco, bruto.temBanco);
      const lista = [...categorias.values()];
      return {
        palavras,
        categorias,
        maisUsados: lista.find((c) => c.tipo === 'inicio') || null,
        assuntos: lista.filter((c) => c.tipo === 'assunto'),
        classes: lista.filter((c) => c.tipo === 'classe'),
        todas: [...palavras.keys()],
      };
    },

    // Procura uma figura pelo texto exato (ignora acentos/maiúsculas).
    acharPorTexto(catalogo, texto) {
      const alvo = CAA.normalizar(texto);
      for (const palavra of catalogo.palavras.values()) if (palavra.busca === alvo) return palavra;
      return null;
    },

    // Cria o botão de uma figura PECS (imagem + texto + borda colorida).
    criarCartao(palavra, aoTocar) {
      const botao = CAA.el('button', 'cartao cl-' + palavra.classe);
      botao.type = 'button';
      botao.dataset.id = palavra.id;
      const imagem = document.createElement('img');
      imagem.src = palavra.imagem;
      imagem.alt = ''; // o texto logo abaixo já descreve a figura
      imagem.width = 256;
      imagem.height = 256;
      imagem.loading = 'lazy';   // só baixa a imagem quando ela aparece na tela
      imagem.decoding = 'async';
      botao.append(imagem, CAA.el('strong', '', palavra.rotulo));
      botao.draggable = true;
      botao.setAttribute('aria-label', palavra.rotulo + '. Toque ou arraste para a frase.');
      botao.addEventListener('dragstart', (evento) => {
        evento.dataTransfer.setData('text/caa-palavra', String(palavra.id));
        evento.dataTransfer.effectAllowed = 'copy';
        botao.classList.add('arrastando');
      });
      botao.addEventListener('dragend', () => botao.classList.remove('arrastando'));
      botao.addEventListener('click', () => {
        // Reinicia a animação de "toque" mesmo em toques seguidos.
        botao.classList.remove('tocado');
        void botao.offsetWidth;
        botao.classList.add('tocado');
        aoTocar(palavra, botao);
      });
      return botao;
    },

    // -----------------------------------------------------------------
    // "MINHAS FIGURAS": a tabela pessoal de cada usuário.
    // Não existe coluna de "dono" na CATEGORIA (o DER não tem), então a
    // tabela pessoal é CALCULADA a partir das frases que a própria pessoa
    // salvou (CRIA + CONTEM), pela função minhas_frases (que só devolve
    // as frases dela, por causa do RLS). As mais usadas vêm primeiro.
    //
    // Parábola: é a "gaveta de brinquedos favoritos": ninguém precisa
    // arrumar; ela se enche sozinha com o que a criança mais usa.
    // -----------------------------------------------------------------
    async minhasFiguras(catalogo, limite = 36) {
      const { data, error } = await CAA.db.rpc('minhas_frases', { p_limite: 500 });
      if (error) throw error;
      const usos = new Map();
      (data || []).forEach((frase) => frase.palavras.forEach((p) => usos.set(p.id_palavra, (usos.get(p.id_palavra) || 0) + 1)));
      return [...usos.entries()]
        .filter(([id]) => catalogo.palavras.has(id))
        .sort((a, b) => b[1] - a[1])
        .slice(0, limite)
        .map(([id]) => id);
    },

    limparCache() {
      try { localStorage.removeItem(CHAVE_CACHE); sessionStorage.removeItem(CHAVE_CACHE); }
      catch (erro) { /* ignorado */ }
    },
  };
})();

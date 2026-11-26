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
  const CHAVE_CACHE = 'caa-catalogo-v5'; // troque o número quando o catálogo do banco mudar
  const TAMANHO_LOTE = 1000; // o Supabase entrega no máximo 1000 linhas por pedido

  // TEXTO IGUAL AO DA BIBLIOTECA: a figura 37 mostra uma pessoa indo ao banheiro e, na biblioteca PCS, o texto dela é
  // "Ir no banheiro". Uma migração antiga (nº 4) encurtou o texto do banco para "Banheiro", e isso mudava a frase que a
  // criança monta. Enquanto o banco não é corrigido (supabase/migrations/20261028000001_restaurar_ir_no_banheiro.sql),
  // este "corretor de placa" devolve o texto original SÓ para essa figura. Depois da migração ele não faz mais nada.
  const TEXTO_DA_BIBLIOTECA = { 37: { de: 'Banheiro', para: 'Ir no banheiro' } };
  function textoFiel(p) {
    const ajuste = TEXTO_DA_BIBLIOTECA[p.id_palavra];
    return ajuste && p.txt_palavra === ajuste.de ? ajuste.para : p.txt_palavra;
  }

  // O rótulo visível repete o texto aprovado no catálogo. Não resumimos
  // expressões como "Não quero estudar" para preservar o significado.
  function rotuloCompleto(texto) {
    return String(texto || '').trim();
  }

  // Mostra o pictograma ARASAAC em 2.500 px e conserva uma cópia local
  // de 500 px para a tela funcionar mesmo se a conexão cair.
  function imagemPara(texto, original) {
    // 1º as figuras extras (criadas no Flow, 1024 px); 2º a ARASAAC; 3º a figura original.
    const extra = window.CAA_FIGURAS_EXTRAS && window.CAA_FIGURAS_EXTRAS[CAA.normalizar(texto)];
    if (extra) return { imagem: extra, imagemAlta: extra, imagemOriginal: original };
    const id = window.CAA_ARASAAC_MAP && window.CAA_ARASAAC_MAP[CAA.normalizar(texto)];
    if (!id) return { imagem: original, imagemAlta: original, imagemOriginal: original };
    return {
      imagem: 'assets/arasaac/' + id + '_500.png',
      imagemAlta: 'https://static.arasaac.org/pictograms/' + id + '/' + id + '_2500.png',
      imagemOriginal: original,
    };
  }

  function aplicarImagem(elemento, palavra) {
    const reserva = palavra.imagem || '';
    const principal = palavra.imagemAlta || reserva;
    if (principal === reserva) {
      elemento.src = reserva;
      return;
    }

    let pediuAlta = false;
    elemento.onload = () => {
      if (pediuAlta) return;
      pediuAlta = true;
      elemento.src = principal;
    };
    elemento.onerror = () => {
      elemento.onload = null;
      elemento.onerror = null;
      // Se a CDN falhou, conserva a reserva que já foi carregada e cacheada.
      elemento.src = pediuAlta ? reserva : (palavra.imagemOriginal || reserva);
    };
    elemento.src = reserva;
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
        texto: textoFiel(p),
        rotulo: rotuloCompleto(textoFiel(p)),
        ...imagemPara(textoFiel(p), p.imagem_pecs),
        classe: 'diverso', // cor padrão; trocada abaixo se a figura tiver classe
        busca: CAA.normalizar(textoFiel(p)),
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

    imagemPara,
    aplicarImagem,

    // Cria o botão de uma figura PECS (imagem + texto + borda colorida).
    criarCartao(palavra, aoTocar) {
      const botao = CAA.el('button', 'cartao cl-' + palavra.classe);
      botao.type = 'button';
      botao.dataset.id = palavra.id;
      const imagem = document.createElement('img');
      imagem.alt = ''; // o texto logo abaixo já descreve a figura
      imagem.width = 256;
      imagem.height = 256;
      imagem.loading = 'lazy';   // só baixa a imagem quando ela aparece na tela
      imagem.decoding = 'async';
      aplicarImagem(imagem, palavra);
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

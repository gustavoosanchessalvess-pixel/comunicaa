// =====================================================================
// tabelas.js · TELA "TABELAS" (lista de categorias)
// ---------------------------------------------------------------------
// Mostra cada CATEGORIA do banco como um cartão ("tabela temática"),
// com uma capa de 3 figuras e quantas figuras ela tem.
// Tocar numa tabela abre a Casa já filtrada: index.html?categoria=ID
//
// São duas seções:
//   * Assuntos .......... Comidas, Sentimentos, Escola... (+ Mais usados)
//   * Cores das palavras . a chave de Fitzgerald (verbos = verde etc.)
//
// Parábola: é a ESTANTE de livros. Cada tabela é um livro; a capa
// mostra as primeiras figuras e a lombada diz quantas páginas tem.
// =====================================================================
'use strict';

(function () {
  // Cor do selo de cada seção/classe (variáveis do estilo.css).
  const COR_CLASSE = {
    social: 'var(--c-social)', pessoa: '#e0a100', verbo: 'var(--verde)', substantivo: 'var(--laranja)',
    adjetivo: 'var(--azul)', pergunta: 'var(--roxo)', adverbio: 'var(--c-adverbio)',
    importante: 'var(--vermelho)', diverso: '#8e8e93',
  };

  let catalogo;
  let minhas = []; // "Minhas figuras" (tabela pessoal calculada das frases salvas)

  CAA.iniciarPaginaInterna('tabelas', async () => {
    catalogo = await CAA.catalogo.carregar();
    try { minhas = await CAA.catalogo.minhasFiguras(catalogo); } catch (erro) { minhas = []; }
    document.getElementById('busca-tabela').addEventListener('input', desenhar);
    desenhar();
  });

  function desenhar() {
    const termo = CAA.normalizar(document.getElementById('busca-tabela').value.trim());
    const combina = (categoria) => !termo || CAA.normalizar(categoria.nome).includes(termo);

    // Tabela pessoal: aparece quando a pessoa já salvou alguma frase.
    const pessoal = minhas.length
      ? { id: 'minhas', nome: 'Minhas figuras', tipo: 'pessoal', palavras: minhas }
      : null;
    const assuntos = [catalogo.maisUsados, pessoal, ...catalogo.assuntos].filter(Boolean).filter(combina);
    const classes = catalogo.classes.filter(combina);

    preencher('lista-assuntos', assuntos, corDaCategoria);
    preencher('lista-cores', classes, (categoria) => COR_CLASSE[categoria.classe]);

    document.getElementById('secao-cores').hidden = classes.length === 0;
    document.getElementById('sem-resultado').hidden = assuntos.length + classes.length > 0;
  }

  // Uma tabela recebe a cor da chave de Fitzgerald apenas quando todas
  // as suas figuras pertencem à mesma classe. Tabelas mistas ficam cinza,
  // evitando atribuir um significado incorreto a uma cor decorativa.
  function corDaCategoria(categoria) {
    const classes = new Set(categoria.palavras
      .map((id) => catalogo.palavras.get(id))
      .filter(Boolean)
      .map((palavra) => palavra.classe));
    if (classes.size !== 1) return 'var(--c-diverso)';
    return COR_CLASSE[[...classes][0]] || 'var(--c-diverso)';
  }

  function preencher(idLista, categorias, escolherCor) {
    const lista = document.getElementById(idLista);
    lista.replaceChildren();
    categorias.forEach((categoria, indice) => {
      const link = CAA.el('a', 'tabela');
      link.href = 'index.html?categoria=' + encodeURIComponent(categoria.id);
      // Define a cor desta tabela (usada na borda ao passar o mouse e no selo).
      link.style.setProperty('--cor-tabela', escolherCor(categoria, indice));

      // Capa: as 3 primeiras figuras da categoria.
      const capa = CAA.el('div', 'tabela-capa');
      categoria.palavras.slice(0, 3).forEach((id) => {
        const palavra = catalogo.palavras.get(id);
        const imagem = document.createElement('img');
        CAA.catalogo.aplicarImagem(imagem, palavra);
        imagem.alt = '';
        imagem.loading = 'lazy';
        capa.append(imagem);
      });

      const total = categoria.palavras.length;
      const selo = CAA.el('span', 'selo', total + (total === 1 ? ' figura' : ' figuras'));
      const icone = categoria.tipo === 'inicio' ? '⭐ ' : categoria.tipo === 'pessoal' ? '💜 ' : '';
      link.append(capa, CAA.el('strong', '', icone + categoria.nome), selo);
      lista.append(link);
    });
  }
})();

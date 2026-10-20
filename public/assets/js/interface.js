// =====================================================================
// interface.js · A "MOLDURA" DAS TELAS INTERNAS
// ---------------------------------------------------------------------
// Monta, em um só lugar, o que se repete em Casa, Tabelas e Dicionário:
//   * o menu lateral (computador) e as abas de baixo (celular);
//   * o cartão com o nome da pessoa logada e o botão Sair;
//   * o cumprimento "Olá, Ana!";
//   * o MODO CRIANÇA (tela simples para a pessoa autista usar sozinha).
//
// Parábola: é o "molde de bolo". Cada página só coloca o recheio
// (o conteúdo do <main>); a forma é sempre a mesma.
// =====================================================================
'use strict';

(function () {
  // A conta é sempre da criança. Métricas e dados pessoais ficam dentro
  // de Perfil, protegidos por uma chave simples definida pelo responsável.
  const NOMES = {
    responsavel:  { casa: 'Casa', dicionario: 'Métricas', iconeDados: 'graph-up-arrow' },
    profissional: { casa: 'Casa', dicionario: 'Métricas', iconeDados: 'graph-up-arrow' },
    autista:      { casa: 'Casa', dicionario: 'Métricas', iconeDados: 'graph-up-arrow' },
  };
  function paginasDo(perfil) {
    const n = NOMES[perfil] || NOMES.responsavel;
    return [
      { id: 'casa',       href: 'index.html',      nome: n.casa,       icone: 'house-door-fill',   cor: 'i-casa' },
      { id: 'tabelas',    href: 'tabelas.html',    nome: 'Tabelas',    icone: 'grid-3x3-gap-fill', cor: 'i-tabelas' },
      { id: 'ajustes',    href: 'ajustes.html',    nome: 'Ajustes',    icone: 'sliders2',           cor: 'i-ajustes' },
    ];
  }
  CAA.nomesDoPerfil = (perfil) => NOMES[perfil] || NOMES.responsavel;

  CAA.montarEstrutura = function (paginaAtual, usuario) {
    // ---------- MENU LATERAL ----------
    const lateral = CAA.el('aside', 'lateral');
    lateral.setAttribute('aria-label', 'Menu');

    const marca = CAA.el('a', 'marca');
    marca.href = 'index.html';
    marca.setAttribute('aria-label', 'CAA: voltar para a Casa');
    // Só o logo, bem grande (sem textos ao lado), como pediu o grupo.
    const logo = document.createElement('img');
    logo.src = 'assets/logo-caa.png';
    logo.alt = 'CAA';
    logo.width = 168;
    logo.height = 168;
    marca.append(logo);

    const menu = CAA.el('nav', 'menu');
    menu.setAttribute('aria-label', 'Menu principal');
    const PAGINAS = paginasDo(usuario.perfil);
    document.body.dataset.perfil = usuario.perfil; // o CSS pode mudar detalhes por perfil
    PAGINAS.forEach((pagina) => {
      const link = CAA.el('a');
      link.href = pagina.href;
      const icone = CAA.el('span', 'icone ' + pagina.cor);
      icone.append(CAA.icone(pagina.icone));
      link.append(icone, CAA.el('span', '', pagina.nome));
      if (pagina.id === paginaAtual) link.setAttribute('aria-current', 'page');
      menu.append(link);
    });

    // Cartão da conta: tocar abre o Perfil. Sair fica dentro dessa tela,
    // reduzindo ações acidentais no uso infantil.
    const conta = CAA.el('a', 'conta');
    conta.href = 'perfil.html';
    conta.setAttribute('aria-label', 'Abrir perfil de ' + usuario.nome_completo);
    const inicial = iniciais(usuario.nome_completo);
    const avatar = CAA.el('span', 'avatar', inicial);
    avatar.setAttribute('aria-hidden', 'true');
    const textoConta = CAA.el('div', 'conta-texto');
    textoConta.append(
      CAA.el('strong', '', usuario.nome_completo),
      CAA.el('small', 'selo-perfil p-' + usuario.perfil, CAA.auth.PERFIS[usuario.perfil] || ''),
    );
    // Uma foto escolhida tem uma chave por conta. Isso impede que a foto de
    // uma criança apareça em outra conta no mesmo aparelho após trocar de aba.
    const meta = (CAA.sessaoAtual && CAA.sessaoAtual.user && CAA.sessaoAtual.user.user_metadata) || {};
    const identidadeFoto = CAA.fotoPerfil.identidade(usuario);
    const foto = CAA.fotoPerfil.ler(usuario) || meta.avatar_url || meta.picture || '';
    if (foto) {
      const imagem = document.createElement('img');
      imagem.src = foto;
      imagem.alt = '';
      // Se o provedor retirar a imagem, preserva um avatar legível em vez
      // de deixar o ícone de arquivo quebrado do navegador.
      imagem.addEventListener('error', () => { avatar.textContent = inicial; }, { once: true });
      avatar.replaceChildren(imagem);
    }
    conta.append(avatar, textoConta, CAA.icone('chevron-right'));

    // Sincroniza a foto se ela for alterada em outra aba aberta do CAA.
    const mostrarFotoNova = (novaFoto) => {
      if (!novaFoto) { avatar.textContent = inicial; return; }
      const imagem = document.createElement('img');
      imagem.src = novaFoto;
      imagem.alt = '';
      avatar.replaceChildren(imagem);
    };
    window.addEventListener('caa:foto-atualizada', (evento) => mostrarFotoNova(evento.detail && evento.detail.foto));
    window.addEventListener('storage', (evento) => {
      const chaves = ['caa-foto-perfil:' + identidadeFoto.id, 'caa-foto-perfil-email:' + identidadeFoto.email];
      if (!chaves.includes(evento.key)) return;
      mostrarFotoNova(CAA.fotoPerfil.ler(usuario));
    });

    lateral.append(marca, menu, conta);

    // ---------- ABAS DE BAIXO (celular) ----------
    const abas = CAA.el('nav', 'abas');
    abas.setAttribute('aria-label', 'Menu principal');
    // No celular não existe o cartão lateral da conta; por isso Perfil
    // continua acessível como a terceira ação da barra inferior.
    const paginasMobile = PAGINAS.concat({ id: 'perfil', href: 'perfil.html', nome: 'Perfil', icone: 'person-circle', cor: 'i-dicionario' });
    paginasMobile.forEach((pagina) => {
      const link = CAA.el('a');
      link.href = pagina.href;
      link.append(CAA.icone(pagina.icone), CAA.el('span', '', pagina.nome));
      if (pagina.id === paginaAtual) link.setAttribute('aria-current', 'page');
      abas.append(link);
    });

    // "prepend" = coloca no começo do <body>; "append" = no fim.
    document.body.prepend(lateral);
    document.body.append(abas);

    // ---------- CUMPRIMENTO ----------
    const saudacao = document.getElementById('saudacao');
    if (saudacao) saudacao.textContent = 'Olá, ' + CAA.primeiroNome(usuario.nome_completo) + '!';

  };

  // -------------------------------------------------------------------
  // Compatibilidade temporária com arquivos antigos: o modo separado foi
  // removido; a experiência principal já é a experiência infantil.
  CAA.modoCrianca = {
    ativo() { return false; },
    ligar() {},
    desligar() {},
    nivel() { return 2; },
  };

  // "Ana Clara Souza" -> "AS"
  function iniciais(nome) {
    const partes = String(nome || '?').trim().split(/\s+/);
    const primeira = partes[0] ? partes[0][0] : '?';
    const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
    return (primeira + ultima).toUpperCase();
  }

  // -------------------------------------------------------------------
  // Início padrão de uma página interna: confere o login, monta a
  // moldura e só então chama a função própria da página.
  // -------------------------------------------------------------------
  CAA.iniciarPaginaInterna = async function (paginaAtual, iniciarConteudo) {
    try {
      const usuario = await CAA.auth.exigirUsuario();
      CAA.montarEstrutura(paginaAtual, usuario);
      await iniciarConteudo(usuario);
    } catch (erro) {
      console.error(erro);
      CAA.toast(CAA.mensagemErro(erro), 'erro');
    } finally {
      CAA.esconderCarregando();
    }
  };
})();

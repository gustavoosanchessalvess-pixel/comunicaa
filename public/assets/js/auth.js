// =====================================================================
// auth.js · LOGIN, SESSÃO E CADASTRO DO USUÁRIO
// ---------------------------------------------------------------------
// "Auth" vem de "authentication" (autenticação) = provar quem você é.
//
// Parábola do CRACHÁ:
//   * Entrar (Google ou e-mail/senha) = pegar um crachá na portaria.
//   * O crachá (sessão/JWT) fica guardado no navegador.
//   * Cada pedido ao banco mostra o crachá; o banco vê o e-mail escrito
//     nele e só libera os dados daquela pessoa (regras RLS).
//   * Sair = devolver o crachá.
//
// A senha NUNCA passa pelo nosso código de banco: quem guarda e confere
// senhas é o Supabase Auth, com criptografia (bcrypt).
// =====================================================================
'use strict';

(function () {
  // Nomes bonitos para mostrar na tela.
  const PERFIS = {
    responsavel: 'Conta da criança',
    profissional: 'Conta da criança',
    autista: 'Conta da criança',
  };

  // Uma promessa que nunca termina: usada quando mandamos a pessoa para
  // outra página, para o resto do código "parar e esperar" o redirecionamento.
  const esperarParaSempre = () => new Promise(() => {});

  // Endereço completo de uma página deste site (funciona no computador
  // local e na Vercel). Ex.: paginaDoSite('index.html')
  function paginaDoSite(arquivo) {
    return new URL(arquivo, window.location.href).href.split('?')[0].split('#')[0];
  }

  CAA.auth = {
    PERFIS,
    paginaDoSite,

    // Existe alguém logado neste navegador? Devolve a sessão ou null.
    async sessao() {
      if (!CAA.db) return null;
      const { data, error } = await CAA.db.auth.getSession();
      if (error) throw error;
      return data.session;
    },

    // -----------------------------------------------------------------
    // PORTEIRO DAS PÁGINAS INTERNAS (Casa, Tabelas, Dicionário)
    // 1. Sem crachá? -> vai para o login.
    // 2. Com crachá mas sem cadastro na tabela USUARIO? -> completa o cadastro.
    // 3. Tudo certo? -> devolve a linha do usuário.
    // -----------------------------------------------------------------
    async exigirUsuario() {
      if (!CAA.configurado || !CAA.db) {
        mostrarErroConfiguracao();
        return esperarParaSempre();
      }

      const sessao = await CAA.auth.sessao();
      if (!sessao) {
        window.location.replace('login.html');
        return esperarParaSempre();
      }

      // O RLS garante que esta consulta devolve SÓ a linha da própria pessoa.
      const chaveCache = 'caa-usuario-cache:' + sessao.user.id;
      let usuario;
      try {
        const resposta = await CAA.db.from('usuario')
          .select('id_usuario, perfil, email, data_nasc, nome_completo')
          .maybeSingle();
        if (resposta.error) throw resposta.error;
        usuario = resposta.data;
        if (usuario) {
          try { localStorage.setItem(chaveCache, JSON.stringify(usuario)); } catch (_) { /* cache opcional */ }
        }
      } catch (erro) {
        // A conta autenticada pode continuar usando a prancha já carregada
        // quando a internet cai. O servidor continua aplicando RLS ao voltar.
        const falhaDeRede = /fetch|network|offline|timeout|load failed/i.test(String(erro.message || erro));
        if (navigator.onLine && !falhaDeRede) throw erro;
        try { usuario = JSON.parse(localStorage.getItem(chaveCache)); } catch (_) { usuario = null; }
        if (!usuario || usuario.email !== sessao.user.email.toLowerCase()) throw erro;
      }

      if (!usuario) {
        // Quem se cadastrou com e-mail e senha já informou nome e perfil;
        // esses dados ficam guardados no "user_metadata" até o 1º acesso.
        const meta = sessao.user.user_metadata || {};
        if (meta.nome_completo) {
          usuario = await CAA.auth.criarUsuario({
            nome_completo: meta.nome_completo,
            data_nasc: meta.data_nasc || null,
            perfil: 'autista',
          }, sessao);
        } else {
          // O Google sempre entrega algum nome; este fallback mantém o
          // cadastro simples se um provedor não enviar o campo completo.
          const nome = String(sessao.user.email || 'Criança').split('@')[0];
          usuario = await CAA.auth.criarUsuario({ nome_completo: nome, data_nasc: null, perfil: 'autista' }, sessao);
        }
      }

      // A interface atual atende uma conta infantil. Marcadores históricos
      // de contas antigas são preservados no banco, sem reescrever dados.

      CAA.usuario = usuario;
      CAA.sessaoAtual = sessao;
      try { localStorage.setItem(chaveCache, JSON.stringify(usuario)); } catch (_) { /* cache opcional */ }
      return usuario;
    },

    // Grava a linha na tabela USUARIO (entidade do DER).
    // O e-mail vem SEMPRE do crachá (sessão), nunca de um campo digitado,
    // para ninguém conseguir se passar por outra pessoa.
    async criarUsuario(dados, sessao) {
      const email = String(sessao.user.email || '').toLowerCase();
      const { data, error } = await CAA.db
        .from('usuario')
        .insert({
          email,
          nome_completo: dados.nome_completo.trim().slice(0, 120),
          data_nasc: dados.data_nasc || null,
          perfil: 'autista',
          // senha fica NULL de propósito: ela mora no Supabase Auth.
        })
        .select('id_usuario, perfil, email, data_nasc, nome_completo')
        .single();
      if (error) throw error;
      return data;
    },

    // Atualiza somente os campos que a pessoa editou no Perfil.
    async atualizarUsuario(dados) {
      const { data, error } = await CAA.db
        .from('usuario')
        .update({
          nome_completo: dados.nome_completo.trim().slice(0, 120),
          data_nasc: dados.data_nasc || null,
        })
        .eq('id_usuario', CAA.usuario.id_usuario)
        .select('id_usuario, perfil, email, data_nasc, nome_completo')
        .single();
      if (error) throw error;
      CAA.usuario = data;
      return data;
    },

    // Botão "Continuar com Google": abre a tela de escolha de conta do
    // Google. Depois o Google devolve a pessoa para index.html.
    async entrarComGoogle() {
      const { error } = await CAA.db.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: paginaDoSite('index.html'),
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
    },

    // -----------------------------------------------------------------
    // BOTÃO DO GOOGLE
    // -----------------------------------------------------------------
    // A versão anterior inseria um iframe fornecido pelo Google. Em algumas
    // larguras ele era recortado no lado direito e ainda podia piscar durante
    // o carregamento. Usamos um botão CAA estável e, ao tocar, o fluxo OAuth
    // oficial abre a página segura do Google. Não há conta, logo ou iframe
    // embutido na tela do CAA para cortar.
    prepararBotaoGoogle(caixa, botaoReserva) {
      if (caixa) {
        caixa.replaceChildren();
        caixa.hidden = true;
      }
      if (botaoReserva) botaoReserva.hidden = false;
    },

    // Sair: confirma que o Auth encerrou a sessão antes de mostrar o login.
    async sair() {
      try {
        const { error } = await CAA.db.auth.signOut();
        if (error) throw error;
      } catch (erro) {
        CAA.toast('Não foi possível sair agora. Confira a conexão e tente novamente.', 'erro');
        return;
      }
      try {
        if (CAA.sessaoAtual) sessionStorage.removeItem('caa-metricas-liberadas:' + CAA.sessaoAtual.user.id);
        sessionStorage.removeItem('caa-metricas-liberadas');
        sessionStorage.removeItem('caa-mensagem-atual');
      } catch (erro) { /* a sessão principal já foi encerrada */ }
      window.location.replace('login.html?saiu=1');
    },
  };


  // Aviso amigável quando o config.js ainda não foi preenchido.
  function mostrarErroConfiguracao() {
    CAA.esconderCarregando();
    document.body.replaceChildren();
    const caixa = CAA.el('main', 'pagina-entrada');
    const cartao = CAA.el('section', 'entrada-cartao');
    cartao.append(
      CAA.el('h1', '', 'Falta configurar o Supabase'),
      CAA.el('p', 'subtitulo', 'Crie o arquivo public/assets/js/config.js a partir de config.example.js (ou rode "node scripts/gerar-config.mjs"). O passo a passo está no README.'),
    );
    caixa.append(cartao);
    document.body.append(caixa);
  }
})();

// =====================================================================
// base.js · A "CAIXA DE FERRAMENTAS" DO SITE
// ---------------------------------------------------------------------
// Todas as telas carregam este arquivo primeiro. Ele:
//   1. conecta o site ao Supabase (nosso banco de dados na nuvem);
//   2. oferece pequenas ferramentas usadas em todo lugar
//      (criar elementos, mostrar avisos, formatar datas...).
//
// Parábola: o Supabase é um BANCO de verdade (tipo agência bancária).
// O "cliente" criado aqui é o nosso CARTÃO do banco: com ele o site
// consegue pedir coisas (ler figuras, salvar frases). Mas quem decide
// o que pode ou não é o próprio banco (as regras RLS do SQL).
// =====================================================================
'use strict';

// "window.CAA" é uma mochila única onde guardamos tudo do projeto.
// Assim os nomes não se misturam com os de outras bibliotecas.
window.CAA = window.CAA || {};

(function () {
  // -------------------------------------------------------------------
  // 1. CONEXÃO COM O SUPABASE
  // O endereço e a chave PÚBLICA vêm de config.js (gerado a partir das
  // variáveis de ambiente, nunca escrito direto no código do GitHub).
  // A chave pública pode aparecer no navegador: ela só abre o "portão";
  // quem protege os dados é o RLS.
  // -------------------------------------------------------------------
  const config = window.CAA_CONFIG || {};
  const configurado = Boolean(config.supabaseUrl && config.supabaseKey) &&
    !String(config.supabaseUrl).includes('SEU-PROJETO');

  CAA.configurado = configurado;

  if (configurado && window.supabase) {
    CAA.db = window.supabase.createClient(config.supabaseUrl, config.supabaseKey, {
      auth: {
        // PKCE = um "código secreto de ida e volta" que deixa o login
        // com Google mais seguro contra intercepção.
        flowType: 'pkce',
        persistSession: true,       // continua logado ao fechar a aba
        autoRefreshToken: true,     // renova o crachá sozinho
        detectSessionInUrl: true,   // lê o código que o Google devolve na URL
      },
    });
  }

  // -------------------------------------------------------------------
  // 2. CRIAR ELEMENTOS COM SEGURANÇA
  // Usamos textContent (e não innerHTML) para textos. Assim, se alguém
  // digitar "<script>" no nome, aparece como texto e NÃO vira código.
  // -------------------------------------------------------------------
  CAA.el = function (tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined && texto !== null) elemento.textContent = texto;
    return elemento;
  };

  // Ícone da biblioteca Bootstrap Icons, ex.: CAA.icone('house') -> <i class="bi bi-house">
  CAA.icone = function (nome) {
    const i = document.createElement('i');
    i.className = 'bi bi-' + nome;
    i.setAttribute('aria-hidden', 'true');
    return i;
  };

  // -------------------------------------------------------------------
  // 3. PREFERÊNCIAS DO APARELHO (localStorage)
  // Coisas de "gosto pessoal" deste aparelho (Modo Criança, nível de apoio, voz escolhida)
  // ficam no próprio navegador. Dados importantes (frases) vão ao banco.
  // try/catch = "tenta; se der erro, não quebra a tela".
  // -------------------------------------------------------------------
  CAA.prefs = {
    ler(chave, padrao) {
      try {
        const valor = localStorage.getItem('caa-' + chave);
        return valor === null ? padrao : JSON.parse(valor);
      } catch (erro) {
        return padrao;
      }
    },
    salvar(chave, valor) {
      try { localStorage.setItem('caa-' + chave, JSON.stringify(valor)); } catch (erro) { /* navegador bloqueou: seguimos sem salvar */ }
    },
  };

  // -------------------------------------------------------------------
  // 3.1 FOTO DO PERFIL
  // A imagem manual precisa acompanhar a conta, não apenas a aba atual.
  // Guardamos pela identificação do Auth e por e-mail (uma segunda chave
  // estável) para sobreviver a uma troca/renovação de sessão do navegador.
  // -------------------------------------------------------------------
  CAA.fotoPerfil = {
    identidade(usuario) {
      const sessao = CAA.sessaoAtual && CAA.sessaoAtual.user;
      const id = (sessao && sessao.id) || (usuario && (usuario.id || usuario.id_usuario)) || '';
      const email = String((sessao && sessao.email) || (usuario && usuario.email) || '').trim().toLowerCase();
      return { id, email };
    },
    ler(usuario) {
      const identidade = this.identidade(usuario);
      const porId = identidade.id ? CAA.prefs.ler('foto-perfil:' + identidade.id, '') : '';
      const porEmail = identidade.email ? CAA.prefs.ler('foto-perfil-email:' + identidade.email, '') : '';
      const antiga = CAA.prefs.ler('foto-perfil', '');
      const foto = porId || porEmail || antiga || '';
      // Uma foto antiga sem conta é transferida uma vez. A chave global sai
      // para impedir que outra conta no mesmo aparelho veja essa imagem.
      if (foto && (!porId || !porEmail)) this.salvar(usuario, foto, false);
      if (antiga) {
        try { localStorage.removeItem('caa-foto-perfil'); } catch (_) { /* armazenamento bloqueado */ }
      }
      return foto;
    },
    salvar(usuario, foto, avisar = true) {
      const identidade = this.identidade(usuario);
      if (identidade.id) CAA.prefs.salvar('foto-perfil:' + identidade.id, foto || '');
      if (identidade.email) CAA.prefs.salvar('foto-perfil-email:' + identidade.email, foto || '');
      if (avisar) window.dispatchEvent(new CustomEvent('caa:foto-atualizada', { detail: { foto: foto || '' } }));
    },
  };

  // -------------------------------------------------------------------
  // 4. AVISO FLUTUANTE ("toast"), igual notificação de celular.
  // -------------------------------------------------------------------
  let temporizador_toast;
  CAA.toast = function (mensagem, tipo, duracao) {
    let caixa = document.getElementById('toast');
    if (!caixa) {
      caixa = CAA.el('div', 'toast');
      caixa.id = 'toast';
      caixa.setAttribute('role', 'status');
      caixa.setAttribute('aria-live', 'polite');
      document.body.append(caixa);
    }
    caixa.textContent = mensagem;
    caixa.classList.toggle('erro', tipo === 'erro');
    caixa.classList.toggle('sucesso', tipo === 'ok' || tipo === 'sucesso');
    caixa.classList.toggle('info', tipo === 'info');
    // requestAnimationFrame = "espera o próximo quadro da tela" para a animação funcionar.
    requestAnimationFrame(() => caixa.classList.add('visivel'));
    clearTimeout(temporizador_toast);
    temporizador_toast = setTimeout(() => caixa.classList.remove('visivel'), duracao || 4200);
  };

  // -------------------------------------------------------------------
  // 5. TRADUZIR ERROS TÉCNICOS PARA PORTUGUÊS SIMPLES
  // -------------------------------------------------------------------
  CAA.mensagemErro = function (erro) {
    const texto = String((erro && (erro.message || erro.error_description)) || erro || '');
    if (/Failed to fetch|NetworkError|Load failed/i.test(texto)) return 'Sem conexão com a internet. Confira o Wi-Fi e tente de novo.';
    if (/Invalid login credentials/i.test(texto)) return 'E-mail ou senha incorretos.';
    if (/Email not confirmed/i.test(texto)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
    if (/User already registered/i.test(texto)) return 'Este e-mail já tem conta. Use "Entrar".';
    if (/Password should|password.*(characters|contain)|weak/i.test(texto)) return 'Senha fraca: use 8 ou mais caracteres, com letra maiúscula, minúscula e número.';
    if (/rate limit|too many/i.test(texto)) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
    if (/\b504\b|gateway timeout|timeout/i.test(texto)) return 'O serviço de e-mail demorou para responder. Espere um minuto e tente novamente.';
    if (/provider is not enabled|Unsupported provider/i.test(texto)) return 'O login com Google ainda não foi ativado no Supabase.';
    if (/JWT|session/i.test(texto)) return 'Sua sessão expirou. Entre novamente.';
    if (texto) return texto;
    return 'Algo deu errado. Tente novamente.';
  };

  // Solicita o link de senha com uma única nova tentativa para falhas 504.
  // Não tenta repetidamente para não encher a caixa de e-mail da pessoa.
  CAA.solicitarRedefinicaoSenha = async function (email, redirectTo) {
    const pedir = () => CAA.db.auth.resetPasswordForEmail(email, { redirectTo });
    let resposta = await pedir();
    const texto = String(resposta.error && (resposta.error.message || resposta.error.status) || '');
    if (resposta.error && /\b504\b|gateway timeout|timeout/i.test(texto)) {
      await new Promise((resolver) => setTimeout(resolver, 900));
      resposta = await pedir();
    }
    return resposta;
  };

  // -------------------------------------------------------------------
  // 6. DATAS EM PORTUGUÊS
  // -------------------------------------------------------------------
  CAA.formatarData = function (iso) {
    const data = new Date(iso);
    return data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) + ' · ' +
      data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  // "Chave do dia" no fuso do aparelho, ex.: 2026-09-30 (usada no progresso).
  CAA.chaveDia = function (data) {
    const d = new Date(data);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  // Regra de senha (a mesma configurada no Supabase): 8+ caracteres,
  // com letra minúscula, letra maiúscula e número. Devolve o problema ou ''.
  CAA.problemaNaSenha = function (senha) {
    if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
    if (!/[a-z]/.test(senha) || !/[A-Z]/.test(senha) || !/[0-9]/.test(senha)) return 'A senha precisa ter letra minúscula, letra MAIÚSCULA e número.';
    return '';
  };

  // Tira acentos e deixa minúsculo: "Água" -> "agua" (para a busca achar).
  CAA.normalizar = function (texto) {
    return String(texto).toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[̀-ͯ]/g, '');
  };

  // Primeiro nome, para cumprimentar: "Ana Clara Souza" -> "Ana"
  CAA.primeiroNome = function (nome) {
    return String(nome || '').trim().split(/\s+/)[0] || 'Amigo';
  };

  // -------------------------------------------------------------------
  // 7. TELA DE "CARREGANDO" (as três bolinhas pulando)
  // -------------------------------------------------------------------
  CAA.esconderCarregando = function () {
    const tela = document.getElementById('carregando');
    if (!tela) return;
    tela.classList.add('sumindo');
    setTimeout(() => tela.remove(), 300);
  };

  // Guarda as páginas e arquivos estáticos após a primeira visita. A fila de
  // frases continua separada em localStorage e o banco continua sendo a fonte
  // final dos dados; o service worker nunca intercepta o Supabase.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js').catch((erro) => console.warn('Cache offline indisponível:', erro));
    });
  }
})();

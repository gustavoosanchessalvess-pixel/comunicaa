// =====================================================================
// perfil.js · PERFIL DA CRIANÇA E CHAVE LOCAL DAS MÉTRICAS
// ---------------------------------------------------------------------
// Nome e nascimento ficam no banco. Foto, telefone e a chave ficam só
// neste aparelho porque o DER atual não possui colunas para esses dados.
// A chave não é guardada em texto: salvamos apenas um hash SHA-256.
// =====================================================================
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const CHAVE_HASH = 'chave-metricas-hash';
  let usuarioAtual;
  const chaveDaConta = (nome) => nome + ':' + CAA.sessaoAtual.user.id;
  const metricasLiberadas = () => 'caa-metricas-liberadas:' + CAA.sessaoAtual.user.id;
  const chaveRascunho = () => chaveDaConta('perfil-rascunho');

  CAA.iniciarPaginaInterna('perfil', async (usuario) => {
    usuarioAtual = usuario;
    // Valores de versões antigas eram globais. A primeira conta que abrir
    // este perfil os recebe; em seguida saem da chave compartilhada.
    ['telefone-responsavel', CHAVE_HASH].forEach((nome) => {
      const antigo = CAA.prefs.ler(nome, '');
      if (!antigo) return;
      if (!CAA.prefs.ler(chaveDaConta(nome), '')) CAA.prefs.salvar(chaveDaConta(nome), antigo);
      try { localStorage.removeItem('caa-' + nome); } catch (_) { /* armazenamento bloqueado */ }
    });
    preencherPerfil(usuario);
    ligarAbas();
    ligarFoto();
    ligarPerfil();
    ligarSeguranca();
    ligarSuporte();
    ligarChave();
    if (window.location.hash === '#metricas') abrirAba('metricas');
  });

  function avisar(id, texto, tipo) {
    const aviso = $(id);
    aviso.textContent = texto || '';
    aviso.className = 'aviso' + (tipo ? ' ' + tipo : '');
  }

  function preencherPerfil(usuario) {
    $('nome-perfil').value = usuario.nome_completo || '';
    $('email-perfil').value = usuario.email || '';
    $('nascimento-perfil').value = usuario.data_nasc || '';
    $('nascimento-perfil').max = CAA.chaveDia(new Date());
    $('telefone-perfil').value = CAA.prefs.ler(chaveDaConta('telefone-responsavel'), '');
    const rascunho = CAA.prefs.ler(chaveRascunho(), null);
    if (rascunho) {
      $('nome-perfil').value = rascunho.nome || '';
      $('nascimento-perfil').value = rascunho.nascimento || '';
      $('telefone-perfil').value = rascunho.telefone || '';
      avisar('aviso-perfil', 'Edição anterior recuperada deste aparelho.', 'ok');
    }
    desenharFoto(fotoSalva() || fotoDoGoogle());
  }

  // A função compartilhada usa tanto o ID do Auth quanto o e-mail da conta.
  // Assim, a prévia do Perfil e o avatar lateral leem exatamente a mesma foto.
  function fotoSalva() { return CAA.fotoPerfil.ler(usuarioAtual); }
  function fotoDoGoogle() {
    const meta = (CAA.sessaoAtual && CAA.sessaoAtual.user && CAA.sessaoAtual.user.user_metadata) || {};
    return meta.avatar_url || meta.picture || '';
  }

  function ligarAbas() {
    $('aba-dados').addEventListener('click', () => abrirAba('dados'));
    $('aba-metricas').addEventListener('click', () => abrirAba('metricas'));
  }

  function abrirAba(nome) {
    const metricas = nome === 'metricas';
    $('painel-dados').hidden = metricas;
    $('painel-metricas').hidden = !metricas;
    $('aba-dados').setAttribute('aria-selected', String(!metricas));
    $('aba-metricas').setAttribute('aria-selected', String(metricas));
    if (metricas) atualizarTelaChave();
  }

  function ligarPerfil() {
    // Rascunho automático: uma queda de rede ou recarga não apaga a edição.
    ['nome-perfil', 'nascimento-perfil', 'telefone-perfil'].forEach((id) => {
      $(id).addEventListener('input', () => CAA.prefs.salvar(chaveRascunho(), {
        nome: $('nome-perfil').value,
        nascimento: $('nascimento-perfil').value,
        telefone: $('telefone-perfil').value,
      }));
    });
    $('form-perfil').addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const nome = $('nome-perfil').value.trim();
      const nascimento = $('nascimento-perfil').value || null;
      if (nome.length < 2) { avisar('aviso-perfil', 'Digite o nome da criança.', 'erro'); return; }
      if (nascimento && nascimento > CAA.chaveDia(new Date())) { avisar('aviso-perfil', 'A data não pode estar no futuro.', 'erro'); return; }
      const botao = evento.submitter;
      botao.disabled = true;
      try {
        usuarioAtual = await CAA.auth.atualizarUsuario({ nome_completo: nome, data_nasc: nascimento });
        CAA.prefs.salvar(chaveDaConta('telefone-responsavel'), $('telefone-perfil').value.trim());
        try { localStorage.removeItem('caa-' + chaveRascunho()); } catch (_) { /* sem armazenamento */ }
        avisar('aviso-perfil', 'Perfil salvo.', 'ok');
      } catch (erro) {
        avisar('aviso-perfil', CAA.mensagemErro(erro), 'erro');
      } finally { botao.disabled = false; }
    });

    $('sair').addEventListener('click', () => {
      if (window.confirm('Deseja sair desta conta neste aparelho?')) CAA.auth.sair();
    });
  }

  function ligarSeguranca() {
    $('redefinir-senha').addEventListener('click', async (evento) => {
      const botao = evento.currentTarget;
      const email = String(usuarioAtual.email || '').trim().toLowerCase();
      if (!email) { CAA.toast('Não encontrei o e-mail desta conta.', 'erro'); return; }
      botao.disabled = true;
      try {
        const { error } = await CAA.solicitarRedefinicaoSenha(email, CAA.auth.paginaDoSite('login.html') + '?redefinir=1');
        if (error) throw error;
        const mensagem = 'Enviamos um link seguro para ' + email + '. Confira a caixa de entrada e o spam.';
        avisar('aviso-perfil', mensagem, 'ok');
        CAA.toast(mensagem, 'ok', 5600);
      } catch (erro) {
        const mensagem = CAA.mensagemErro(erro);
        avisar('aviso-perfil', mensagem, 'erro');
        CAA.toast(mensagem, 'erro');
      } finally { botao.disabled = false; }
    });
  }

  function ligarSuporte() {
    const email = 'suporte.comunica@gmail.com';
    $('copiar-suporte').addEventListener('click', async () => {
      let copiado = false;
      try { await navigator.clipboard.writeText(email); copiado = true; } catch (_) {
        // Alguns navegadores negam a API. A seleção tradicional ainda pode funcionar.
        const campo = document.createElement('textarea');
        campo.value = email; campo.style.position = 'fixed'; campo.style.opacity = '0';
        document.body.append(campo); campo.select();
        try { copiado = document.execCommand('copy'); } catch (_) { /* copiar manualmente */ }
        campo.remove();
      }
      avisar('suporte-aviso', copiado ? 'E-mail copiado. Cole no aplicativo de mensagens que preferir.' : 'Selecione o endereço de e-mail acima e copie manualmente.', copiado ? 'ok' : 'info');
    });
    $('enviar-suporte').addEventListener('click', () => {
      avisar('suporte-aviso', 'Se nenhum aplicativo abrir, use Copiar e-mail e envie sua mensagem por onde preferir.', 'info');
    });
  }

  function ligarFoto() {
    $('foto').addEventListener('change', async (evento) => {
      const arquivo = evento.target.files && evento.target.files[0];
      if (!arquivo) return;
      if (arquivo.size > 8 * 1024 * 1024) { avisar('aviso-perfil', 'Escolha uma imagem de até 8 MB.', 'erro'); return; }
      try {
        const foto = await reduzirImagem(arquivo, 256);
        CAA.fotoPerfil.salvar(usuarioAtual, foto);
        desenharFoto(foto);
        avisar('aviso-perfil', 'Foto salva neste aparelho e mantida ao trocar de aba.', 'ok');
      } catch (erro) { avisar('aviso-perfil', 'Não foi possível abrir essa imagem.', 'erro'); }
    });
    $('remover-foto').addEventListener('click', () => {
      CAA.fotoPerfil.salvar(usuarioAtual, '');
      desenharFoto(fotoDoGoogle());
    });
  }

  function desenharFoto(fonte) {
    const caixa = $('foto-preview');
    caixa.replaceChildren();
    if (fonte) {
      const imagem = document.createElement('img');
      imagem.src = fonte;
      imagem.alt = '';
      imagem.addEventListener('error', () => caixa.replaceChildren(CAA.icone('person-fill')), { once: true });
      caixa.append(imagem);
    } else caixa.append(CAA.icone('person-fill'));
  }

  function reduzirImagem(arquivo, tamanho) {
    return new Promise((resolver, rejeitar) => {
      const imagem = new Image();
      imagem.onload = () => {
        const escala = Math.min(1, tamanho / Math.max(imagem.width, imagem.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(imagem.width * escala));
        canvas.height = Math.max(1, Math.round(imagem.height * escala));
        canvas.getContext('2d').drawImage(imagem, 0, 0, canvas.width, canvas.height);
        resolver(canvas.toDataURL('image/jpeg', .86));
        URL.revokeObjectURL(imagem.src);
      };
      imagem.onerror = rejeitar;
      imagem.src = URL.createObjectURL(arquivo);
    });
  }

  function ligarChave() {
    $('form-chave').addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const valor = $('chave').value.trim();
      if (valor.length < 4) { avisar('aviso-chave', 'Use pelo menos 4 caracteres.', 'erro'); return; }
      const hash = await hashDa(valor);
      const salvo = CAA.prefs.ler(chaveDaConta(CHAVE_HASH), '');
      if (salvo && salvo !== hash) {
        avisar('aviso-chave', 'A chave não confere. Tente de novo.', 'erro');
        $('chave').select();
        return;
      }
      if (!salvo) CAA.prefs.salvar(chaveDaConta(CHAVE_HASH), hash);
      sessionStorage.setItem(metricasLiberadas(), '1');
      $('chave').value = '';
      atualizarTelaChave();
    });

    $('trocar-chave').addEventListener('click', () => {
      if (!window.confirm('Criar uma nova chave para este aparelho?')) return;
      CAA.prefs.salvar(chaveDaConta(CHAVE_HASH), '');
      sessionStorage.removeItem(metricasLiberadas());
      atualizarTelaChave();
      $('chave').focus();
    });
  }

  function atualizarTelaChave() {
    const liberada = sessionStorage.getItem(metricasLiberadas()) === '1';
    const existe = Boolean(CAA.prefs.ler(chaveDaConta(CHAVE_HASH), ''));
    $('form-chave').hidden = liberada;
    $('metricas-liberadas').hidden = !liberada;
    $('rotulo-chave').textContent = existe ? 'Digite a chave de acesso' : 'Crie uma chave de acesso';
    $('botao-chave').lastChild.textContent = existe ? ' Abrir métricas' : ' Criar e abrir métricas';
    avisar('aviso-chave', '');
  }

  async function hashDa(texto) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto.normalize('NFC')));
    return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
})();

// Cache do site para continuar abrindo a prancha quando a conexão cai.
// Dados pessoais e chamadas ao Supabase não passam por este cache.
const CACHE = 'caa-estatico-2026-11-27-v11';
// LISTA DE COMPRAS do zelador: tudo o que é guardado na primeira visita para o app abrir mesmo sem internet.
const APP = [
  '/', '/index.html', '/login.html', '/cadastro.html', '/tabelas.html',
  '/treinos.html', '/dicionario.html', '/perfil.html', '/ajustes.html',
  '/creditos.html', '/privacidade.html', '/termos.html',
  '/assets/css/estilo.css', '/assets/logo-caa.png',
  '/assets/vendor/bootstrap-icons.min.css', '/assets/vendor/supabase.js',
  '/assets/vendor/fonts/bootstrap-icons.woff2',
  '/assets/vendor/fonts/nunito-latin.woff2', '/assets/vendor/fonts/nunito-latin-ext.woff2',
  '/assets/js/config.js', '/assets/js/base.js', '/assets/js/acessibilidade.js',
  '/assets/js/auth.js', '/assets/js/interface.js', '/assets/js/voz.js',
  '/assets/js/catalogo.js', '/assets/js/arasaac-mapa.js', '/assets/js/figuras-extras.js', '/assets/js/prancha.js', '/assets/js/arasaac.js', '/assets/js/crianca.js',
  '/assets/js/tabelas.js', '/assets/js/treinos.js', '/assets/js/ajustes.js',
  '/assets/js/perfil.js', '/assets/js/dicionario.js', '/assets/js/graficos.js',
  '/assets/js/login.js', '/assets/js/cadastro.js',
];

// INSTALAÇÃO: abre o armário e guarda a lista de compras. allSettled = se um item faltar, os outros continuam (um tomate podre não cancela a feira).
self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Um arquivo opcional ausente não deve impedir o restante do app.
    await Promise.allSettled(APP.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});

// ATIVAÇÃO: faz a faxina, apagando armários de versões antigas (os que começam com caa-estatico-).
self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((nome) => nome.startsWith('caa-estatico-') && nome !== CACHE)
      .map((nome) => caches.delete(nome)));
    await self.clients.claim();
  })());
});

// BUSCA DE ARQUIVOS: a cada pedido do app o zelador decide. Figuras: olha primeiro no armário (rápido e funciona offline).
// Outros arquivos: tenta a internet (versão nova) e, se falhar, usa a cópia guardada. Pedidos ao Supabase nunca passam por aqui
// (só mesma origem e método GET), então dados pessoais não ficam no cache.
self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  const url = new URL(pedido.url);
  if (pedido.method !== 'GET' || url.origin !== self.location.origin) return;
  evento.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const figura = url.pathname.startsWith('/assets/pcs/') || url.pathname.startsWith('/assets/arasaac/') || url.pathname.startsWith('/assets/figuras-hd/');
    if (figura) {
      const guardada = await cache.match(pedido);
      if (guardada) return guardada;
    }
    try {
      // Se uma figura ainda não está no cache offline, ignora a cópia HTTP
      // antiga do navegador e busca o arquivo atualizado da implantação.
      const resposta = await fetch(figura ? new Request(pedido, { cache: 'reload' }) : pedido);
      if (resposta.ok) await cache.put(pedido, resposta.clone()).catch(() => {});
      return resposta;
    } catch (erro) {
      const guardada = await cache.match(pedido);
      if (guardada) return guardada;
      if (pedido.mode === 'navigate') {
        const inicio = await cache.match('/index.html');
        if (inicio) return inicio;
      }
      throw erro;
    }
  })());
});

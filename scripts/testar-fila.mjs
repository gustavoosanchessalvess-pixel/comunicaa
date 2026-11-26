// Exercita a fila local sem acessar contas reais ou alterar o banco.
// TESTE DA FILA OFFLINE: simula uma frase salva sem internet, a volta da conexão e uma falha de armazenamento,
// para provar que nenhuma frase se perde nem é duplicada. É o "simulado" antes da prova real.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import assert from 'node:assert/strict';

const arquivo = new URL('../public/assets/js/prancha.js', import.meta.url);
const fonte = readFileSync(arquivo, 'utf8').replace(/\}\)\(\);\s*$/, `
  globalThis.__teste = {
    estado: (ids) => { mensagem = ids; catalogo = {
      palavras: new Map([[1, { id: 1, texto: 'Água', rotulo: 'Água', classe: 'substantivo', busca: 'agua', imagem: 'agua.png' }]])
    }; identidade = 'conta-de-teste'; },
    escolher, salvarFrase, sincronizarPendentes, chavesPendentes,
    mensagem: () => mensagem
  };
})();`);

const elementos = new Map();
const elemento = () => ({
  append() {}, replaceChildren() {}, setAttribute() {}, addEventListener() {},
  classList: { add() {}, remove() {}, toggle() {} }, scrollWidth: 0, scrollLeft: 0,
});
const obter = (id) => {
  if (!elementos.has(id)) elementos.set(id, elemento());
  return elementos.get(id);
};
const armazenamento = {
  getItem(chave) { return this[chave] ?? null; },
  setItem(chave, valor) { this[chave] = String(valor); },
  removeItem(chave) { delete this[chave]; },
};
const falas = [];
const contexto = {
  CAA: {
    iniciarPaginaInterna() {},
    prefs: { ler(_chave, padrao) { return padrao; } },
    el: elemento, icone: elemento,
    toast(texto) { falas.push(texto); },
    voz: { falar() { return Promise.resolve(true); }, textoParaFala: (x) => x },
    db: { rpc() { return { abortSignal() { return Promise.resolve({ error: null }); } }; } },
    // aplicarImagem é o "porteiro das figuras" (catalogo.js): aqui basta um ator de mentira que não faz nada.
    catalogo: { minhasFiguras: async () => [], aplicarImagem() {} },
  },
  document: {
    getElementById: obter, createElement: elemento, createTextNode: elemento,
    querySelectorAll: () => [], body: { classList: { contains: () => false }, append() {} },
  },
  window: { addEventListener() {} },
  navigator: { onLine: false },
  localStorage: armazenamento, sessionStorage: armazenamento,
  crypto: webcrypto, AbortController, console, Date, JSON, Object, Array,
  setTimeout, clearTimeout,
};
runInNewContext(fonte, contexto, { filename: String(arquivo) });
const api = contexto.__teste;
api.estado([]);
api.escolher(api.mensagem().length ? null : { id: 1, texto: 'Água' });
assert.equal(armazenamento.getItem('caa-mensagem-atual:conta-de-teste'), '[1]');
await api.salvarFrase();
assert.equal(api.chavesPendentes().length, 1, 'pedido fica no aparelho sem rede');
assert.equal(api.mensagem().length, 0, 'frase pode ser recomeçada depois de enfileirar');
contexto.navigator.onLine = true;
await api.sincronizarPendentes();
assert.equal(api.chavesPendentes().length, 0, 'pedido confirmado sai da fila');
api.estado([1]);
armazenamento.setItem = () => { throw new Error('quota'); };
await api.salvarFrase();
assert.equal(api.mensagem().length, 1, 'sem armazenamento, a frase permanece visível');
console.log('Fila: rascunho, queda de rede, sincronização e falha de armazenamento OK');

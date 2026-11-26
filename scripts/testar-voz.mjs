// Testa toques rápidos sem depender das vozes instaladas no computador.
// TESTE DA VOZ: confere que os pedidos de fala saem na ordem certa e que "parar" interrompe a fala anterior. É um ensaio sem plateia.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const faladas = [];
const sintetizador = {
  paused: false,
  getVoices: () => [{ name: 'Google português do Brasil', lang: 'pt-BR', voiceURI: 'pt-br' }],
  addEventListener() {}, cancel() {}, resume() {},
  speak(fala) { faladas.push(fala.text); setTimeout(() => fala.onend?.(), 0); },
};
const CAA = {
  prefs: { ler(_chave, padrao) { return padrao; } },
  toast() {},
};
const documento = { dispatchEvent() {} };
const contexto = {
  CAA, document: documento,
  window: { speechSynthesis: sintetizador },
  SpeechSynthesisUtterance: class { constructor(texto) { this.text = texto; } },
  setTimeout, clearTimeout, Promise, CustomEvent: class {},
};
runInNewContext(readFileSync(new URL('../public/assets/js/voz.js', import.meta.url), 'utf8'), contexto);
const primeira = CAA.voz.falar('Primeira');
const segunda = CAA.voz.falar('Segunda');
assert.equal(await primeira, false, 'fala anterior é encerrada');
assert.equal(await segunda, true, 'fala nova termina');
assert.deepEqual(faladas, ['Segunda'], 'a fala cancelada não volta depois');
const terceira = CAA.voz.falar('Terceira');
CAA.voz.parar();
assert.equal(await terceira, false, 'parar encerra a promessa pendente');
console.log('Voz: toques rápidos e parada OK');

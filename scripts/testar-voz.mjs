// Testa toques rápidos sem depender das vozes instaladas no computador.
// TESTE DA VOZ: confere que os pedidos de fala saem na ordem certa e que "parar" interrompe a fala anterior. É um ensaio sem plateia.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const faladas = [];
const canceladas = [];
// Motor de voz de mentira que se comporta como o do navegador: speak() entra na fila (pending),
// começa logo depois (speaking) e termina; cancel() esvazia a fila e avisa "interrupted".
let fila = [];
const sintetizador = {
  paused: false, speaking: false, pending: false,
  getVoices: () => [{ name: 'Google português do Brasil', lang: 'pt-BR', voiceURI: 'pt-br' }],
  addEventListener() {}, resume() {},
  cancel() {
    for (const fala of fila) { canceladas.push(fala.text); fala.onerror?.({ error: 'interrupted' }); }
    fila = []; this.speaking = false; this.pending = false;
  },
  speak(fala) {
    faladas.push(fala.text); fila.push(fala); this.pending = true;
    setTimeout(() => {
      if (!fila.includes(fala)) return;
      this.pending = false; this.speaking = true; fala.onstart?.();
      setTimeout(() => { if (!fila.includes(fala)) return; fila = fila.filter((f) => f !== fala); this.speaking = false; fala.onend?.(); }, 5);
    }, 0);
  },
};
const CAA = {
  prefs: { ler(_chave, padrao) { return padrao; } },
  toast() {},
};
const documento = { dispatchEvent() {}, addEventListener() {}, visibilityState: 'visible' };
const contexto = {
  CAA, document: documento,
  window: { speechSynthesis: sintetizador },
  SpeechSynthesisUtterance: class { constructor(texto) { this.text = texto; } },
  setTimeout, clearTimeout, Promise, CustomEvent: class {},
};
runInNewContext(readFileSync(new URL('../public/assets/js/voz.js', import.meta.url), 'utf8'), contexto);
// 1) Com o aparelho em silêncio, a fala sai NA HORA (sem espera), exigência do iPhone.
const primeira = CAA.voz.falar('Primeira');
assert.deepEqual(faladas, ['Primeira'], 'a primeira fala começa dentro do toque, sem espera');
// 2) Toque rápido: a fala anterior é interrompida e a nova termina.
const segunda = CAA.voz.falar('Segunda');
assert.equal(await primeira, false, 'fala anterior é encerrada');
assert.equal(await segunda, true, 'fala nova termina');
assert.deepEqual(faladas, ['Primeira', 'Segunda'], 'cada fala é pedida uma única vez');
assert.deepEqual(canceladas, ['Primeira'], 'só a fala anterior foi interrompida');
// 3) Parar encerra a fala pendente.
const terceira = CAA.voz.falar('Terceira');
CAA.voz.parar();
assert.equal(await terceira, false, 'parar encerra a promessa pendente');
assert.ok(!faladas.slice(3).includes('Primeira'), 'a fala cancelada não volta depois');
console.log('Voz: toques rápidos e parada OK');

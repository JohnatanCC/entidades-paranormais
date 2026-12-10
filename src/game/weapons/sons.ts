// Os sons das armas (escolhidos em 12/nov, docs/jogo.md): a pistola de plasma é o **Sino** (um sino abafado e quente,
// com o chiado do frasco; antigo, quase de igreja) e a escopeta de Demantino é o **Ferro que canta** (o estalo seco e o
// ferro amaldiçoado tocando depois, como sinos desafinados, com o sal caindo). Os outros seguem os dois:
//   a pistola superaquecida: o vidro do frasco estalando; esfriou: um sininho descendo (pronta de novo);
//   a escopeta: a bomba é o ferro deslizando e o trinco batendo; a recarga: a bolsa abre, cada bala entra com um toque
//     de ferro, e no fim a bomba; a lamparina: a alça e a corrente chacoalham ao erguer, e o metal bate ao baixar;
//   trocar de arma: o couro e o metal; onde a bala bate: a brasa chiando (pistola) ou o ferro ricocheteando (escopeta);
//   num demônio: o baque molhado da matéria escura.
// O agente está perto da câmera: os sons dele vão direto para a saída (com um pouco do eco); onde a bala bate, o som
// fica no ponto (somEm). Quem toca cada um no momento certo é player/sons.ts (ouvirAgente), pela animação.
import * as THREE from 'three'
import { estalos, pancada, racha, ruido, tom, type Som } from '../../audio/sintese'
import { respingo, somEm, type Parte, type Tocar } from '../enemies/sons'

const R = Math.random

/** Para onde tocar com um pouco do eco do lugar (k = quanto vai para o eco). */
export function comEco(s: Som, d: AudioNode, k: number): AudioNode {
  const g = s.ctx.createGain(), e = s.ctx.createGain(); e.gain.value = k
  g.connect(d); g.connect(e); e.connect(s.eco)
  return g
}
/** Mais alto (k vezes): para as partes pequenas não sumirem perto dos tiros. */
export function ganho(s: Som, d: AudioNode, k: number): AudioNode { const g = s.ctx.createGain(); g.gain.value = k; g.connect(d); return g }
/** O ferro tocando: parciais desafinados que somem devagar (k = a força, f = o quanto mais agudo). */
function ferroToca(s: Som, t: number, d: AudioNode, k = 1, f = 1) {
  for (const [hz, r, g] of [[310, 1.1, 0.03], [787, 0.8, 0.022], [1453, 0.6, 0.014], [2210, 0.4, 0.008]]) tom(s, { t, f: hz * f * (0.98 + R() * 0.04), dur: 0.01, a: 0.002, r, gain: g * k, dest: d })
}

// ---------- a pistola de plasma: o Sino ----------
// 13/nov, suavizado (estava irritante: são 5 por segundo): a nota mais grave, sem o parcial mais agudo, o toque mais
// curto (não empilha um no outro), mais abafado e com menos eco; o ataque um pouco mais macio
export const tiroPistola: Tocar = (s, t, d) => {
  const w = comEco(s, d, 0.3), f0 = 500 + R() * 40
  for (const [h, g] of [[1, 0.24], [2.0, 0.07], [2.76, 0.035]]) tom(s, { t, f: f0 * h, dur: 0.01, a: 0.005, r: 0.2 + 0.08 / h, gain: g, lp: 1500, dest: w })
  ruido(s, { t, dur: 0.05, a: 0.003, r: 0.06, tipo: 'highpass', f: 3200, gain: 0.08, dest: d }) // o chiado do frasco
  pancada(s, t, 170, 0.3, d) // o coice
  return 0.6
}
/** Superaquecida: o vidro do frasco estalando. */
export const superaquece: Tocar = (s, t, d) => {
  d = ganho(s, d, 2.5)
  for (let i = 0; i < 4; i++) {
    const u = t + i * 0.11 + R() * 0.05
    racha(s, u, 0.1, d)
    estalos(s, { t: u + 0.02, n: 3, i0: 0.004, i1: 0.008, f: 4200, q: 6, gain: 0.06, dest: d })
    tom(s, { t: u + 0.02, f: 2800 + R() * 600, dur: 0.01, r: 0.12, gain: 0.02, dest: d })
  }
  ruido(s, { t, dur: 0.5, a: 0.02, r: 0.3, tipo: 'highpass', f: 3500, gain: 0.05, dest: d }) // o chiado do calor
  return 0.7
}
/** Esfriou: um sininho descendo (pronta de novo). */
export const esfriou: Tocar = (s, t, d) => {
  const w = comEco(s, ganho(s, d, 2.5), 0.5);
  [988, 784, 659].forEach((f, i) => tom(s, { t: t + i * 0.09, f, dur: 0.01, a: 0.003, r: 0.5, gain: 0.06, lp: 2600, dest: w }))
  return 0.8
}

// ---------- a escopeta de Demantino: o Ferro que canta ----------
export const tiroEscopeta: Tocar = (s, t, d) => {
  const w = comEco(s, d, 0.6)
  ruido(s, { t, dur: 0.04, a: 0.001, r: 0.06, f: 1800, q: 0.7, gain: 0.95, dest: d }) // o estalo
  pancada(s, t, 70, 1.25, d)
  tom(s, { t, f: 90, f2: 40, dur: 0.22, r: 0.3, gain: 0.65, lp: 200, dest: d })
  ferroToca(s, t + 0.01, w, 1.4)
  ruido(s, { t: t + 0.05, dur: 0.35, a: 0.02, r: 0.2, tipo: 'highpass', f: 5000, gain: 0.04, dest: d }) // o sal caindo
  return 1.2
}
/** A bomba: o ferro desliza para trás, o trinco bate, e volta. */
export const bomba: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.1, a: 0.01, r: 0.03, f: 2600, f2: 1800, q: 3, gain: 0.3, dest: d })
  estalos(s, { t: t + 0.1, n: 1, i0: 0.01, i1: 0.01, f: 1700, q: 4, gain: 0.6, dest: d })
  tom(s, { t: t + 0.1, f: 320, f2: 260, dur: 0.03, r: 0.08, gain: 0.22, dest: d })
  ruido(s, { t: t + 0.16, dur: 0.08, a: 0.01, r: 0.03, f: 1900, f2: 2700, q: 3, gain: 0.3, dest: d })
  estalos(s, { t: t + 0.25, n: 1, i0: 0.01, i1: 0.01, f: 2000, q: 4, gain: 0.6, dest: d })
  return 0.35
}
/** A recarga começa: a mão abre a bolsa do cinto (o couro e o fecho). */
export const bolsa: Tocar = (s, t, d) => {
  d = ganho(s, d, 3)
  estalos(s, { t, n: 2, i0: 0.06, i1: 0.06, f: 2600, q: 5, gain: 0.16, dest: d })
  ruido(s, { t: t + 0.12, dur: 0.14, a: 0.02, r: 0.06, f: 1300, q: 0.9, gain: 0.08, dest: d }) // o couro
  return 0.3
}
/** Uma bala entra na câmara: o clique e um toque curto do ferro. */
export const balaEntra: Tocar = (s, t, d) => {
  estalos(s, { t, n: 1, i0: 0.01, i1: 0.01, f: 2400, q: 5, gain: 0.4, dest: d })
  pancada(s, t, 210, 0.12, d)
  ferroToca(s, t + 0.005, d, 0.7, 1.6)
  return 0.5
}

// ---------- a lamparina e a troca ----------
/** Erguer a lamparina: a alça e a corrente chacoalham, e o ar. */
export const ergueLamparina: Tocar = (s, t, d) => {
  d = ganho(s, d, 3)
  estalos(s, { t, n: 6, i0: 0.02, i1: 0.035, f: 2600, q: 7, gain: 0.1, dest: d })
  ruido(s, { t, dur: 0.18, a: 0.03, r: 0.06, f: 500, f2: 1500, q: 1.1, gain: 0.07, dest: d })
  return 0.3
}
/** Baixar a lamparina: o metal bate de volta na cintura. */
export const baixaLamparina: Tocar = (s, t, d) => {
  pancada(s, t, 150, 0.2, d)
  estalos(s, { t, n: 3, i0: 0.015, i1: 0.02, f: 2200, q: 6, gain: 0.12, dest: d })
  return 0.3
}
/** Trocar de arma: o couro e o metal. */
export const troca: Tocar = (s, t, d) => {
  d = ganho(s, d, 3)
  estalos(s, { t, n: 2, i0: 0.05, i1: 0.12, f: 1900, q: 5, gain: 0.18, dest: d })
  ruido(s, { t: t + 0.08, dur: 0.12, a: 0.02, f: 900, f2: 1600, q: 1.2, gain: 0.08, dest: d })
  return 0.3
}

// ---------- a besta espectral: a corda de luz ----------
/** O disparo: o estalo seco da trava, a corda de luz zunindo e o virote saindo (o vidro agudo). */
export const tiroBesta: Tocar = (s, t, d) => {
  pancada(s, t, 150, 0.2, d)
  tom(s, { t, f: 1700, f2: 420, dur: 0.22, a: 0.004, r: 0.14, gain: 0.07, tipo: 'triangle', dest: d })
  tom(s, { t, f: 3200, f2: 2400, dur: 0.3, a: 0.004, r: 0.2, gain: 0.025, dest: d })
  ruido(s, { t, dur: 0.14, a: 0.004, r: 0.1, tipo: 'highpass', f: 2600, gain: 0.09, dest: d })
  return 0.35
}
/** Armou de novo: a travessa chega na trava (um clique e um brilho curto). */
export const armaBesta: Tocar = (s, t, d) => {
  estalos(s, { t, n: 2, i0: 0.02, i1: 0.03, f: 2400, q: 5, gain: 0.5, dest: d })
  tom(s, { t: t + 0.03, f: 1500, f2: 2100, dur: 0.12, a: 0.01, r: 0.08, gain: 0.09, dest: d })
  return 0.2
}

/** Uma orbe de energia absorvida: um pingo de vidro, curto e agudo. */
export const absorveOrbe: Tocar = (s, t, d) => { tom(s, { t, f: 1900 + R() * 500, f2: 2900, dur: 0.1, a: 0.004, r: 0.07, gain: 0.05, dest: d }); return 0.12 }

// ---------- onde a bala bate ----------
/** Na parede, no chão: a brasa chiando (pistola) ou o ferro ricocheteando (escopeta). */
const bateBrasa: Tocar = (s, t, d) => { d = ganho(s, d, 2.5); racha(s, t, 0.12, d); ruido(s, { t, dur: 0.16, a: 0.003, r: 0.12, tipo: 'highpass', f: 3800, gain: 0.07, dest: d }); return 0.3 }
const bateFerro: Tocar = (s, t, d) => { d = ganho(s, d, 3); racha(s, t, 0.1, d); ferroToca(s, t, d, 0.6, 2 + R()); return 0.6 }
/** O virote de luz: um estalo e o vidro tinindo. */
const bateLuz: Tocar = (s, t, d) => { d = ganho(s, d, 2.5); racha(s, t, 0.1, d); tom(s, { t, f: 2600, f2: 1700, dur: 0.25, a: 0.004, r: 0.18, gain: 0.05, dest: d }); return 0.35 }
/** Num demônio: o baque molhado da matéria escura. */
const acerta: Tocar = (s, t, d) => { pancada(s, t, 90, 0.3, d); respingo(s, t, d, 0.5); return 0.4 }

/** Uma bala bateu em p (alvo = num demônio). Os bagos da escopeta chegam juntos: um quadro toca no máximo dois. */
let nesteQuadro = 0, quadro = -1
export function somDaBala(p: THREE.Vector3, arma: 'pistola' | 'escopeta' | 'besta', alvo: boolean, agora: number) {
  if (agora !== quadro) { quadro = agora; nesteQuadro = 0 }
  if (++nesteQuadro > 2) return
  somEm(p, alvo ? acerta : arma === 'pistola' ? bateBrasa : arma === 'besta' ? bateLuz : bateFerro, 3, 1)
}

// ---------- a Proteluz: o tiro carregado (10/dez) ----------
/** Juntando a luz: o sopro que sobe e o zumbido de vidro crescendo, até o ponto em que já sai (LUZ.minimo). */
export const cargaLuz: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.75, a: 0.6, r: 0.12, f: 500, f2: 2400, q: 1.4, gain: 0.05, dest: d })
  tom(s, { t, f: 330, f2: 660, dur: 0.75, a: 0.55, r: 0.15, gain: 0.03, tipo: 'triangle', dest: d })
  tom(s, { t, f: 990, f2: 1320, dur: 0.75, a: 0.6, r: 0.15, gain: 0.012, dest: d })
  return 0.95
}
/** A luz pronta (já sai): um tinido de vidro. */
export const luzPronta: Tocar = (s, t, d) => {
  const w = comEco(s, d, 0.5)
  tom(s, { t, f: 1320, dur: 0.01, a: 0.002, r: 0.35, gain: 0.045, dest: w }); tom(s, { t: t + 0.05, f: 1980, dur: 0.01, a: 0.002, r: 0.3, gain: 0.03, dest: w })
  return 0.5
}
/** Soltou: o sopro da bola saindo, o baque curto no punho e a luz descendo. */
export const soltaLuz: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.3, a: 0.004, r: 0.15, f: 3200, f2: 700, q: 0.9, gain: 0.12, dest: d })
  tom(s, { t, f: 220, f2: 90, dur: 0.12, a: 0.003, r: 0.12, gain: 0.22, lp: 400, dest: d })
  tom(s, { t, f: 1760, f2: 880, dur: 0.18, a: 0.003, r: 0.15, gain: 0.04, dest: comEco(s, d, 0.4) })
  return 0.5
}
/** A bola explodindo: o baque fundo, o vidro estilhaçando e o sopro de luz abrindo. */
export const explodeLuz: Tocar = (s, t, d) => {
  d = ganho(s, d, 2.2)
  pancada(s, t, 70, 0.5, d)
  racha(s, t, 0.15, d)
  tom(s, { t, f: 85, f2: 40, dur: 0.3, a: 0.004, r: 0.3, gain: 0.3, lp: 220, dest: d })
  ruido(s, { t, dur: 0.4, a: 0.005, r: 0.3, f: 2600, f2: 500, q: 0.7, gain: 0.12, dest: d })
  const w = comEco(s, d, 0.5);
  [1568, 2093, 2637].forEach((f, i) => tom(s, { t: t + 0.01 + i * 0.02, f: f * (0.98 + R() * 0.04), dur: 0.01, a: 0.002, r: 0.5, gain: 0.03, dest: w }))
  return 0.9
}
/** A explosão da bola em p. */
export function somDaExplosao(p: THREE.Vector3) { somEm(p, explodeLuz, 3, 1) }

// ---------- a Proteluz: a granada de luz (10/dez) ----------
/** Jogou: o braço cortando o ar e a luz zumbindo na mão. */
export const jogaGranada: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.22, a: 0.03, r: 0.1, f: 900, f2: 2600, q: 0.8, gain: 0.09, dest: d })
  tom(s, { t, f: 520, f2: 780, dur: 0.2, a: 0.01, r: 0.12, gain: 0.025, tipo: 'triangle', dest: d })
  return 0.35
}
/** Quicou: o baque pesado e um tinido curto de vidro. */
export const quicaGranada: Tocar = (s, t, d) => {
  d = ganho(s, d, 2)
  pancada(s, t, 120, 0.25, d)
  tom(s, { t, f: 1700 + R() * 300, dur: 0.01, a: 0.002, r: 0.12, gain: 0.025, dest: d })
  return 0.3
}
/** A granada explodindo: a explosão de luz com mais corpo (o baque mais fundo e mais longo). */
export const explodeGranada: Tocar = (s, t, d) => {
  explodeLuz(s, t, d)
  d = ganho(s, d, 2.2)
  tom(s, { t, f: 60, f2: 30, dur: 0.5, a: 0.005, r: 0.45, gain: 0.35, lp: 160, dest: d })
  ruido(s, { t: t + 0.03, dur: 0.6, a: 0.01, r: 0.4, f: 1200, f2: 300, q: 0.6, gain: 0.1, dest: d })
  return 1.2
}
/** A granada quicou em p (força em m/s) e a granada explodiu em p. */
export function somDoQuique(p: THREE.Vector3, forca: number) { somEm(p, quicaGranada, 3, Math.min(1, forca / 6)) }
export function somDaGranada(p: THREE.Vector3) { somEm(p, explodeGranada, 4, 1) }

/** As partes, para as provas medirem (provas.sonsArmas). */
export const PARTES_ARMAS: Parte[] = [
  ['Pistola: tiro', tiroPistola], ['Pistola: superaquece', superaquece], ['Pistola: esfriou', esfriou],
  ['Escopeta: tiro', tiroEscopeta], ['Escopeta: bomba', bomba], ['Escopeta: bolsa', bolsa], ['Escopeta: bala entra', balaEntra],
  ['Lamparina: ergue', ergueLamparina], ['Lamparina: baixa', baixaLamparina], ['Troca', troca],
  ['Besta: tiro', tiroBesta], ['Besta: armou', armaBesta],
  ['Orbe: absorvida', absorveOrbe],
  ['Proteluz: carregando', cargaLuz], ['Proteluz: pronta', luzPronta], ['Proteluz: solta', soltaLuz], ['Proteluz: explosão', explodeLuz],
  ['Granada: joga', jogaGranada], ['Granada: quica', quicaGranada], ['Granada: explosão', explodeGranada],
  ['Bala: brasa', bateBrasa], ['Bala: ferro', bateFerro], ['Bala: luz', bateLuz], ['Bala: no demônio', acerta],
]

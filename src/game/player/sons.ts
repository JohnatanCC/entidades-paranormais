// Os sons do agente (12/nov): os passos, a cambalhota, o golpe, a queda e o kit, no estilo das armas (weapons/sons.ts:
// o Sino e o Ferro que canta). A voz do Matheus é grave e curta (a do laboratório): puxa o ar, geme, nunca grita.
// ouvirAgente, depois de animarAgente, toca cada som no momento da animação (o Testar, o jogo e o Ver modelos):
//   os passos: cada vez que um pé toca o chão (a passada, animacao.ts), mais fortes correndo; na pedra, o salto estala
//     e o lugar devolve; na madeira, o baque oco e às vezes a tábua range;
//   a cambalhota: o pano e o ar, o esforço curto, o corpo rolando no chão;
//   o golpe: o tranco do pano e um gemido curto; a queda: o gemido caindo, os joelhos e o corpo no chão (sem violência);
//   as armas: o tiro, a bomba, a recarga (a bolsa, cada bala, a bomba no fim), o calor da pistola, a troca; a lamparina.
// O kit não tem animação: quem usa chama somDoKit.
import { pancada, rangido, ruido, som, tom, voz, type Som } from '../../audio/sintese'
import type { Parte, Tocar } from '../enemies/sons'
import { armaBesta, baixaLamparina, cargaLuz, jogaGranada, luzPronta, soltaLuz, balaEntra, bolsa, bomba, comEco, ganho, esfriou, ergueLamparina, superaquece, tiroBesta, tiroEscopeta, tiroPistola, troca } from '../weapons/sons'
import { TIRO } from '../weapons/numeros'
import type { EstadoAnim } from './animacao'
import type { Arma } from './arma'
import type { Agente } from './modelo'
import { QUEDA } from './numeros'

const R = Math.random
export type Chao = 'pedra' | 'madeira'

/** A voz dele: grave, curta, rouca. */
const fala = (s: Som, t: number, d: AudioNode, dur: number, f: number, f2: number, vogal: 'u' | 'a' | 'e' | 'o', gain: number) =>
  voz(s, { t, dur, f, f2, vogal, gain, grit: 2.2, fry: 0.4, fryHz: 40, ar: 0.35, a: 0.012, r: 0.08, sc: 0.9, dest: d })

// ---------- o corpo ----------
/** Um passo (k = 0 andando, 1 correndo). */
function passo(s: Som, t: number, d: AudioNode, chao: Chao, k: number) {
  if (chao === 'pedra') { // o salto estala e o lugar devolve
    pancada(s, t, 120, 0.14 + 0.12 * k, d)
    ruido(s, { t, dur: 0.022, a: 0.001, r: 0.035, f: 2500 + R() * 700, q: 1.3, gain: 0.09 + 0.06 * k, dest: comEco(s, d, 0.45) })
    ruido(s, { t: t + 0.03, dur: 0.035, a: 0.004, r: 0.05, f: 1400, q: 0.8, gain: 0.025, dest: d })
  } else { // a madeira: o baque oco e, às vezes, a tábua
    pancada(s, t, 95, 0.18 + 0.16 * k, d)
    ruido(s, { t, dur: 0.05, tipo: 'lowpass', f: 1100, gain: 0.06 + 0.04 * k, dest: d })
    if (R() < 0.15) rangido(s, t + 0.02, 0.03, d)
  }
}
const andar: Tocar = (s, t, d) => { for (let i = 0; i < 4; i++) passo(s, t + i * 0.5, d, 'pedra', 0); return 2 }
const correr: Tocar = (s, t, d) => { for (let i = 0; i < 6; i++) passo(s, t + i * 0.3, d, 'pedra', 1); return 1.8 }
const andarMadeira: Tocar = (s, t, d) => { for (let i = 0; i < 4; i++) passo(s, t + i * 0.5, d, 'madeira', 0); return 2 }
/** A cambalhota: o pano e o ar, o esforço, o corpo rolando no chão. */
export const cambalhota: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.28, a: 0.03, r: 0.08, f: 500, f2: 1500, q: 0.9, gain: 0.14, dest: d })
  fala(s, t, d, 0.12, 150, 120, 'u', 0.08)
  pancada(s, t + 0.22, 75, 0.35, d)
  ruido(s, { t: t + 0.22, dur: 0.16, tipo: 'lowpass', f: 900, f2: 300, gain: 0.1, r: 0.1, dest: d })
  return 0.6
}
/** Um golpe: o tranco do pano e o gemido curto. */
export const golpe: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.3, a: 0.01, r: 0.12, f: 600, f2: 200, q: 0.8, gain: 0.2, dest: d })
  pancada(s, t, 65, 0.3, d)
  fala(s, t + 0.03, d, 0.16, 165, 120, 'e', 0.12)
  return 0.45
}
/** A queda: perde as forças (o gemido caindo), os joelhos no chão, tomba (o corpo). */
export const queda: Tocar = (s, t, d) => {
  fala(s, t + 0.05, d, 0.6, 150, 95, 'a', 0.1)
  pancada(s, t + QUEDA.joelhos[0] + 0.15, 70, 0.4, d) // os joelhos
  ruido(s, { t: t + QUEDA.joelhos[0] + 0.15, dur: 0.12, tipo: 'lowpass', f: 700, gain: 0.08, dest: d })
  pancada(s, t + QUEDA.tomba[1] - 0.15, 55, 0.6, d) // o corpo
  ruido(s, { t: t + QUEDA.tomba[1] - 0.15, dur: 0.25, a: 0.01, r: 0.15, tipo: 'lowpass', f: 800, f2: 250, gain: 0.14, dest: d })
  return QUEDA.tomba[1] + 0.4
}
/** O kit: o fecho abre, o spray e um sininho subindo (o Sino), e ele respira aliviado. */
export const kit: Tocar = (s, t, d) => {
  d = ganho(s, d, 2)
  ruido(s, { t, dur: 0.1, a: 0.01, r: 0.06, f: 1400, q: 0.9, gain: 0.08, dest: d })
  ruido(s, { t: t + 0.1, dur: 0.35, a: 0.005, r: 0.15, tipo: 'highpass', f: 4200, gain: 0.1, dest: d }) // o spray
  const w = comEco(s, d, 0.5);
  [523, 659, 784].forEach((f, i) => tom(s, { t: t + 0.15 + i * 0.08, f, dur: 0.01, a: 0.003, r: 0.5, gain: 0.05, lp: 2600, dest: w }))
  fala(s, t + 0.4, d, 0.4, 120, 95, 'a', 0.06)
  return 1
}
/** A Proteluz (10/dez): o parry perfeito é o metal que canta (um sino claro subindo) e o sopro da onda abrindo; o
 *  bloqueio comum, o baque no metal; a guarda que cai, o metal raspando e o esforço. */
// o parry perfeito (10/dez, mais forte a pedido): o choque no bracelete (o metal batido e o estalo), o ferro dourado
// cantando (parciais desafinados que somem devagar), o acorde de luz subindo, o sopro da onda abrindo e o baque grave dela
const parry: Tocar = (s, t, d) => {
  d = ganho(s, d, 1.6)
  const w = comEco(s, d, 0.8)
  pancada(s, t, 150, 0.5, d) // o choque
  ruido(s, { t, dur: 0.03, a: 0.001, r: 0.06, f: 4200, q: 1.2, gain: 0.16, dest: d }) // o estalo do metal
  for (const [hz, r, g] of [[620, 1.6, 0.06], [1563, 1.2, 0.04], [2817, 0.9, 0.025], [4102, 0.6, 0.012]]) // o ferro cantando
    tom(s, { t, f: hz * (0.99 + R() * 0.02), dur: 0.01, a: 0.002, r, gain: g, dest: w })
  ;[880, 1108, 1320, 1760].forEach((f, i) => tom(s, { t: t + 0.04 + i * 0.045, f, f2: f * 1.03, dur: 0.05, a: 0.004, r: 0.9 - i * 0.12, gain: 0.05 - i * 0.008, dest: w })) // a luz subindo
  ruido(s, { t: t + 0.02, dur: 0.45, a: 0.02, r: 0.25, f: 500, f2: 3500, q: 0.6, gain: 0.14, dest: d }) // a onda abrindo
  tom(s, { t: t + 0.02, f: 90, f2: 45, dur: 0.25, a: 0.005, r: 0.25, gain: 0.3, lp: 220, dest: d }) // o baque da onda
  return 1.8
}
const bloqueio: Tocar = (s, t, d) => {
  pancada(s, t, 110, 0.4, d)
  tom(s, { t, f: 520, f2: 480, dur: 0.02, a: 0.002, r: 0.25, gain: 0.05, tipo: 'triangle', dest: d })
  ruido(s, { t, dur: 0.06, a: 0.002, r: 0.06, f: 2200, q: 1.5, gain: 0.08, dest: d })
  return 0.4
}
const quebrou: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.25, a: 0.005, r: 0.1, f: 3000, f2: 900, q: 2, gain: 0.1, dest: d })
  pancada(s, t, 80, 0.4, d)
  fala(s, t + 0.04, d, 0.2, 160, 110, 'e', 0.11)
  return 0.5
}
export function somDaProteluz(o: 'perfeito' | 'bloqueio' | 'quebrou') {
  const s = som(); if (!s) return
  ;({ perfeito: parry, bloqueio, quebrou })[o](s, s.ctx.currentTime + 0.005, s.saida)
}
/** O tiro carregado da Proteluz (weapons/sons.ts): começou a juntar, ficou pronta, saiu; e jogou a granada. */
export function somDaLuz(o: 'carga' | 'pronta' | 'solta' | 'granada') {
  const s = som(); if (!s) return
  ;({ carga: cargaLuz, pronta: luzPronta, solta: soltaLuz, granada: jogaGranada })[o](s, s.ctx.currentTime + 0.005, s.saida)
}
/** A roda de armas abrindo (do laboratório): um clique leve e o sopro curto. */
const roda: Tocar = (s, t, d) => {
  ruido(s, { t, dur: 0.002, a: 0.0008, r: 0.02, f: 2600, q: 6, gain: 0.045, dest: d })
  ruido(s, { t, dur: 0.07, a: 0.01, f: 2200, f2: 3200, q: 1.5, gain: 0.018, dest: d })
  return 0.15
}
export function somDaRoda() { const s = som(); if (s) roda(s, s.ctx.currentTime + 0.005, s.saida) }
/** Usou um kit: o som (o kit não tem animação). */
export function somDoKit() { const s = som(); if (s) kit(s, s.ctx.currentTime + 0.01, s.saida) }

// ---------- quando cada um toca ----------
interface Visto { fase: number; esquiva: number; queda: number; dano: number; tiroT: number; arma: Arma | null; recarga: number; entraram: number; travada: number; lamparina: boolean }
const vistos = new WeakMap<Agente, Visto>()

/** Depois de animarAgente: toca o que aconteceu neste quadro (e = o mesmo estado da animação; chao = o chão embaixo dele). */
export function ouvirAgente(a: Agente, e: EstadoAnim, chao: Chao) {
  const m = a.anim, A = m.arma, M = e.municao, q = e.queda ?? -1
  const agora: Visto = { fase: m.fase, esquiva: e.esquiva, queda: q, dano: m.dano.t, tiroT: A.tiroT, arma: a.arma, recarga: M?.recarga ?? -1, entraram: M?.entraram ?? 0, travada: M?.travada ?? 0, lamparina: !!e.lamparina }
  const v = vistos.get(a)
  vistos.set(a, agora)
  const s = som()
  if (!v || !s) return
  const t = s.ctx.currentTime + 0.01, d = s.saida
  // os passos: um pé tocou o chão (a passada cruzou meia volta)
  if (q < 0 && e.esquiva < 0 && e.velocidade > 0.3 && Math.floor(v.fase / Math.PI) !== Math.floor(m.fase / Math.PI)) passo(s, t, d, chao, m.corrida)
  if (v.esquiva < 0 && e.esquiva >= 0) cambalhota(s, t, d)
  if (v.queda < 0 && q >= 0) queda(s, t, d)
  else if (m.dano.t < v.dano && q < 0) golpe(s, t, d)
  // as armas
  if (a.arma !== v.arma) troca(s, t, d)
  else if (A.tiroT < v.tiroT) {
    if (a.arma === 'pistola') tiroPistola(s, t, d)
    else if (a.arma === 'escopeta') { tiroEscopeta(s, t, d); bomba(s, t + TIRO.escopeta.bomba.apos, d) }
    else if (a.arma === 'besta') { tiroBesta(s, t, d); armaBesta(s, t + TIRO.besta.cadencia, d) } // e o clique de quando ela arma de novo
  }
  if (M) {
    if (v.recarga < 0 && M.recarga >= 0) bolsa(s, t, d)
    if (M.entraram > v.entraram && M.recarga >= 0) balaEntra(s, t, d)
    if (v.recarga >= 0 && M.recarga < 0 && M.entraram > 0 && M.entraram >= M.faltavam) bomba(s, t, d) // a recarga acabou: a bomba
    if (v.travada <= 0 && M.travada > 0) superaquece(s, t, d)
    else if (v.travada > 0 && M.travada <= 0) esfriou(s, t, d)
  }
  // a lamparina: erguer e baixar
  if (a.lamparina && e.lamparina !== v.lamparina && q < 0) (e.lamparina ? ergueLamparina : baixaLamparina)(s, t, d)
}

/** As partes, para as provas medirem (provas.sonsArmas). */
export const PARTES_AGENTE: Parte[] = [['Andando (pedra)', andar], ['Correndo (pedra)', correr], ['Andando (madeira)', andarMadeira], ['Cambalhota', cambalhota], ['Golpe', golpe], ['Queda', queda], ['Kit', kit], ['Proteluz: parry perfeito', parry], ['Proteluz: bloqueio', bloqueio], ['Proteluz: a guarda cai', quebrou], ['Roda de armas', roda]]

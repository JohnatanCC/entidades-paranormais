// A música de terror da Mãe, sintetizada na hora (10/dez, a pedido: no lugar das faixas tensao e perseguicao-mae): não é
// uma faixa, é um medo que cresce. Quem chama (game/entidades) diz a cada quadro o quanto ela está perto (0..1) e se
// está caçando; cada camada entra no seu ponto e todas sobem juntas:
//   o chão: um grave que quase não se ouve de longe (duas serras desafinadas batendo e um sub), abrindo com o medo;
//   as cordas: um bloco dissonante (segundas menores e um trítono) que treme cada vez mais rápido e sobe de tom;
//   o coração: lub-dub, de 46 batidas por minuto até 150;
//   a caça: o motor (golpes graves em colcheias, o primeiro de cada quatro com um estalo) e as cordas no talo.
// O medo sobe depressa e desce devagar (ela sumiu, mas você ainda não respira). O volume é Geral × Música.
// O agarrão (10/dez, a pedido: bem mais tenso, de cinema) põe por cima o seu modo: pegou, um golpe de orquestra com um
// guincho de metal; arrastado, as cordas sobem sem parar (um bloco de semitons deslizando para o agudo), o grave de
// tambor (os "braams": serras graves com o filtro abrindo e fechando) a cada 1,6 s e um tique de relógio que acelera.
// Engolindo, tudo dispara (sobe mais rápido, os braams a cada 0,6 s) e, quando a tela fecha, corta para o silêncio,
// com um último golpe grave.
import { getSettings } from '../settings/settings'
import { curva, som, type Som } from './sintese'

// nivel = o volume no máximo; sobe e desce = a pressa do medo (1/s); a caça entra e sai (1/s);
// chao, cordas, coracao, motor = a força de cada camada; cordasDe e coracaoDe = a partir de quanto medo entram;
// bpm = o coração (do calmo ao disparado); motorBpm = o andamento da caça; sobeTom = o quanto as cordas sobem (cents)
export const TERROR = {
  nivel: 0.5, sobe: 1.6, desce: 0.3, cacaEntra: 5, cacaSai: 0.6,
  chao: 0.5, cordas: 0.085, coracao: 0.55, motor: 0.42,
  cordasDe: 0.3, coracaoDe: 0.12, bpm: [46, 150], motorBpm: 164, sobeTom: 260,
  // o agarrão: forca = o volume do modo; sobe = semitons por s que as cordas sobem (até `teto`); braam = s entre os
  // golpes graves (arrastado, engolindo); tique = tiques por s (do começo ao fim); corte = s engolindo até o silêncio
  // (quando a tela fecha: DEVORADO.preto, em player/numeros.ts)
  agarrao: { forca: 1, sobe: [0.9, 4], teto: 19, braam: [1.6, 0.6], tique: [5, 12], corte: 2.3 },
}
export type ModoTerror = 'agarrao' | 'engolir' | null

interface Terror {
  s: Som; g: GainNode
  chao: GainNode; chaoF: BiquadFilterNode
  cordas: GainNode; cordasOsc: OscillatorNode[]; treme: OscillatorNode; tremeG: GainNode
  nos: AudioScheduledSourceNode[]
  medo: number; caca: number; batida: number; golpe: number; n: number
  ag: Agarrao | null // o modo do agarrão (montado ao entrar, desmontado ao sair)
}
/** O modo do agarrão: as cordas que sobem e o grave, o tempo nele (s), o tom subido (semitons), o próximo braam e tique. */
interface Agarrao { g: GainNode; cordas: OscillatorNode[]; grave: OscillatorNode[]; nos: AudioScheduledSourceNode[]; modo: ModoTerror; t: number; tom: number; braam: number; tique: number; cortou: boolean }
let T: Terror | null = null

function montar(s: Som): Terror {
  const { ctx } = s, nos: AudioScheduledSourceNode[] = []
  const g = ctx.createGain(); g.gain.value = 0; g.connect(s.mestre)
  // o chão
  const chao = ctx.createGain(); chao.gain.value = 0
  const chaoF = ctx.createBiquadFilter(); chaoF.type = 'lowpass'; chaoF.frequency.value = 110; chaoF.Q.value = 1.2
  const sat = ctx.createWaveShaper(); sat.curve = curva(1.6)
  for (const [f, tipo, v] of [[55, 'sawtooth', 0.5], [55.7, 'sawtooth', 0.5], [27.5, 'sine', 0.9], [82.9, 'sawtooth', 0.18]] as const) {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = tipo; o.frequency.value = f; og.gain.value = v; o.connect(og); og.connect(chaoF); nos.push(o)
  }
  chaoF.connect(sat); sat.connect(chao); chao.connect(g)
  // as cordas: o bloco dissonante, tremendo
  const cordas = ctx.createGain(); cordas.gain.value = 0
  const banda = ctx.createBiquadFilter(); banda.type = 'bandpass'; banda.frequency.value = 1500; banda.Q.value = 0.6
  const tremolo = ctx.createGain(); tremolo.gain.value = 0.6
  const treme = ctx.createOscillator(), tremeG = ctx.createGain(); treme.frequency.value = 3; tremeG.gain.value = 0.35; treme.connect(tremeG); tremeG.connect(tremolo.gain); nos.push(treme)
  const cordasOsc = [415.3, 440, 466.2, 622.3, 880 * 1.03].map((f, i) => {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; og.gain.value = i === 4 ? 0.35 : 1
    const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 4.6 + i * 0.7; vg.gain.value = 5; v.connect(vg); vg.connect(o.detune) // cada uma treme no seu tempo
    o.connect(og); og.connect(banda); nos.push(o, v); return o
  })
  banda.connect(tremolo); tremolo.connect(cordas); cordas.connect(g)
  nos.forEach((x) => x.start())
  return { s, g, chao, chaoF, cordas, cordasOsc, treme, tremeG, nos, medo: 0, caca: 0, batida: 0, golpe: 0, n: 0, ag: null }
}

/** Um golpe grave curto (o coração, o motor): f cai para a metade; brilho abre o filtro (o motor é mais áspero). */
function golpe(t: Terror, quando: number, f: number, gain: number, dur: number, brilho = 0) {
  const { ctx } = t.s, o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter()
  o.type = brilho ? 'sawtooth' : 'sine'; o.frequency.setValueAtTime(f, quando); o.frequency.exponentialRampToValueAtTime(f * 0.5, quando + dur)
  lp.type = 'lowpass'; lp.frequency.value = 160 + brilho
  g.gain.setValueAtTime(0.0001, quando); g.gain.exponentialRampToValueAtTime(gain, quando + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, quando + dur)
  o.connect(lp); lp.connect(g); g.connect(t.g); o.start(quando); o.stop(quando + dur + 0.02)
}
/** O estalo do tempo forte da caça: um sopro de ruído curto e seco. */
function estalo(t: Terror, quando: number, gain: number) {
  const { ctx } = t.s, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  src.buffer = t.s.ruido; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8
  g.gain.setValueAtTime(gain, quando); g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.07)
  src.connect(f); f.connect(g); g.connect(t.g); src.start(quando, Math.random()); src.stop(quando + 0.09)
}

const para = (p: AudioParam, v: number, t: number, k = 0.15) => p.setTargetAtTime(v, t, k)

/** Monta o modo do agarrão: o bloco de cordas (semitons colados, em serra, tremendo rápido) e o grave de baixo. */
function montarAgarrao(t: Terror): Agarrao {
  const { ctx } = t.s, nos: AudioScheduledSourceNode[] = []
  const g = ctx.createGain(); g.gain.value = 0; g.connect(t.g)
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260
  const trem = ctx.createGain(); trem.gain.value = 0.55
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 11; lg.gain.value = 0.45; lfo.connect(lg); lg.connect(trem.gain); nos.push(lfo)
  const cordas = [196, 207.7, 220, 233.1, 246.9, 311.1].map((f, i) => {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (i % 2 ? 1 : -1) * 7; og.gain.value = 0.11
    o.connect(og); og.connect(hp); nos.push(o); return o
  })
  hp.connect(trem); trem.connect(g)
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220
  const grave = [36.7, 37.1, 73.4].map((f) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; og.gain.value = 0.35; o.connect(og); og.connect(lp); nos.push(o); return o })
  lp.connect(g)
  nos.forEach((x) => x.start())
  return { g, cordas, grave, nos, modo: null, t: 0, tom: 0, braam: 0, tique: 0, cortou: false }
}
function desmontarAgarrao(a: Agarrao, agora: number, rapido = false) {
  a.g.gain.cancelScheduledValues(agora); a.g.gain.setTargetAtTime(0, agora, rapido ? 0.02 : 0.4)
  a.nos.forEach((x) => x.stop(agora + (rapido ? 0.2 : 2)))
  setTimeout(() => a.g.disconnect(), rapido ? 400 : 2200)
}
/** O braam: três serras graves (uma oitava e uma quinta) com o filtro abrindo de uma vez e fechando devagar, saturadas. */
function braam(t: Terror, quando: number, gain: number, dur = 1.5, destino: AudioNode = t.g) {
  const { ctx } = t.s, lp = ctx.createBiquadFilter(), g = ctx.createGain(), sat = ctx.createWaveShaper()
  lp.type = 'lowpass'; lp.Q.value = 2.5; lp.frequency.setValueAtTime(120, quando); lp.frequency.exponentialRampToValueAtTime(1600, quando + 0.08); lp.frequency.exponentialRampToValueAtTime(140, quando + dur)
  sat.curve = curva(2.4)
  g.gain.setValueAtTime(0.0001, quando); g.gain.exponentialRampToValueAtTime(gain, quando + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, quando + dur)
  for (const f of [41.2, 82.4, 61.7, 41.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(quando); o.stop(quando + dur + 0.05) }
  lp.connect(sat); sat.connect(g); g.connect(destino)
}
/** O guincho de metal do golpe de entrada: duas serras agudas desafinadas que despencam. */
function guinchoMetal(t: Terror, quando: number, gain: number) {
  const { ctx } = t.s, bp = ctx.createBiquadFilter(), g = ctx.createGain()
  bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 3
  g.gain.setValueAtTime(gain, quando); g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.9)
  for (const f of [1320, 1397]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, quando); o.frequency.exponentialRampToValueAtTime(f * 0.45, quando + 0.9); o.connect(bp); o.start(quando); o.stop(quando + 0.95) }
  bp.connect(g); g.connect(t.g)
}
/** Um quadro do modo do agarrão (o volume das outras camadas cai um pouco por baixo dele). */
function passoAgarrao(t: Terror, modo: ModoTerror, agora: number, dt: number) {
  const A = TERROR.agarrao
  if (!modo) { if (t.ag) { desmontarAgarrao(t.ag, agora, t.ag.cortou); t.ag = null } return }
  if (!t.ag) { // pegou: o golpe de entrada
    t.ag = montarAgarrao(t)
    braam(t, agora + 0.01, 0.9, 2.2); guinchoMetal(t, agora + 0.01, 0.16); estalo(t, agora + 0.01, 0.25)
    t.ag.braam = agora + A.braam[0]
  }
  const a = t.ag, eng = modo === 'engolir'
  if (a.modo !== modo) { a.modo = modo; a.t = 0; if (eng) { braam(t, agora + 0.01, 1, 1.4); a.braam = agora + A.braam[1] } }
  a.t += dt
  if (a.cortou) return
  if (eng && a.t >= A.corte) { // a tela fechou: silêncio, e um último golpe grave (fora do modo, para o corte não levar junto)
    a.cortou = true
    a.g.gain.cancelScheduledValues(agora); a.g.gain.setTargetAtTime(0, agora, 0.01)
    t.g.gain.cancelScheduledValues(agora); t.g.gain.setTargetAtTime(0, agora, 0.01); t.medo = 0; t.caca = 0
    const cfg = getSettings() // (direto na saída: leva o volume da música à mão)
    braam(t, agora + 0.05, 0.8 * TERROR.nivel * (cfg.volume / 100) * (cfg.musica / 100), 2.6, t.s.mestre)
    return
  }
  a.tom = Math.min(A.teto, a.tom + (eng ? A.sobe[1] : A.sobe[0]) * dt)
  a.cordas.forEach((o, i) => para(o.detune, a.tom * 100 + (i % 2 ? 7 : -7), agora, 0.05))
  para(a.g.gain, A.forca * (eng ? 1.15 : 0.85 + 0.15 * Math.min(1, a.t / 4)), agora, 0.1)
  if (agora >= a.braam) { braam(t, agora + 0.01, eng ? 0.8 : 0.7, eng ? 0.9 : 1.5); a.braam = agora + (eng ? A.braam[1] : A.braam[0]) }
  const tq = eng ? A.tique[1] : A.tique[0] + (A.tique[1] - A.tique[0]) * Math.min(1, a.t / 8)
  if (agora >= a.tique) { estalo(t, agora + 0.005, 0.06); a.tique = agora + 1 / tq }
}

/** A cada quadro: perto = o quanto a Mãe está perto (0 longe ou ausente, 1 em cima); caca = ela está caçando; modo = o
 *  agarrão (arrastando ou engolindo o agente). */
export function terror(perto: number, caca: boolean, dt: number, modo: ModoTerror = null) {
  const s = som()
  if (!s) return
  if (!T || T.s !== s) { if (perto <= 0 && !caca) return; T = montar(s) }
  const t = T, agora = s.ctx.currentTime, alvo = caca ? 1 : Math.max(0, Math.min(1, perto))
  t.medo += (alvo - t.medo) * (1 - Math.exp(-(alvo > t.medo ? TERROR.sobe : TERROR.desce) * dt))
  t.caca += ((caca ? 1 : 0) - t.caca) * (1 - Math.exp(-(caca ? TERROR.cacaEntra : TERROR.cacaSai) * dt))
  const m = t.medo, c = t.caca
  passoAgarrao(t, modo, agora, dt)
  if (t.ag?.cortou) return // o silêncio depois da tela fechar: nada toca até o modo acabar
  if (m < 0.004 && !caca && !modo) { pararTerror(); return } // acabou o medo: desliga tudo (liga de novo quando ela voltar)
  const cfg = getSettings()
  para(t.g.gain, TERROR.nivel * (cfg.volume / 100) * (cfg.musica / 100), agora, 0.05)
  para(t.chao.gain, TERROR.chao * (0.3 * Math.sqrt(m) + 0.7 * m), agora) // de longe, quase nada
  para(t.chaoF.frequency, 90 + 520 * m * m + 400 * c, agora)
  const k = Math.max(0, (m - TERROR.cordasDe) / (1 - TERROR.cordasDe))
  para(t.cordas.gain, TERROR.cordas * (k * k + 0.6 * c), agora)
  para(t.treme.frequency, 3 + 9 * k + 4 * c, agora); para(t.tremeG.gain, 0.2 + 0.25 * k, agora)
  for (const o of t.cordasOsc) para(o.detune, TERROR.sobeTom * (k * 0.7 + c * 0.3), agora, 0.6)
  // o coração: lub-dub, mais depressa e mais forte com o medo (na caça, o motor toma o lugar dele)
  if (m > TERROR.coracaoDe && agora >= t.batida) {
    const f = TERROR.coracao * (0.35 + 0.65 * m) * (1 - 0.6 * c), q = Math.max(agora, t.batida) + 0.03
    golpe(t, q, 62, f, 0.16); golpe(t, q + 0.17, 50, f * 0.7, 0.14)
    t.batida = q + 60 / (TERROR.bpm[0] + (TERROR.bpm[1] - TERROR.bpm[0]) * m * m)
  }
  // o motor da caça: colcheias graves; a primeira de cada quatro mais forte, com o estalo
  if (c > 0.25 && agora >= t.golpe) {
    const q = Math.max(agora, t.golpe) + 0.02, forte = t.n % 4 === 0
    golpe(t, q, forte ? 82.4 : t.n % 4 === 2 ? 58.3 : 55, TERROR.motor * c * (forte ? 1 : 0.6), 0.13, 500)
    if (forte) estalo(t, q, 0.1 * c)
    t.n++; t.golpe = q + 30 / TERROR.motorBpm
  } else if (c <= 0.25) t.n = 0
}

/** Desliga a música de terror (saiu do jogo, ou o medo acabou). */
export function pararTerror() {
  if (!T) return
  const t = T, agora = t.s.ctx.currentTime
  T = null
  if (t.ag) desmontarAgarrao(t.ag, agora, true)
  t.g.gain.cancelScheduledValues(agora); t.g.gain.setTargetAtTime(0, agora, 0.15)
  t.nos.forEach((x) => x.stop(agora + 1))
  setTimeout(() => t.g.disconnect(), 1200)
}

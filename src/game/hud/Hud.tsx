// O HUD (o conceito C, docs/jogo.md; do laboratório: reference/lab/06-hud.js, dh-vg, dh-kb, dh-wg):
//   embaixo à esquerda, o anel da vida (em %, a linha do ECG e o estado: bem, cuidado, perigo) com o fôlego por dentro,
//   e o selo dos kits (zerado, o anel do tempo até o próximo); embaixo à direita, o mostrador da arma (a silhueta, o
//   anel do calor da pistola, as 4 balas da escopeta ou a energia da Proteluz; a secundária em cima: a do Q, ou a granada
//   de luz com a Proteluz na mão; ao lado, o medidor azul da energia espectral, em %) e o nome; no meio, com a Proteluz mirando, a mira circular da carga; no meio, a roda de armas (a rodinha do mouse, do laboratório) enquanto está aberta;
//   em cima, as barras de vida do chefe (quando tem).
// Leve: o desenho é feito uma vez; a cada quadro o jogo chama atualizar() e só muda no documento o que mudou.
// Fica para depois: as legendas (quando houver falas) e os avisos de controle.
import { useEffect, useRef, type MutableRefObject } from 'react'
import { ARMAS, NA_RODA, type NaMao } from '../player/arma'
import { AGENTE, KITS } from '../player/numeros'
import { danoDaLuz, forcaDaCarga } from '../weapons/luz'
import { GRANADA, LUZ, MUNICAO } from '../weapons/numeros'

import './hud.css'

/** O que o jogo conta ao HUD a cada quadro (um objeto só, reaproveitado). */
export interface EstadoHud {
  vida: number // 0..1
  folego: number; folegoTravado: boolean // 0..1
  kits: number; novoKit: number // s até o próximo kit (com 0)
  arma: NaMao | null; secundaria: NaMao | 'granada' | null // a da mão e a do Q (com a Proteluz na mão, a granada de luz)
  roda: boolean; aponta: number; ponteiro: number | null // a roda de armas: aberta, a fatia apontada (−1 nenhuma) e o ângulo
  calor: number; travada: number // a pistola: 0..1 e s que ainda fica travada
  balas: number; reserva: number; recarregando: boolean // a escopeta: no cano, os cartuchos de Demantino fora dele
  espectral: number // a energia espectral (até MUNICAO.espectral.max)
  carga: number // o tiro carregado da Proteluz: 0..1 (a carga cheia, LUZ.maximo); −1 = não está carregando
  mira: boolean // mirando (ou carregando): com a Proteluz na mão, a mira circular que enche com a carga
  calmo: boolean // explorando, sem nada acontecendo: o HUD some (a tela limpa dá mais medo)
  // contadores (o HUD acende quando mudam): os acertos da bala; o último que decidiu (estourou ou deixou fraco); as
  // esquivas perfeitas
  acerto: number; decisivo: number; perfeita: number
  parry: number // os parries perfeitos da Proteluz
}
/** s que o HUD ainda fica na tela depois de mirar, atirar, recarregar, levar um golpe, curar ou trocar de arma. */
export const HUD_FICA = 4
export const novoEstadoHud = (): EstadoHud => ({ calmo: false, acerto: 0, decisivo: 0, perfeita: 0, parry: 0, vida: 1, folego: 1, folegoTravado: false, kits: 0, novoKit: 0, arma: null, secundaria: null, roda: false, aponta: -1, ponteiro: null, calor: 0, travada: 0, balas: 0, reserva: 0, recarregando: false, espectral: 0, carga: -1, mira: false })

/** O chefe em cima: o nome e cada barra de vida (0..1, da esquerda; a da direita esvazia primeiro). */
export interface ChefeHud { nome: string; barras: number[] }

// as silhuetas (as do conceito C): a cor de dentro vem de --cut
const SILHUETA: Record<NaMao | 'kit' | 'granada', string> = {
  pistola: '<path d="M6 21 H47 L52 24 V30 H6 Z"/><path d="M10 30 H30 L28 35 H23 L20 52 H9 L12 35 Z"/><path d="M23 35 Q23 41 29 41 L31 35" fill="none" stroke-width="2.6"/><circle cx="56.5" cy="27" r="5" fill="none" stroke-width="2.6"/><path d="M14 25 H38 M14 27.5 H30" style="stroke:var(--cut)" stroke-width="1.2"/>',
  escopeta: '<path d="M2 37 L15 30 H21 V40 H14 L5 47 Z"/><path d="M20 28 H31 V40 H20 Z"/><rect x="31" y="27" width="31" height="4"/><rect x="31" y="32" width="31" height="4"/><path d="M35 36 H50 V40 H35 Z"/><path d="M24 40 Q24 45 29 45" fill="none" stroke-width="2.4"/><path d="M22 31 H29 M22 34 H27" style="stroke:var(--cut)" stroke-width="1.2"/>',
  besta: '<path d="M4 30 H18 V36 H10 L4 40 Z"/><rect x="18" y="30" width="40" height="5"/><path d="M48 32 Q40 18 28 14" fill="none" stroke-width="3"/><path d="M48 33 Q40 47 28 51" fill="none" stroke-width="3"/><path d="M28 14 L24 32.5 L28 51" fill="none" stroke-width="1.6"/><path d="M20 36 L18 46 H24 L25 36 Z"/><path d="M26 32.5 H60" style="stroke:var(--cut)" stroke-width="1.2"/>',
  // a Proteluz: o bracelete visto de lado, com a gema; a granada de luz: a bola com o brilho saindo
  proteluz: '<path d="M8 25 Q32 12 56 25 V39 Q32 52 8 39 Z"/><path d="M13 29.5 Q32 19 51 29.5" fill="none" style="stroke:var(--cut)" stroke-width="1.8"/><circle cx="32" cy="38" r="6.5" style="fill:var(--cut)"/><circle cx="32" cy="38" r="3.6"/>',
  granada: '<circle cx="32" cy="37" r="15"/><path d="M32 20 V11 M22.5 14 L26 21.5 M41.5 14 L38 21.5" fill="none" stroke-width="2.6"/><circle cx="32" cy="37" r="7" style="fill:var(--cut)"/><circle cx="32" cy="37" r="3.6"/>',
  kit: '<rect x="12" y="19" width="40" height="31" rx="4"/><path d="M25 19 V13 H39 V19" fill="none" stroke-width="2.6"/><path d="M32 26 V43 M23.5 34.5 H40.5" style="stroke:var(--cut)" stroke-width="5"/>',
}
const svg = (k: NaMao | 'kit' | 'granada') => `<svg viewBox="0 0 64 64" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${SILHUETA[k]}</svg>`
const NOME = { ...Object.fromEntries(ARMAS), proteluz: 'Proteluz' } as Record<NaMao, string>
const ENERGIA = MUNICAO.espectral.max

// os anéis: 3/4 de volta (começa embaixo à esquerda)
const C_ENERGIA = 2 * Math.PI * 40, C_VIDA = 2 * Math.PI * 84, C_FOLEGO = 2 * Math.PI * 69, C_ARMA = 2 * Math.PI * 86, C_KIT = 2 * Math.PI * 36
// a mira circular da Proteluz: a volta inteira é a carga cheia; o risco marca onde ela já sai (LUZ.minimo)
const C_MIRA = 2 * Math.PI * 15, PRONTA = LUZ.minimo / LUZ.maximo
const arco = (C: number, f: number) => `${C * 0.75 * f} ${C}`
const BALAS = MUNICAO.escopeta.balas, VAO = 10 // a escopeta: o anel em 4 pedaços
const pedaco = (C_ARMA * 0.75 - VAO * (BALAS - 1)) / BALAS
/** os n primeiros pedaços cheios (o resto vazio) */
const pedacos = (n: number) => (n <= 0 ? `0 ${C_ARMA}` : Array.from({ length: n }, (_, i) => (i < n - 1 ? `${pedaco} ${VAO}` : `${pedaco} ${C_ARMA}`)).join(' '))

// a roda de armas (do laboratório, dh-wheel): quatro fatias (em cima, à direita, embaixo, à esquerda: NA_RODA), cada uma
// com a silhueta e, por cima, o arco do que ela tem (o calor da pistola, as balas da escopeta, a energia da Proteluz, os kits)
const R_ARCO = 92
function fatias() {
  const P = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`
  const fatia = (a0: number, a1: number, r0: number, r1: number) => `M${P(a0, r1)} A${r1} ${r1} 0 0 1 ${P(a1, r1)} L${P(a1, r0)} A${r0} ${r0} 0 0 0 ${P(a0, r0)} Z`
  return NA_RODA.map((k, i) => {
    const c = -Math.PI / 2 + (i * Math.PI) / 2, g = 0.035, ix = Math.cos(c) * 62, iy = Math.sin(c) * 62
    const a0 = c - Math.PI / 4 + g + 0.04, len = (Math.PI / 2 - 2 * g - 0.08) * R_ARCO
    const off = (-R_ARCO * (((a0 % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI))).toFixed(1) // o arco começa na ponta da fatia
    return `<g class="sec" data-len="${len.toFixed(1)}"><path class="bg" d="${fatia(c - Math.PI / 4 + g, c + Math.PI / 4 - g, 37, 97)}"/>` +
      `<circle class="gt" r="${R_ARCO}" style="stroke-dasharray:${len.toFixed(1)} 999;stroke-dashoffset:${off}"/><circle class="ga" r="${R_ARCO}" style="stroke-dasharray:0 999;stroke-dashoffset:${off}"/>` +
      `<svg class="ic" x="${(ix - 18).toFixed(1)}" y="${(iy - 18).toFixed(1)}" width="36" height="36" viewBox="0 0 64 64" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">${SILHUETA[k]}</svg></g>`
  }).join('')
}

const DESENHO = `
<div class="hud-vida"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="bk" cx="100" cy="100" r="97"/><circle class="tr" cx="100" cy="100" r="84" style="stroke-dasharray:${arco(C_VIDA, 1)}"/><circle class="fl" cx="100" cy="100" r="84"/><circle class="str" cx="100" cy="100" r="69" style="stroke-dasharray:${arco(C_FOLEGO, 1)}"/><circle class="sfl" cx="100" cy="100" r="69"/><polyline class="ecg" points="50,112 72,112 80,94 90,134 100,98 108,112 150,112"/></svg><b></b><span></span></div>
<div class="hud-kit"><div class="selo"><svg class="rg" viewBox="0 0 80 80" aria-hidden="true"><circle class="fl" cx="40" cy="40" r="36"/></svg>${svg('kit')}</div><b></b><span></span></div>
<div class="hud-arma"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="bk" cx="100" cy="100" r="97"/><circle class="tr" cx="100" cy="100" r="86"/><circle class="fl" cx="100" cy="100" r="86"/><circle class="in" cx="100" cy="100" r="68"/></svg><div class="ic"></div><em></em>
  <div class="sat s1"><div class="ic"></div><i>Q</i></div>
  <div class="sat energia"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tr" cx="50" cy="50" r="40"/><circle class="fl" cx="50" cy="50" r="40"/></svg><b></b></div></div>
<div class="hud-nome"></div>
<div class="hud-mira"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="tr" cx="20" cy="20" r="15"/><circle class="fl" cx="20" cy="20" r="15"/><line class="pr" x1="20" y1="2" x2="20" y2="8" transform="rotate(${(PRONTA * 360).toFixed(1)} 20 20)"/></svg></div>
<div class="hud-acerto"><i></i><i></i><i></i><i></i></div>
<div class="hud-perfeita">esquiva perfeita</div>
<div class="hud-perfeita hud-parry">parry perfeito</div>
<div class="hud-roda"><svg viewBox="-100 -100 200 200" aria-hidden="true">${fatias()}<circle class="meio" r="33"/><circle class="meior" r="30"/><circle class="ptr" r="3" cx="0" cy="-26" opacity="0"/></svg><div class="lbl"><b></b><span></span><em></em></div></div>`

/** Acende de novo a animação de um elemento (tira a classe, força o desenho, põe de volta). */
function reacender(el: HTMLElement, classe: string, sim = true) {
  el.classList.remove(classe); void el.offsetWidth
  if (sim) el.classList.add(classe)
}

/** O HUD por cima da cena. `painel` recebe a função que o jogo chama a cada quadro. */
export function Hud({ painel }: { painel: MutableRefObject<((e: EstadoHud) => void) | null> }) {
  const raiz = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const r = raiz.current!
    r.innerHTML = DESENHO
    const q = <T extends Element = HTMLElement>(s: string) => r.querySelector(s) as T
    const el = {
      vida: q('.hud-vida'), vfl: q<SVGElement>('.hud-vida .fl'), vsf: q<SVGElement>('.hud-vida .sfl'), vst: q<SVGElement>('.hud-vida .str'), vb: q('.hud-vida b'), vs: q('.hud-vida span'),
      kit: q('.hud-kit'), kb: q('.hud-kit b'), ks: q('.hud-kit span'), kfl: q<SVGElement>('.hud-kit .rg .fl'),
      arma: q('.hud-arma'), atr: q<SVGElement>('.hud-arma .tr'), afl: q<SVGElement>('.hud-arma .fl'), aic: q('.hud-arma > .ic'), aem: q('.hud-arma > em'),
      sats: [q('.hud-arma .s1 .ic')], energia: q('.hud-arma .energia'), efl: q<SVGElement>('.hud-arma .energia .fl'), eb: q('.hud-arma .energia b'), roda: q('.hud-roda'), rsec: [...r.querySelectorAll<SVGGElement>('.hud-roda .sec')], rga: [...r.querySelectorAll<SVGCircleElement>('.hud-roda .ga')], rptr: q<SVGCircleElement>('.hud-roda .ptr'), rb: q('.hud-roda .lbl b'), rs: q('.hud-roda .lbl span'), re: q('.hud-roda .lbl em'), nome: q('.hud-nome'), mira: q('.hud-mira'), mfl: q<SVGElement>('.hud-mira .fl'), acerto: q('.hud-acerto'), perfeita: q('.hud-perfeita:not(.hud-parry)'), parry: q('.hud-parry'),
    }
    const visto: Record<string, unknown> = {} // só mexe no documento quando muda
    const muda = <T,>(k: string, v: T, f: (v: T) => void) => { if (visto[k] !== v) { visto[k] = v; f(v) } }
    /** A roda de armas: aberta, a fatia apontada, a da mão e a do Q, os arcos e o texto do meio (só enquanto está aberta). */
    const roda = (e: EstadoHud) => {
      muda('ro', e.roda, (v) => el.roda.classList.toggle('on', v))
      if (!e.roda) return
      const kitOk = e.kits > 0 && e.vida < 0.999, energia = Math.min(1, e.espectral / ENERGIA)
      const k = e.aponta >= 0 ? NA_RODA[e.aponta] : e.arma
      NA_RODA.forEach((kk, j) => {
        const f = kk === 'kit' ? Math.min(1, e.kits / KITS.max) : kk === 'pistola' ? e.calor : kk === 'escopeta' ? e.balas / BALAS : energia
        const quente = kk === 'pistola' && e.travada > 0
        muda('rs' + j, `${j === e.aponta}|${kk === e.arma}|${kk === e.secundaria}|${kk === 'kit' && !kitOk}|${Math.round(f * 100)}|${quente}`, () => {
          const g = el.rsec[j], ga = el.rga[j]
          g.classList.toggle('hov', j === e.aponta); g.classList.toggle('cur', kk === e.arma); g.classList.toggle('seg', kk === e.secundaria); g.classList.toggle('off', kk === 'kit' && !kitOk)
          ga.style.strokeDasharray = `${(Number(g.dataset.len) * f).toFixed(1)} 999`; ga.style.opacity = f < 0.01 ? '0' : ''
          ga.classList.toggle('hot', quente); ga.classList.toggle('kit', kk === 'kit'); ga.classList.toggle('luz', kk === 'proteluz')
        })
      })
      muda('rp', e.ponteiro === null ? null : Math.round(e.ponteiro * 50), () => {
        const a = e.ponteiro ?? 0
        el.rptr.setAttribute('cx', (Math.cos(a) * 26).toFixed(1)); el.rptr.setAttribute('cy', (Math.sin(a) * 26).toFixed(1)); el.rptr.setAttribute('opacity', e.ponteiro === null ? '0' : '1')
      })
      // o meio: o nome, como ela está e o que a escolha faz
      let sub = '', ok = false, nota = ''
      if (k === 'kit') { sub = e.kits <= 0 ? 'sem kits' : `${e.kits} ${e.kits === 1 ? 'kit' : 'kits'} · ${kitOk ? `+${Math.round((AGENTE.kit / AGENTE.vida) * 100)}% de vida` : 'vida cheia'}`; ok = kitOk }
      else if (k === 'pistola') sub = e.travada > 0 ? `superaquecida · ${Math.ceil(e.travada)} s` : `sobrecarga ${Math.round(e.calor * 100)}%`
      else if (k === 'escopeta') sub = `${e.balas} / ${BALAS} balas · reserva ${e.reserva}`
      else if (k === 'proteluz') sub = `energia ${Math.floor(e.espectral)} / ${ENERGIA}`
      if (k && k !== 'kit') nota = k === e.arma ? 'na mão' : k === 'proteluz' ? 'Q: a granada de luz' : e.arma === 'proteluz' ? 'volta o par de antes' : k === e.secundaria ? 'a do Q' : 'troca a do Q'
      muda('rl', `${k}|${sub}|${ok}|${nota}`, () => {
        el.rb.textContent = k === 'kit' ? 'Kit médico' : k ? NOME[k] : ''
        el.rs.textContent = sub; el.rs.className = ok ? 'ok' : ''; el.re.textContent = nota
      })
    }
    painel.current = (e) => {
      muda('cm', e.calmo, (v) => r.classList.toggle('calmo', v))
      // o marcador de acerto no meio da tela (forte quando o tiro decidiu) e o aviso da esquiva perfeita
      muda('ac', e.acerto, (v) => { if (v) { el.acerto.classList.toggle('forte', e.decisivo === v); reacender(el.acerto, 'on') } })
      muda('pf', e.perfeita, (v) => { if (v) reacender(el.perfeita, 'on') })
      muda('pr', e.parry, (v) => { if (v) reacender(el.parry, 'on') })
      // a vida: o anel, o número e o estado
      const f = Math.max(0, Math.min(1, e.vida)), st = f > 0.6 ? 0 : f > 0.3 ? 1 : 2
      muda('vf', Math.round(f * 500), () => { el.vfl.style.strokeDasharray = arco(C_VIDA, f); el.vfl.style.opacity = f < 0.003 ? '0' : '1' })
      muda('vp', Math.ceil(f * 100), (v) => (el.vb.textContent = v + '%'))
      muda('vs', st, (v) => { el.vs.textContent = ['bem', 'cuidado', 'perigo'][v]; el.vida.classList.toggle('cuidado', v === 1); el.vida.classList.toggle('perigo', v === 2) })
      // o fôlego: só aparece quando não está cheio
      const sf = Math.max(0, Math.min(1, e.folego))
      muda('sf', Math.round(sf * 200), () => { el.vsf.style.strokeDasharray = arco(C_FOLEGO, sf); el.vsf.style.opacity = el.vst.style.opacity = sf > 0.995 && !e.folegoTravado ? '0' : '1' })
      muda('st', e.folegoTravado, (v) => el.vida.classList.toggle('travado', v))
      // os kits: quantos; zerado, o anel do próximo
      const nenhum = e.kits <= 0
      muda('kn', nenhum, (v) => el.kit.classList.toggle('nenhum', v))
      muda('kc', e.kits, (v) => (el.kb.textContent = '×' + v))
      const falta = Math.max(0, Math.ceil(e.novoKit))
      muda('ks', nenhum ? `novo em ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, '0')}` : 'F · curar', (v) => (el.ks.textContent = v))
      muda('kr', nenhum ? Math.round((1 - e.novoKit / KITS.novo) * 200) : -1, (v) => (el.kfl.style.strokeDasharray = v < 0 ? `0 ${C_KIT}` : `${(C_KIT * v) / 200} ${C_KIT}`))
      // a arma: a silhueta, as outras em volta (a de cima é a próxima do Q), o anel, a linha e o nome
      muda('ak', e.arma, (a) => {
        el.arma.classList.toggle('magia', a === 'proteluz')
        el.aic.innerHTML = a ? svg(a) : ''
        el.atr.style.strokeDasharray = a === 'escopeta' ? pedacos(BALAS) : a ? arco(C_ARMA, 1) : `0 ${C_ARMA}`
      })
      muda('a2', e.secundaria, (a) => (el.sats[0].innerHTML = a ? svg(a) : '')) // a do Q
      muda('a2f', e.secundaria === 'granada' && e.espectral < GRANADA.custo, (v) => el.sats[0].parentElement!.classList.toggle('off', v)) // sem energia para a granada: apagada
      // a energia espectral: o medidor azul ao lado, em %
      const en = Math.max(0, Math.min(1, e.espectral / ENERGIA))
      muda('en', Math.round(en * 100), (v) => { el.efl.style.strokeDasharray = `${(C_ENERGIA * v) / 100} ${C_ENERGIA}`; el.eb.textContent = v + '%'; el.energia.classList.toggle('vazia', v < 1) })
      roda(e)
      // a mira circular (a Proteluz na mão, mirando ou carregando): enche com a carga; pronta, acende
      const mc = e.mira && e.arma === 'proteluz', cg = Math.max(0, e.carga)
      muda('mi', mc, (v) => el.mira.classList.toggle('on', v))
      muda('mc', Math.round(cg * 100), (v) => { el.mfl.style.strokeDasharray = `${(C_MIRA * v) / 100} ${C_MIRA}`; el.mira.classList.toggle('pronta', v / 100 >= PRONTA) })
      let anel = '', linha = '', sub = '', quente = false, morno = false
      if (e.arma === 'pistola') {
        quente = e.travada > 0; morno = !quente && e.calor >= 0.7
        anel = arco(C_ARMA, e.calor); linha = quente ? `trava ${Math.ceil(e.travada)} s` : `${Math.round(e.calor * 100)}%`; sub = quente ? 'superaquecida' : 'sobrecarga'
      } else if (e.arma === 'escopeta') {
        // o cano e, depois da barra, a reserva (como no Resident Evil); sem reserva, avisa
        anel = pedacos(e.balas); linha = e.recarregando ? 'recarregando' : `${e.balas} / ${e.reserva}`
        sub = e.recarregando ? 'clique: atirar já' : e.reserva <= 0 ? (e.balas > 0 ? 'última carga' : 'sem cartuchos') : e.balas < BALAS ? 'R · recarregar' : 'cano / reserva'
        morno = e.recarregando; quente = e.reserva <= 0 && e.balas === 0
      } else if (e.arma === 'proteluz' && e.carga >= 0) { // carregando o tiro: o anel é a carga; pronta, o dano que sai
        const k = forcaDaCarga(e.carga * LUZ.maximo)
        anel = arco(C_ARMA, e.carga); morno = k >= 0
        linha = k < 0 ? 'carregando' : `${Math.round(danoDaLuz(k))} + ${LUZ.area}`; sub = k < 0 ? 'segure' : 'solte: dispara' // (cheia, sai sozinha)
      } else if (e.arma === 'proteluz') { // o anel é a energia espectral (as magias gastam)
        anel = arco(C_ARMA, en); linha = `${Math.floor(e.espectral)} / ${ENERGIA}`; sub = 'energia espectral'
      } else anel = `0 ${C_ARMA}` // nada na mão (o jogo sempre tem uma)
      muda('ar', anel, (v) => (el.afl.style.strokeDasharray = v))
      el.arma.classList.toggle('quente', quente && Math.sin(performance.now() / 70) > -0.3) // pisca travada
      muda('am', morno, (v) => el.arma.classList.toggle('morno', v))
      muda('al', linha, (v) => (el.aem.textContent = v))
      muda('an', `${e.arma}|${sub}|${quente}`, () => {
        el.nome.textContent = e.arma ? NOME[e.arma] : ''
        const s = document.createElement('small'); s.textContent = sub; if (quente) s.className = 'quente'; el.nome.append(s)
      })
    }
    return () => { painel.current = null }
  }, [painel])
  return <div className="hud" ref={raiz} />
}

/** As barras do chefe, em cima (o React refaz só quando o roteiro conta que a vida dele mudou). A barra que está
 *  sendo gasta (a última com vida) ganha o contorno. */
export function BarrasDoChefe({ chefe }: { chefe: ChefeHud }) {
  return (
    <div className="hud-chefe">
      <b>{chefe.nome}</b>
      <div className="barras">{chefe.barras.map((f, i) => <div key={i} className={f > 0 && !(chefe.barras[i + 1] > 0) ? 'barra atual' : 'barra'}><i style={{ transform: `scaleX(${f})` }} /></div>)}</div>
    </div>
  )
}

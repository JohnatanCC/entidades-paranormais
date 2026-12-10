// A granada de luz da Proteluz (10/dez; docs/jogo.md): o Q com ela na mão. Sai da mão para onde a câmera mira, um pouco
// para cima, e cai pesada (é para usar de perto); no chão quica e rola até parar, e o pavio corre: explode GRANADA.espera s
// depois de cair, ou na hora ao tocar um inimigo, com o dano em área (a explosão é a do tiro carregado, maior: luz.ts).
// Pisca cada vez mais rápido até explodir. Quem decide o gasto é o Testar. A dois, a do outro aparece só como imagem
// (sem alvos e sem pavio): ela explode aqui quando chega a mensagem dele (estourarGranada).
// Leve: todas as granadas são uma malha só (cópias de uma esfera facetada), num estoque fixo.
import * as THREE from 'three'
import { aplicarBrilho } from '../../render/brilho'
import { multiplicadorDano } from '../tempo'
import { tetoEm, type Mundo } from '../world/colisao'
import { bateNoMundo, dentro, type Alvejavel } from './bala'
import type { Impactos } from './impacto'
import { explodirLuz, type Luzes } from './luz'
import { BALA, GRANADA, LUZ } from './numeros'

const MAX = 6
/** caiu = já tocou o chão (o pavio corre: t desde então); vida = s desde que saiu; id = para a dois saber qual estourou */
interface Granada { viva: boolean; p: THREE.Vector3; v: THREE.Vector3; caiu: boolean; t: number; vida: number; id: number; gira: number }
export interface Granadas { malha: THREE.InstancedMesh; g: Granada[]; proximo: number }

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
const COR = new THREE.Color(LUZ.cor), BRANCO = new THREE.Color('#ffffff')
export function novasGranadas(): Granadas {
  const malha = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), aplicarBrilho(new THREE.MeshBasicMaterial({ fog: false })), MAX)
  malha.frustumCulled = false; malha.visible = false; malha.name = 'granadas'
  for (let i = 0; i < MAX; i++) { malha.setMatrixAt(i, ZERO); malha.setColorAt(i, COR) }
  return { malha, proximo: 1, g: Array.from({ length: MAX }, () => ({ viva: false, p: new THREE.Vector3(), v: new THREE.Vector3(), caiu: false, t: 0, vida: 0, id: 0, gira: 0 })) }
}

const _d = new THREE.Vector3()
/** Joga uma granada de `de` (a mão) na direção de `para` (o ponto mirado); id = o da mensagem (a do outro jogador).
 *  Devolve o id e a velocidade (para mandar ao outro). */
export function jogarGranada(G: Granadas, de: THREE.Vector3, para: THREE.Vector3, id = 0): { id: number; v: THREE.Vector3 } {
  const g = G.g.find((x) => !x.viva) ?? G.g[0]
  _d.subVectors(para, de); _d.y = Math.max(_d.y, -0.2 * Math.hypot(_d.x, _d.z)); _d.normalize() // (mirando o chão aos pés, ainda vai para a frente)
  g.viva = true; g.caiu = false; g.t = 0; g.vida = 0; g.gira = 0; g.id = id || G.proximo++
  g.p.copy(de); g.v.copy(_d).multiplyScalar(GRANADA.vel); g.v.y += GRANADA.sobe
  return { id: g.id, v: g.v }
}
/** A do outro jogador, com a velocidade que ele mandou. */
export function granadaDoOutro(G: Granadas, de: THREE.Vector3, v: THREE.Vector3, id: number) {
  const g = G.g.find((x) => !x.viva) ?? G.g[0]
  g.viva = true; g.caiu = false; g.t = 0; g.vida = 0; g.gira = 0; g.id = id; g.p.copy(de); g.v.copy(v)
}

const _p = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color()
const CIMA = new THREE.Vector3(0, 1, 0)

/** Explode a granada g aqui (a imagem e, com alvos, o dano). */
function explodir(g: Granada, L: Luzes, alvos: Alvejavel[] | null, I: Impactos, aoExplodir?: (p: THREE.Vector3, id: number, pegou: number, decidiu: boolean) => void) {
  g.viva = false
  const r = explodirLuz(L, g.p, CIMA, alvos, I, GRANADA.dano * multiplicadorDano(), GRANADA.raio, GRANADA.explosao)
  aoExplodir?.(g.p, g.id, r.pegou, r.decidiu)
}

/** A do outro jogador explodiu lá: explode aqui (onde ela estiver; a posição dele manda). */
export function estourarGranada(G: Granadas, id: number, p: THREE.Vector3, L: Luzes, I: Impactos, aoExplodir?: (p: THREE.Vector3) => void) {
  const g = G.g.find((x) => x.viva && x.id === id)
  if (!g) return
  g.p.copy(p); explodir(g, L, null, I); aoExplodir?.(g.p)
}

/** Um quadro: voam pesadas, quicam no chão e nas paredes e o pavio corre. local = as minhas (com alvos e pavio; as do outro
 *  só voam, e somem sozinhas em GRANADA.vida s se a mensagem não chegar). aoQuicar: onde e com que força (m/s). */
export function passoGranadas(G: Granadas, dt: number, m: Mundo, alvos: Alvejavel[] | null, L: Luzes, I: Impactos,
  aoQuicar?: (p: THREE.Vector3, forca: number) => void, aoExplodir?: (p: THREE.Vector3, id: number, pegou: number, decidiu: boolean) => void) {
  let algo = false
  G.g.forEach((g, i) => {
    if (g.viva) {
      g.vida += dt
      g.v.y -= GRANADA.peso * dt
      const passos = Math.max(1, Math.ceil((g.v.length() * dt) / BALA.passo))
      for (let k = 0; k < passos && g.viva; k++) {
        _p.copy(g.p).addScaledVector(g.v, dt / passos)
        // tocou um inimigo: explode na hora
        if (alvos?.some((a) => dentro(a, _p))) { g.p.copy(_p); explodir(g, L, alvos, I, aoExplodir); break }
        // o mundo, pelo ponto de baixo dela (parada no chão, ela encosta nele em vez de cair e quicar de novo); o teto, pelo
        // de cima (senão ela entra nele antes de bater)
        const teto = g.v.y > 0 ? tetoEm(m, _p.x, _p.z, _p.y - 0.3) : null
        if ((teto !== null && _p.y + GRANADA.tam >= teto && _n.set(0, -1, 0)) || bateNoMundo(m, _b.set(_p.x, _p.y - GRANADA.tam, _p.z), _n)) {
          // o quique: a parte da velocidade contra a superfície volta (pouca: é pesada); a que desliza perde no atrito
          const vn = g.v.dot(_n)
          if (vn < 0) {
            g.v.addScaledVector(_n, -vn) // só o deslize
            g.v.multiplyScalar(_n.y > 0.5 ? GRANADA.atrito : GRANADA.atritoParede)
            g.v.addScaledVector(_n, -vn * GRANADA.quica)
            if (-vn > GRANADA.somQuique) aoQuicar?.(_p, -vn)
          }
          if (_n.y > 0.5) { // no chão: fica em cima dele (bateNoMundo pôs o ponto na superfície) e o pavio começa
            g.p.set(_p.x, _b.y + GRANADA.tam, _p.z)
            if (!g.caiu) { g.caiu = true; g.t = 0 }
            if (Math.abs(g.v.y) < GRANADA.para) g.v.y = 0
          }
          break // (este quadro para aqui: o resto do passo vai no próximo)
        }
        g.p.copy(_p)
      }
      if (g.viva) {
        if (g.caiu) g.t += dt
        g.gira += Math.hypot(g.v.x, g.v.z) * dt * 6
        if (alvos && ((g.caiu && g.t >= GRANADA.espera) || g.vida >= GRANADA.vida)) explodir(g, L, alvos, I, aoExplodir)
        else if (!alvos && g.vida >= GRANADA.vida) g.viva = false // a do outro sem mensagem: some
      }
    }
    if (g.viva) {
      // pisca: cada vez mais rápido até explodir (no ar, devagar)
      const falta = g.caiu ? Math.max(0, 1 - g.t / GRANADA.espera) : 1
      const P = GRANADA.pisca, pisca = Math.sin(g.vida * (P[0] + (P[1] - P[0]) * (1 - falta) ** 2)) > 0
      G.malha.setColorAt(i, pisca ? BRANCO : _c.copy(COR).multiplyScalar(0.7))
      G.malha.setMatrixAt(i, _m.compose(g.p, _q.setFromEuler(_e.set(g.gira, g.vida * 2, 0)), _s.setScalar(GRANADA.tam)))
      algo = true
    } else G.malha.setMatrixAt(i, ZERO)
  })
  G.malha.visible = algo
  if (algo) { G.malha.instanceMatrix.needsUpdate = true; G.malha.instanceColor!.needsUpdate = true }
}

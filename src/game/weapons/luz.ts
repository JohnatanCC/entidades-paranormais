// O tiro carregado da Proteluz (10/dez; docs/jogo.md): segurando o esquerdo com ela na mão, a luz junta na mão direita;
// soltando depois de LUZ.minimo s, sai uma bola de energia que voa reta para o ponto mirado e explode no que tocar (um
// inimigo, a parede, o chão): quem ela pegou leva o dano do tiro, e todos em volta (até LUZ.raio m, ele também) levam o
// da área. Segurando mais (até LUZ.maximo, quando sai sozinha), ela sai mais rápida, maior e mais forte. Quem decide a carga e o gasto é o
// Testar; aqui a bola, o voo, a explosão e o dano. A dois, a bola do outro aparece só como imagem (sem alvos).
// Leve: as bolas são duas malhas (o miolo e o halo, cópias de uma esfera) e as explosões outra, num estoque fixo.
import * as THREE from 'three'
import { aplicarBrilho } from '../../render/brilho'
import { multiplicadorDano } from '../tempo'
import type { Mundo } from '../world/colisao'
import { bateNoMundo, dentro, type Alvejavel } from './bala'
import { faiscas, marca, type Impactos } from './impacto'
import { BALA, LUZ } from './numeros'

/** A força do tiro (0..1) por quanto tempo segurou (s); −1: ainda não sai. */
export const forcaDaCarga = (t: number) => (t < LUZ.minimo ? -1 : Math.min(1, (t - LUZ.minimo) / (LUZ.maximo - LUZ.minimo)))
/** O dano do tiro (sem a área) pela força. */
export const danoDaLuz = (k: number) => LUZ.dano + (LUZ.danoMax - LUZ.dano) * k

const MAX = 8, MAX_EXP = 8
interface Bola { viva: boolean; p: THREE.Vector3; v: THREE.Vector3; k: number; dist: number }
interface Explosao { t: number; p: THREE.Vector3; tam: number }
export interface Luzes { grupo: THREE.Group; miolo: THREE.InstancedMesh; halo: THREE.InstancedMesh; exps: THREE.InstancedMesh; b: Bola[]; e: Explosao[]; pe: number }

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
const COR = new THREE.Color(LUZ.cor), BRANCO = new THREE.Color('#e8fbff')
export function novasLuzes(): Luzes {
  const grupo = new THREE.Group(); grupo.name = 'luzes'
  const esfera = new THREE.IcosahedronGeometry(1, 1) // facetada, no estilo dos blocos
  const aditivo = () => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  const miolo = new THREE.InstancedMesh(esfera, aplicarBrilho(new THREE.MeshBasicMaterial({ color: BRANCO, fog: false })), MAX)
  const halo = new THREE.InstancedMesh(esfera, (() => { const m = aditivo(); m.color.copy(COR).multiplyScalar(0.55); return m })(), MAX)
  const exps = new THREE.InstancedMesh(esfera, aditivo(), MAX_EXP)
  for (const im of [miolo, halo, exps]) { im.frustumCulled = false; im.visible = false; im.renderOrder = 6; for (let i = 0; i < im.count; i++) im.setMatrixAt(i, ZERO) }
  for (let i = 0; i < MAX_EXP; i++) exps.setColorAt(i, COR)
  grupo.add(halo, miolo, exps)
  return {
    grupo, miolo, halo, exps, pe: 0,
    b: Array.from({ length: MAX }, () => ({ viva: false, p: new THREE.Vector3(), v: new THREE.Vector3(), k: 0, dist: 0 })),
    e: Array.from({ length: MAX_EXP }, () => ({ t: 99, p: new THREE.Vector3(), tam: 1 })),
  }
}

const _d = new THREE.Vector3()
/** Uma bola sai de `de` (a mão) para `para` (o ponto mirado), com a força k (0..1). */
export function lancarLuz(L: Luzes, de: THREE.Vector3, para: THREE.Vector3, k: number) {
  const b = L.b.find((x) => !x.viva) ?? L.b[0]
  _d.subVectors(para, de).normalize()
  b.viva = true; b.k = k; b.dist = 0; b.p.copy(de); b.v.copy(_d).multiplyScalar(LUZ.vel + (LUZ.velMax - LUZ.vel) * k * k) // a curva: a carga cheia dispara
}

const tamDe = (k: number) => LUZ.tam + (LUZ.tamMax - LUZ.tam) * k
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _cor = new THREE.Color()

/** Uma explosão de luz em p (o tiro carregado e a granada, weapons/granada.ts): a imagem (tam = o tamanho, 1 = o do tiro)
 *  e, com alvos, o dano em todos até raio m (cada dono uma vez só). n = para onde saem as faíscas. Devolve quantos pegou e
 *  se decidiu algum (estourou, deixou fraco). */
export function explodirLuz(L: Luzes, p: THREE.Vector3, n: THREE.Vector3, alvos: Alvejavel[] | null, I: Impactos, dano: number, raio: number, tam: number): { pegou: number; decidiu: boolean } {
  const e = L.e[L.pe]; L.pe = (L.pe + 1) % MAX_EXP
  e.t = 0; e.tam = tam; e.p.copy(p)
  faiscas(I, p, n, LUZ.cor, Math.round(10 * tam))
  if (!alvos) return { pegou: 0, decidiu: false }
  let decidiu = false
  const pegos = new Set<object>()
  for (const a of [...alvos]) { // (uma cópia: quem estoura sai da lista no meio)
    const dono = a.dono ?? a
    if (pegos.has(dono)) continue
    // a distância até a caixa (o ponto da caixa mais perto da explosão)
    _c.set(Math.max(a.c.x - a.m.x, Math.min(a.c.x + a.m.x, p.x)), Math.max(a.c.y - a.m.y, Math.min(a.c.y + a.m.y, p.y)), Math.max(a.c.z - a.m.z, Math.min(a.c.z + a.m.z, p.z)))
    if (_c.distanceTo(p) > raio) continue
    pegos.add(dono)
    _d.subVectors(a.c, p); if (_d.lengthSq() < 1e-6) _d.copy(n).negate(); _d.normalize()
    if (a.acerta(dano, a.c.clone(), _d.clone())) decidiu = true
  }
  return { pegou: pegos.size, decidiu }
}

/** A bola do outro jogador explodiu lá (num inimigo, que aqui ela não vê): a mais perto daquele ponto explode aqui (só a
 *  imagem). Se ela já explodiu sozinha numa parede, nada. */
export function estourarLuz(L: Luzes, p: THREE.Vector3, I: Impactos): boolean {
  let melhor: Bola | null = null, d = 6
  for (const b of L.b) if (b.viva && b.p.distanceTo(p) < d) { d = b.p.distanceTo(p); melhor = b }
  if (!melhor) return false
  melhor.viva = false
  explodirLuz(L, p, _n.set(0, 1, 0), null, I, 0, 0, 0.8 + 0.4 * melhor.k)
  return true
}

/** Um quadro: as bolas voam em passos curtos e explodem na primeira coisa que encontram (sem alvos: a bola do outro
 *  jogador, só a imagem). aoExplodir: onde, se pegou um inimigo direto, quantos pegou e se o tiro decidiu (estourou, deixou fraco). */
export function passoLuzes(L: Luzes, dt: number, m: Mundo, alvos: Alvejavel[] | null, I: Impactos, aoExplodir?: (p: THREE.Vector3, acertou: boolean, pegou: number, decidiu: boolean) => void) {
  let algo = false
  const vale = multiplicadorDano()
  L.b.forEach((b, i) => {
    if (b.viva) {
      const total = b.v.length() * dt, passos = Math.max(1, Math.ceil(total / BALA.passo))
      _d.copy(b.v).normalize()
      for (let k = 0; k < passos && b.viva; k++) {
        _p.copy(b.p).addScaledVector(b.v, dt / passos)
        const alvo = alvos?.find((a) => dentro(a, _p))
        if (alvo) { // pegou direto: o dano do tiro e a área
          b.viva = false
          const direto = !!alvo.acerta(danoDaLuz(b.k) * vale, _p.clone(), _d.clone())
          const area = explodirLuz(L, _p, _n.copy(_d).negate(), alvos, I, LUZ.area * vale, LUZ.raio, 0.8 + 0.4 * b.k)
          aoExplodir?.(_p, true, Math.max(1, area.pegou), direto || area.decidiu)
          break
        }
        if (bateNoMundo(m, _p, _n)) { b.viva = false; marca(I, _p, _n); const r = explodirLuz(L, _p, _n, alvos, I, LUZ.area * vale, LUZ.raio, 0.8 + 0.4 * b.k); aoExplodir?.(_p, false, r.pegou, r.decidiu); break }
        b.p.copy(_p); b.dist += total / passos
        if (b.dist > BALA.alcance) b.viva = false
      }
    }
    // a bola: o miolo branco e o halo azul, que tremula
    const tam = tamDe(b.k)
    L.miolo.setMatrixAt(i, b.viva ? _m.compose(b.p, _q.identity(), _s.setScalar(tam * 0.55)) : ZERO)
    L.halo.setMatrixAt(i, b.viva ? _m.compose(b.p, _q.setFromAxisAngle(_n.set(0, 1, 0), b.dist * 3), _s.setScalar(tam * (1 + LUZ.halo * Math.sin(b.dist * 9)))) : ZERO)
    if (b.viva) algo = true
  })
  L.miolo.visible = L.halo.visible = algo
  if (algo) { L.miolo.instanceMatrix.needsUpdate = true; L.halo.instanceMatrix.needsUpdate = true }
  // as explosões: abrem depressa e apagam (aditivas: escurecer a cor é sumir)
  let viva = false
  const D = LUZ.explosao
  L.e.forEach((e, i) => {
    const vivaE = e.t < D.dura
    if (vivaE) {
      const u = e.t / D.dura, abre = 1 - (1 - u) ** 3
      L.exps.setMatrixAt(i, _m.compose(e.p, _q.identity(), _s.setScalar(0.2 + D.tam * e.tam * abre)))
      L.exps.setColorAt(i, _cor.copy(COR).multiplyScalar(D.forca * (1 - u) ** 2)) // fraca: aditiva, por cima de tudo, não pode estourar a tela
      e.t += dt; viva = true
    } else if (e.t < 99) { e.t = 99; L.exps.setMatrixAt(i, ZERO) }
  })
  L.exps.visible = viva
  if (viva) { L.exps.instanceMatrix.needsUpdate = true; L.exps.instanceColor!.needsUpdate = true }
}

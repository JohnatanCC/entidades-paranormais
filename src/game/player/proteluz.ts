// A Proteluz (10/dez; docs/jogo.md): o bracelete dourado em cada punho do agente, um objeto à parte do modelo
// (modelos/armas/proteluz.bbmodel), preso no antebraço. Segurando o X, a mão esquerda sobe na frente do rosto com o
// antebraço atravessado (a guarda); o parry perfeito solta a onda de luz: um anel no chão e uma bolha que abrem e somem,
// e a gema acende. Empunhada (a Proteluz na roda, 10/dez), a mão direita fica na frente, o punho fechado e reto com o
// antebraço, pronta para conjurar; a gema brilha mais e uma aura azul envolve o bracelete da direita. Quem decide o golpe, o dano e quem a onda empurra é o Testar; aqui só o corpo e o que se vê.
// Os números: PROTELUZ, em numeros.ts.
import * as THREE from 'three'
import { aplicarBrilho } from '../../render/brilho'
import { arma3d } from '../../render/objetos3d'
import { maoEm } from './arma'
import { alcancar } from './alcancar'
import type { Agente } from './modelo'
import { PROTELUZ } from './numeros'

/** pulsos = os dois braceletes (filhos dos antebraços); gema = o material das gemas (só deste agente); guarda = o quanto
 *  a guarda está erguida (0..1); conjura = o quanto a mão direita está pronta para conjurar (0..1); aura = o brilho azul
 *  em volta do bracelete da direita (empunhada) e t o relógio do pulso dele; reta = o giro da mão direita em repouso (reta
 *  com o antebraço); onda = o anel e a bolha, e s desde que a onda saiu (−1 = nenhuma). */
export interface Proteluz {
  pulsos: THREE.Object3D[]; gema: THREE.MeshBasicMaterial | null; guarda: number; conjura: number
  aura: THREE.Sprite; t: number; reta: THREE.Quaternion
  anel: THREE.Mesh; bolha: THREE.Mesh; onda: number
}

const COR = new THREE.Color('#ffd36a')
const Y = new THREE.Vector3(0, 1, 0)
// a aura: um degradê azul redondo, feito uma vez e dividido por todos (cada agente tem o material dele, pela opacidade)
let texAura: THREE.CanvasTexture | null = null
function texturaDaAura() {
  if (texAura) return texAura
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const g = cv.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(190,240,255,0.9)'); gr.addColorStop(0.3, 'rgba(110,200,255,0.55)'); gr.addColorStop(0.65, 'rgba(60,150,255,0.18)'); gr.addColorStop(1, 'rgba(40,120,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  return (texAura = new THREE.CanvasTexture(cv))
}

/** Monta os dois braceletes nos punhos (a.proteluz). */
export function montarProteluz(a: Agente): Proteluz {
  let gema: THREE.MeshBasicMaterial | null = null
  const pulsos = a.arms.map((b) => {
    const obj = arma3d('proteluz')
    // a gema acende sozinha: um material só deste agente, o mesmo nos dois pulsos
    const luz = obj.getObjectByName('#luz') as THREE.Mesh | undefined // os blocos luz_ (a gema)
    if (luz) { gema ??= aplicarBrilho((luz.material as THREE.MeshBasicMaterial).clone()); luz.material = gema }
    // no antebraço, um pouco acima do pulso, o eixo do bracelete ao longo do antebraço
    const dir = b.hd.position.clone(), L = dir.length(); dir.normalize()
    obj.position.copy(dir).multiplyScalar(L - PROTELUZ.punho)
    obj.quaternion.setFromUnitVectors(Y, dir).multiply(new THREE.Quaternion().setFromAxisAngle(Y, PROTELUZ.giro * b.s))
    obj.name = 'proteluz'
    b.fo.add(obj)
    return obj
  })
  // a onda: o anel no chão e a bolha, que só aparecem no parry perfeito
  const mat = () => new THREE.MeshBasicMaterial({ color: COR, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), mat())
  const bolha = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), mat())
  for (const m of [anel, bolha]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 6; a.root.add(m) }
  anel.position.y = 0.05; bolha.position.y = 1
  // a aura azul no bracelete da direita (só aparece com a Proteluz empunhada)
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaDaAura(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  aura.scale.setScalar(PROTELUZ.aura.tamanho); aura.visible = false; aura.renderOrder = 6; pulsos[0].add(aura)
  const P: Proteluz = { pulsos, gema, guarda: 0, conjura: 0, aura, t: 0, reta: a.arms[0].hd.quaternion.clone(), anel, bolha, onda: -1 }
  a.proteluz = P
  return P
}

/** O parry perfeito: a onda sai do agente. */
export function soltarOnda(a: Agente) { if (a.proteluz) a.proteluz.onda = 0 }

const PEGA = new THREE.Vector3(...PROTELUZ.guarda.pega), POLO = new THREE.Vector3(...PROTELUZ.guarda.polo)
// a mão esquerda na guarda: os dedos para a direita dele (o antebraço atravessado), a palma para o rosto
const MAO = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)))
const NA_MAO = new THREE.Vector3(0, -0.05, 0) // o meio da palma

/** O braço esquerdo ergue a guarda (depois da lamparina, por cima dela). quer = segurando o X; solto = 1 − o quanto
 *  está na cambalhota. Devolve o quanto está erguida (a mão fecha). */
export function erguerGuarda(a: Agente, quer: boolean, solto: number, dt: number): number {
  const P = a.proteluz
  if (!P) return 0
  const G = PROTELUZ.guarda
  P.guarda += ((quer ? 1 : 0) - P.guarda) * (1 - Math.exp(-(quer ? G.sobe : G.desce) * dt))
  const k = P.guarda * solto
  maoEm(a.arms[1], PEGA, MAO, NA_MAO, POLO, k)
  return k
}

// a mão direita conjurando: o pulso na frente (pega) e a mão reta com o antebraço (o giro de repouso, sem dobrar)
const PEGA_C = new THREE.Vector3(...PROTELUZ.conjura.pega), POLO_C = new THREE.Vector3(...PROTELUZ.conjura.polo)

/** O braço direito, de mão vazia com a Proteluz empunhada: pronto para conjurar. Devolve o quanto (a mão fecha). */
export function erguerConjuro(a: Agente, quer: boolean, solto: number, dt: number): number {
  const P = a.proteluz
  if (!P) return 0
  const C = PROTELUZ.conjura
  P.conjura += ((quer ? 1 : 0) - P.conjura) * (1 - Math.exp(-(quer ? C.sobe : C.desce) * dt))
  const k = P.conjura * solto
  if (k > 0.001) { const b = a.arms[0]; alcancar(b, PEGA_C, POLO_C, k); b.hd.quaternion.slerp(P.reta, k) }
  return k
}

/** Depois da pose: a onda abre e some, a gema brilha (mais na guarda, muito no instante da onda). */
export function animarProteluz(a: Agente, dt: number) {
  const P = a.proteluz
  if (!P) return
  const O = PROTELUZ.onda, B = PROTELUZ.gema
  let brilho = Math.max(B.parada + (B.guarda - B.parada) * P.guarda, B.parada + (B.conjura - B.parada) * P.conjura)
  const viva = P.onda >= 0 && P.onda < O.dura
  P.anel.visible = P.bolha.visible = viva
  if (viva) {
    const u = P.onda / O.dura, abre = 1 - (1 - u) ** 3, some = (1 - u) ** 1.5
    P.anel.scale.setScalar(0.3 + (O.raio - 0.3) * abre)
    P.bolha.scale.setScalar(0.3 + (O.raio * 0.6 - 0.3) * abre)
    ;(P.anel.material as THREE.MeshBasicMaterial).opacity = 0.9 * some
    ;(P.bolha.material as THREE.MeshBasicMaterial).opacity = 0.22 * some
    brilho += (B.onda - brilho) * some
    P.onda += dt
  } else if (P.onda >= 0) P.onda = -1
  if (P.gema) P.gema.color.copy(COR).multiplyScalar(brilho)
  // a aura: acende com a Proteluz empunhada, pulsando devagar
  P.t += dt
  const A = PROTELUZ.aura, au = P.conjura * (1 - A.pulso + A.pulso * Math.sin(P.t * A.ritmo))
  P.aura.visible = au > 0.01; (P.aura.material as THREE.SpriteMaterial).opacity = A.forca * au
}

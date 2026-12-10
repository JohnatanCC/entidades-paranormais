// A Proteluz (10/dez; docs/jogo.md): o bracelete dourado em cada punho do agente, um objeto à parte do modelo
// (modelos/armas/proteluz.bbmodel), preso no antebraço. Segurando o Alt, a mão esquerda sobe na frente do rosto com o
// antebraço atravessado (a guarda); o parry perfeito solta a onda de luz: um anel no chão e uma bolha que abrem e somem,
// e a gema acende. Quem decide o golpe, o dano e quem a onda empurra é o Testar; aqui só o corpo e o que se vê.
// Os números: PROTELUZ, em numeros.ts.
import * as THREE from 'three'
import { aplicarBrilho } from '../../render/brilho'
import { arma3d } from '../../render/objetos3d'
import { maoEm } from './arma'
import type { Agente } from './modelo'
import { PROTELUZ } from './numeros'

/** pulsos = os dois braceletes (filhos dos antebraços); gema = o material das gemas (só deste agente); guarda = o quanto
 *  a guarda está erguida (0..1); onda = o anel e a bolha, e s desde que a onda saiu (−1 = nenhuma). */
export interface Proteluz {
  pulsos: THREE.Object3D[]; gema: THREE.MeshBasicMaterial | null; guarda: number
  anel: THREE.Mesh; bolha: THREE.Mesh; onda: number
}

const COR = new THREE.Color('#ffd36a')
const Y = new THREE.Vector3(0, 1, 0)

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
  const P: Proteluz = { pulsos, gema, guarda: 0, anel, bolha, onda: -1 }
  a.proteluz = P
  return P
}

/** O parry perfeito: a onda sai do agente. */
export function soltarOnda(a: Agente) { if (a.proteluz) a.proteluz.onda = 0 }

const PEGA = new THREE.Vector3(...PROTELUZ.guarda.pega), POLO = new THREE.Vector3(...PROTELUZ.guarda.polo)
// a mão esquerda na guarda: os dedos para a direita dele (o antebraço atravessado), a palma para o rosto
const MAO = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)))
const NA_MAO = new THREE.Vector3(0, -0.05, 0) // o meio da palma

/** O braço esquerdo ergue a guarda (depois da lamparina, por cima dela). quer = segurando o Alt; solto = 1 − o quanto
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

/** Depois da pose: a onda abre e some, a gema brilha (mais na guarda, muito no instante da onda). */
export function animarProteluz(a: Agente, dt: number) {
  const P = a.proteluz
  if (!P) return
  const O = PROTELUZ.onda, B = PROTELUZ.gema
  let brilho = B.parada + (B.guarda - B.parada) * P.guarda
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
}

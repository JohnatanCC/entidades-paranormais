// A poça de ectoplasma que o entulho deixa ao quebrar (Entulhos.tsx): uma mancha azul que brilha no chão, abre, fica
// alguns segundos pulsando e seca. Num estoque fixo e pequeno (nada é criado no meio da luta); cada uma só desenha
// enquanto está viva. Ponha `grupo` na cena uma vez.
import * as THREE from 'three'
import { ENTULHO } from './numeros'

const N = 4
const COR = new THREE.Color('#30a6da')

/** A mancha: um borrão de pixels com escorridos e o miolo mais claro (desenhado uma vez, dividido por todas). */
function texturaDaPoca() {
  const c = document.createElement('canvas'); c.width = c.height = 32
  const g = c.getContext('2d')!
  let s = 5
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  g.fillStyle = 'rgba(255,255,255,0.55)'
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 6; g.beginPath(); g.arc(16 + Math.cos(a) * d, 16 + Math.sin(a) * d, 5 + r() * 4, 0, 6.28); g.fill() }
  for (let i = 0; i < 7; i++) { const a = r() * 6.28; for (let k = 8; k < 14 + r() * 2; k++) g.fillRect(Math.round(16 + Math.cos(a) * k), Math.round(16 + Math.sin(a) * k), 2, 2) }
  g.fillStyle = 'rgba(255,255,255,0.9)'
  for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = r() * 4; g.beginPath(); g.arc(16 + Math.cos(a) * d, 16 + Math.sin(a) * d, 2 + r() * 2.5, 0, 6.28); g.fill() }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter
  return t
}

interface Poca { malha: THREE.Mesh; mat: THREE.MeshBasicMaterial; t: number; giro: number }
export interface Pocas { grupo: THREE.Group; p: Poca[] }

export function novasPocas(): Pocas {
  const grupo = new THREE.Group(); grupo.name = 'pocas'
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), tex = texturaDaPoca()
  const p = Array.from({ length: N }, (): Poca => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: COR, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
    const malha = new THREE.Mesh(geo, mat); malha.visible = false; malha.renderOrder = 1
    grupo.add(malha)
    return { malha, mat, t: 99, giro: 0 }
  })
  return { grupo, p }
}

/** Uma poça nova em p (no chão). Cheio: a mais velha. */
export function abrirPoca(P: Pocas, p: THREE.Vector3) {
  const x = P.p.reduce((a, b) => (b.t > a.t ? b : a))
  x.t = 0; x.giro = Math.random() * Math.PI * 2
  x.malha.position.set(p.x, p.y + 0.012, p.z); x.malha.rotation.y = x.giro
}

const suave = (k: number) => k * k * (3 - 2 * k)
/** Um quadro: as poças abrem, pulsam e secam. */
export function passoPocas(P: Pocas, dt: number) {
  const C = ENTULHO.poca, total = C.cresce + C.fica + C.seca
  for (const x of P.p) {
    if (x.t > total) continue
    x.t += dt
    if (x.t > total) { x.malha.visible = false; continue }
    const abre = suave(Math.min(1, x.t / C.cresce)), seca = Math.max(0, (x.t - C.cresce - C.fica) / C.seca)
    const r = C.raio * abre * (1 - 0.25 * seca)
    x.malha.visible = true; x.malha.scale.set(r, 1, r)
    x.mat.opacity = (0.75 + 0.25 * Math.sin(x.t * 5)) * (1 - seca)
  }
}

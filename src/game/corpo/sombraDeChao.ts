// A sombra de chão: um círculo escuro e macio embaixo do personagem. É o que "cola" ele no chão em qualquer nível de
// qualidade e em qualquer luz. Custa quase nada: um quadrado chapado, com um material e uma textura divididos por todos.
// E a sombra falsa da lâmpada (11/dez): uma mancha comprida que sai dos pés para o lado contrário da lâmpada mais forte
// que vê o personagem (a amostra da luz assada dele, que já conta as paredes: luz.a). Mais longe da lâmpada, mais
// comprida e mais clara. No lugar da sombra de verdade, que desenha a cena seis vezes (render/sombras.ts): a lâmpada que
// já tem sombra de verdade não faz a falsa.
import * as THREE from 'three'
import type { LuzVertice } from '../../maps/luzAssada'
import { lampadaPorId } from '../../render/sombras'
import { ASSADA } from '../../render/assada'

/** O raio (m) e o quanto escurece no meio (0 a 1). A falsa: a altura do personagem (m), o comprimento máximo (m), a
 *  largura (m), o quanto escurece e a luz (a força da amostra) em que ela fica inteira. */
export const SOMBRA_DE_CHAO = { raio: 0.5, forca: 0.5 }
export const SOMBRA_FALSA = { altura: 1.7, maximo: 2.6, largura: 0.6, forca: 0.8, luzCheia: 0.35 }

const geometria = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
let redonda: THREE.MeshBasicMaterial | null = null, comprida: THREE.MeshBasicMaterial | null = null

const materialDe = (c: HTMLCanvasElement, opacidade: number) => new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#000000', transparent: true,
  opacity: opacidade, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })

function materialDaSombra() {
  if (redonda) return redonda
  // um degradê redondo: escuro no meio, some na borda
  const c = document.createElement('canvas'); c.width = c.height = 32
  const g = c.getContext('2d')!, gr = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32)
  return (redonda = materialDe(c, SOMBRA_DE_CHAO.forca))
}

// a comprida: uma elipse que escurece nos pés (embaixo da imagem) e some na ponta (em cima)
function materialDaFalsa() {
  if (comprida) return comprida
  const c = document.createElement('canvas'); c.width = 16; c.height = 32
  const g = c.getContext('2d')!, img = g.createImageData(16, 32)
  for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
    const u = (x + 0.5) / 8 - 1, v = (y + 0.5) / 16 - 1, r = Math.hypot(u, v)
    const borda = Math.min(Math.max((1 - r) / 0.45, 0), 1), ponta = 0.2 + 0.8 * Math.pow((y + 0.5) / 32, 1.2)
    img.data[(y * 16 + x) * 4 + 3] = Math.round(255 * borda * borda * (3 - 2 * borda) * ponta)
  }
  g.putImageData(img, 0, 0)
  return (comprida = materialDe(c, 1))
}

const eixoX = new THREE.Vector3(), eixoZ = new THREE.Vector3(), cima = new THREE.Vector3(0, 1, 0)

/** Uma sombra de chão (ponha na cena e leve para os pés do personagem a cada quadro, um tico acima do chão). Com `luz`
 *  (a amostra da luz assada do personagem, a mesma de iluminarObjeto), ela faz também a sombra falsa da lâmpada. */
export function novaSombraDeChao(luz?: LuzVertice, raio = SOMBRA_DE_CHAO.raio): THREE.Mesh {
  const m = new THREE.Mesh(geometria, materialDaSombra())
  m.name = 'sombra-de-chao'; m.scale.setScalar(raio * 2); m.renderOrder = 1
  if (luz) m.add(sombraFalsa(m, luz))
  return m
}

// A falsa é filha da redonda (some junto com ela), mas a matriz dela é feita aqui, na hora de desenhar: a direção e o
// tamanho vêm da lâmpada, não do pai. Cada uma tem a cópia dela do material (o quanto escurece é a opacidade); a
// textura é uma só.
function sombraFalsa(pai: THREE.Mesh, luz: LuzVertice): THREE.Mesh {
  const m = new THREE.Mesh(geometria, materialDaFalsa().clone())
  m.name = 'sombra-falsa'; m.renderOrder = 1; m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false
  const mat = m.material as THREE.MeshBasicMaterial
  // o que anda devagar (a troca de lâmpada não dá pulo): a direção no chão, o comprimento e o quanto escurece
  const s = { dx: 0, dz: 1, comp: 0, alfa: 0 }
  m.onBeforeRender = () => {
    const p = pai.position
    let alvo = 0, ax = s.dx, az = s.dz, comp = s.comp
    // a lâmpada mais forte que vê o personagem; se ela já tem sombra de verdade, a segunda
    const cs = ASSADA.comSombra.value
    for (const v of [luz.a, luz.b]) {
      const id = Math.abs(v[3])
      if (!id || id === cs.x || id === cs.y || id === cs.z) continue
      const l = lampadaPorId(id)
      if (!l) continue
      const dx = p.x - l.pos.x, dz = p.z - l.pos.z, d = Math.hypot(dx, dz)
      const forca = 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]
      // a lâmpada bem em cima: a sombra fica nos pés (a redonda já faz); de lado, ela sai comprida
      alvo = Math.min(forca / SOMBRA_FALSA.luzCheia, 1) * THREE.MathUtils.smoothstep(d, 0.15, 0.6) * (v[3] < 0 ? ASSADA.pisca.value : 1)
      if (d > 1e-3) { ax = dx / d; az = dz / d }
      comp = Math.min(SOMBRA_FALSA.altura * d / Math.max(l.pos.y - p.y - SOMBRA_FALSA.altura, 0.35), SOMBRA_FALSA.maximo)
      break
    }
    // mais comprida, mais clara (a luz se espalha)
    alvo *= 1 - 0.35 * (comp / SOMBRA_FALSA.maximo)
    const k = 0.15
    s.alfa += (alvo - s.alfa) * k; s.comp += (comp - s.comp) * k
    const n = Math.hypot(s.dx + (ax - s.dx) * k, s.dz + (az - s.dz) * k) || 1
    s.dx = (s.dx + (ax - s.dx) * k) / n; s.dz = (s.dz + (az - s.dz) * k) / n
    mat.opacity = s.alfa * SOMBRA_FALSA.forca
    const c = Math.max(s.comp, 0.3)
    // os eixos: x = a largura (de lado), z = o comprimento (a ponta da textura, em -z, vai para longe da lâmpada)
    eixoX.set(-s.dz, 0, s.dx).multiplyScalar(SOMBRA_FALSA.largura)
    eixoZ.set(-s.dx, 0, -s.dz).multiplyScalar(c)
    m.matrixWorld.makeBasis(eixoX, cima, eixoZ).setPosition(p.x + s.dx * c * 0.5, p.y + 0.002, p.z + s.dz * c * 0.5)
  }
  return m
}

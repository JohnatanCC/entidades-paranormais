// Os objetos low poly do teste (11/dez): feitos no Blender por script (tools/blender/), gravados em modelos/lowpoly/<nome>.glb
// com os mesmos nomes e tamanhos dos do Blockbench. O protótipo troca um pelo outro (o painel: "Os objetos").
// Cada um é uma malha só, com o atlas de texturas em pixel (32 px por metro, como o cenário) que todos dividem.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const ARQUIVOS = import.meta.glob('/modelos/lowpoly/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>

/** geo: o corpo; luz: o que acende (o material "luz" do Blender: o vidro do lampião), ou null; vidro: o vitral (o
 *  material "vidro", 14/dez: meio transparente, sem brilho), ou null; recorte: os planos com o vazio recortado (a
 *  crista da igreja), ou null. partes: o modelo feito em partes (o corvo: <nome>-<parte> no Blender), cada uma com tudo
 *  o que é dela (o que acende junto) e o ponto onde gira. */
export interface Lowpoly {
  geo: THREE.BufferGeometry; luz: THREE.BufferGeometry | null; vidro: THREE.BufferGeometry | null; recorte: THREE.BufferGeometry | null
  mapa: THREE.Texture | null; partes: Map<string, Parte>
}
export interface Parte { geo: THREE.BufferGeometry; pivo: THREE.Vector3 }
const prontos = new Map<string, Lowpoly>()
let carregando: Promise<void> | null = null

/** Os nomes que têm versão low poly (os de modelos/lowpoly/). */
export const nomesLowpoly = () => Object.keys(ARQUIVOS).map((c) => c.slice(c.lastIndexOf('/') + 1, -4))

/** Carrega todos uma vez (o protótipo espera antes de montar o cemitério). */
export function carregarLowpoly(): Promise<void> {
  if (carregando) return carregando
  const leitor = new GLTFLoader()
  carregando = Promise.all(Object.entries(ARQUIVOS).map(async ([caminho, url]) => {
    const gltf = await leitor.loadAsync(url)
    gltf.scene.updateMatrixWorld(true)
    const geos: THREE.BufferGeometry[] = [], acesas: THREE.BufferGeometry[] = [], vidros: THREE.BufferGeometry[] = [], recortes: THREE.BufferGeometry[] = []
    const nome = caminho.slice(caminho.lastIndexOf('/') + 1, -4), prefixo = nome + '-', pedacos = new Map<string, { geos: THREE.BufferGeometry[]; pivo: THREE.Vector3 }>()
    let mapa: THREE.Texture | null = null
    gltf.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const g = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld)
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k)
      const mat = o.material as THREE.MeshStandardMaterial
      ;(mat.name === 'luz' ? acesas : mat.name === 'vidro' ? vidros : mat.name === 'recorte' ? recortes : geos).push(g)
      // a parte: o nó de cima com o nome dela (com dois materiais, o nó é um grupo e as malhas são filhas)
      let no: THREE.Object3D = o
      while (no.parent?.name.startsWith(prefixo)) no = no.parent
      if (no.name.startsWith(prefixo)) {
        const p = pedacos.get(no.name) ?? { geos: [], pivo: no.getWorldPosition(new THREE.Vector3()) }
        p.geos.push(g.clone()); pedacos.set(no.name, p)
      }
      mapa ??= mat.map
    })
    if (mapa) { const m = mapa as THREE.Texture; m.magFilter = m.minFilter = THREE.NearestFilter; m.generateMipmaps = false; m.needsUpdate = true }
    const juntar = (l: THREE.BufferGeometry[]) => (l.length > 1 ? mergeGeometries(l) : l[0] ?? null)
    const partes = new Map([...pedacos].map(([n, p]) => [n.slice(prefixo.length), { geo: juntar(p.geos)!, pivo: p.pivo }]))
    prontos.set(nome, { geo: juntar(geos)!, luz: juntar(acesas), vidro: juntar(vidros), recorte: juntar(recortes), mapa, partes })
  })).then(() => {
    // o atlas é o mesmo em todos os arquivos: uma textura só na placa (12/dez: eram 57 cópias da mesma imagem)
    const lista = [...prontos.values()], atlas = lista.find((l) => l.mapa)?.mapa ?? null
    for (const l of lista) { if (l.mapa && l.mapa !== atlas) l.mapa.dispose(); l.mapa = atlas }
  })
  return carregando
}

/** A versão low poly de um modelo, se já carregada (a geometria é dividida: quem usa clona). */
export const lowpoly = (nome: string) => prontos.get(nome)

// Um personagem feito no Blender (13/dez, em teste: docs/blockbench.md, "O Matheus gerado por IA"): um .glb com a malha
// presa num esqueleto, com os pesos de verdade (a dobra do ombro e do joelho estica, não abre) e a cor nos vértices.
// O jogo não usa o esqueleto do arquivo: das juntas dele ficam só o nome, o pai e o lugar. Com isso monta os mesmos
// grupos de um .bbmodel (cada junta um THREE.Group sem giro, no ponto dela), e a animação do agente serve como está.
// O arquivo é baixado quando pedem (carregarPele); montarPele só funciona depois.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { aplicarContorno } from './contorno'
import { aplicarLuzObjeto } from './assada'
import type { MontadoBB } from './bbmodel'

/** Os personagens com pele: o id (como o jogo chama) e o arquivo. */
const ARQUIVOS: Record<string, string> = {
  'matheus-novo': (import.meta.glob('/modelos/testes/matheus-lowpoly.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>)['/modelos/testes/matheus-lowpoly.glb'],
}
export type ModeloPele = 'matheus-novo'
export const ehPele = (nome: string): nome is ModeloPele => nome in ARQUIVOS

/** A malha pronta para vestir (bbmodel.ts): os índices dos ossos apontam para `ossos`; `ref` é a junta que diz onde o
 *  corpo está (a malha acompanha quando ela muda de pai antes de vestir) e `inversa` desfaz o lugar dela no arquivo. */
export interface Pele { geo: THREE.BufferGeometry; ossos: string[]; ref: string; inversa: THREE.Matrix4 }
interface Lido { juntas: { nome: string; pai: string | null; pos: THREE.Vector3 }[]; caixas: Map<string, THREE.Box3>; pele: Pele }
const lidos = new Map<string, Lido>(), baixando = new Map<string, Promise<void>>()

export const peleCarregada = (nome: ModeloPele) => lidos.has(nome)

export function carregarPele(nome: ModeloPele): Promise<void> {
  let p = baixando.get(nome)
  if (!p) baixando.set(nome, p = new GLTFLoader().loadAsync(ARQUIVOS[nome]).then((gltf) => { lidos.set(nome, ler(gltf.scene)) }))
  return p
}

function ler(cena: THREE.Object3D): Lido {
  cena.updateMatrixWorld(true)
  const ossos: string[] = [], juntas: Lido['juntas'] = [], lugar = new Map<string, THREE.Vector3>(), geos: THREE.BufferGeometry[] = []
  cena.traverse((o) => {
    if (!(o instanceof THREE.Bone)) return
    const pos = o.getWorldPosition(new THREE.Vector3())
    ossos.push(o.name); lugar.set(o.name, pos)
    juntas.push({ nome: o.name, pai: o.parent instanceof THREE.Bone ? o.parent.name : null, pos })
  })
  cena.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return
    const g = (o.geometry as THREE.BufferGeometry).index ? (o.geometry as THREE.BufferGeometry).toNonIndexed() : (o.geometry as THREE.BufferGeometry).clone()
    g.applyMatrix4(o.matrixWorld)
    const n = g.attributes.position.count, cor = g.attributes.color, de = g.attributes.skinIndex
    // a cor em 3 números e os índices dos ossos na ordem dos nomes (cada malha do arquivo vem com a dela)
    const rgb = new Float32Array(n * 3), idx = new Uint16Array(n * 4)
    for (let i = 0; i < n; i++) {
      rgb[i * 3] = cor ? cor.getX(i) : 1; rgb[i * 3 + 1] = cor ? cor.getY(i) : 1; rgb[i * 3 + 2] = cor ? cor.getZ(i) : 1
      for (let k = 0; k < 4; k++) idx[i * 4 + k] = ossos.indexOf(o.skeleton.bones[de.getComponent(i, k)].name)
    }
    const limpa = new THREE.BufferGeometry()
    limpa.setAttribute('position', g.attributes.position); limpa.setAttribute('normal', g.attributes.normal)
    limpa.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
    limpa.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4))
    limpa.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(g.attributes.skinWeight.array), 4))
    geos.push(limpa)
  })
  const geo = mergeGeometries(geos)
  // a caixa do que cada junta mais segura, no espaço dela (a sola da bota sai da caixa do pé)
  const caixas = new Map<string, THREE.Box3>(), p = new THREE.Vector3(), pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight
  for (let i = 0; i < pos.count; i++) {
    let k = 0
    for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j
    const nome = ossos[si.getComponent(i, k)]
    let c = caixas.get(nome)
    if (!c) caixas.set(nome, c = new THREE.Box3())
    c.expandByPoint(p.fromBufferAttribute(pos, i).sub(lugar.get(nome)!))
  }
  const ref = 'quadril'
  return { juntas, caixas, pele: { geo, ossos, ref, inversa: new THREE.Matrix4().makeTranslation(lugar.get(ref)!).invert() } }
}

/** Monta as juntas como o montarBB faz com as pastas; a malha fica em `pele`, para o vestir prender. */
export function montarPele(nome: ModeloPele): MontadoBB {
  const l = lidos.get(nome)
  if (!l) throw new Error(`o modelo ${nome} ainda não foi carregado (carregarPele)`)
  const raiz = new THREE.Group(), pastas = new Map<string, THREE.Group>(), lugar = new Map(l.juntas.map((j) => [j.nome, j.pos]))
  for (const j of l.juntas) {
    const g = new THREE.Group(); g.name = j.nome
    const caixa = l.caixas.get(j.nome)
    if (caixa) g.userData.caixa = caixa.clone()
    pastas.set(j.nome, g)
  }
  for (const j of l.juntas) {
    const g = pastas.get(j.nome)!
    g.position.copy(j.pos)
    if (j.pai) g.position.sub(lugar.get(j.pai)!)
    ;(j.pai ? pastas.get(j.pai)! : raiz).add(g)
  }
  const material = aplicarContorno(aplicarLuzObjeto(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, vertexColors: true })))
  return { raiz, pastas, blocos: new Map(), material, luz: material, pele: l.pele }
}

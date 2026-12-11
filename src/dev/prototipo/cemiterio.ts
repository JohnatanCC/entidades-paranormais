// O cemitério do protótipo visual, montado em código como nas referências (11/dez): a praça redonda de terra no meio com
// o anel de pedra, o caminho do portão (ao sul) até a capela em ruína (ao norte), as covas em volta, a cerca com os
// pilares, os mausoléus, os anjos, a árvore grande e a cova aberta.
// O chão é uma malha só, pintada por uma textura de tipos (a grama, a terra, a pedra, a cova), com as texturas do jogo
// em pixel (32 por metro) e a borda entre os tipos serrilhada em pixel. **Todo o resto**
// é modelo do Blockbench (modelos/cemiterio/): cada um entra como uma malha de cópias, com a textura dele e a mesma luz
// pintada (uma chamada de desenho por modelo, e outra para o que brilha: os vidros, os vitrais, as chamas).
import * as THREE from 'three'
import { arquivoModelo, montarBB } from '../../render/bbmodel'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AR, brilho, pintado, type Ar } from './ar'
import type { Caixa } from '../../game/world/colisao'

const IMAGENS = import.meta.glob('/texturas/{grama,cascalho,pedra,cinza}.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>
const carregador = new THREE.TextureLoader()
function textura(nome: string) {
  const t = carregador.load(IMAGENS[`/texturas/${nome}.png`])
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** O tamanho do mundo (m), a cerca e a praça. */
const TAM = 200, CERCA = 37, PRACA = 18, ANEL = 23, PORTAO = 2.1

// o sorteio fixo: o mesmo cemitério toda vez
function sorteador(semente: number) { let a = semente; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/** O relevo em pinceladas (11/dez): um círculo (o centro, o raio em m) que sobe (ou desce, h < 0) com a borda suave. É o
 *  que o pincel de relevo do criador de mapas gravaria um dia (a ideia: segurar o botão num círculo e o chão sobe).
 *  Dentro da cerca, morros baixos entre as covas (o Matheus pisa); fora, o barranco atrás da capela. */
export const PINCELADAS: { x: number; z: number; r: number; h: number }[] = [
  { x: -31, z: -2, r: 6, h: 1.3 }, // a colina a oeste, entre as covas
  { x: -21, z: 24, r: 6, h: 1 },
  { x: -16, z: -28, r: 5, h: 0.8 },
  { x: 12, z: 31, r: 5, h: 0.9 }, // perto do portão
  { x: 20, z: 21, r: 4.5, h: -0.8 }, // a depressão a leste
  { x: 0, z: -52, r: 13, h: 4 }, { x: -15, z: -46, r: 8, h: 3 }, { x: 14, z: -47, r: 8, h: 2.5 }, // o barranco atrás da capela
]
const pincel = (x: number, z: number) => {
  let h = 0
  for (const p of PINCELADAS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) h += p.h * 0.5 * (1 + Math.cos((Math.PI * d) / p.r)) }
  return h
}

/** A altura do chão: plano dentro da cerca (com um ondular leve e as pinceladas), subindo em morros fora dela. */
export function altura(x: number, z: number) {
  const r = Math.hypot(x, z)
  const leve = 0.12 * Math.sin(x * 0.31) * Math.cos(z * 0.27) * THREE.MathUtils.smoothstep(r, PRACA, ANEL)
  const morro = THREE.MathUtils.smoothstep(r, CERCA + 6, 90) * (7 + 3 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06))
  return leve + morro + pincel(x, z)
}

export interface Cemiterio {
  grupo: THREE.Group; descartar(): void
  /** As caixas que seguram o Matheus no passeio (a colisão do jogo, world/colisao.ts): uma por cópia, do tamanho do modelo. */
  caixas: Caixa[]
  /** O chão em (x, z) é grama (não a pedra, a terra da praça nem a cova)? Onde a grama nasce. */
  ehGrama(x: number, z: number): boolean
}

// o que bate só no tronco (a copa e os galhos passam por cima da cabeça), com a meia largura dele (m); e o que não bate
const TRONCO: Record<string, number> = { 'arvore-grande': 0.5, 'arvore-seca': 0.22, pinheiro: 0.18 }
const PASSA = new Set(['pa', 'picareta', 'monte-terra', 'cova-aberta'])

export function montarCemiterio(ar: Ar): Cemiterio {
  const sorte = sorteador(7)
  const grupo = new THREE.Group(), descartes: { dispose(): void }[] = []

  // ---- os tipos do chão: uma imagem de 2 pixels por metro. r = a pedra (o anel e os caminhos), g = a terra (a praça),
  // b = a cova (a terra mexida)
  const N = TAM * 2, dados = new Uint8Array(N * N * 4)
  const px = (x: number, z: number) => [Math.floor((x + TAM / 2) * 2), Math.floor((z + TAM / 2) * 2)]
  const pintarRet = (cx: number, cz: number, larg: number, comp: number, giro: number, canal: number) => {
    const c = Math.cos(giro), s = Math.sin(giro), raio = Math.hypot(larg, comp) / 2 + 0.5
    for (let z = cz - raio; z <= cz + raio; z += 0.25) for (let x = cx - raio; x <= cx + raio; x += 0.25) {
      const dx = x - cx, dz = z - cz, u = dx * c - dz * s, v = dx * s + dz * c
      if (Math.abs(u) <= larg / 2 && Math.abs(v) <= comp / 2) { const [i, j] = px(x, z); if (i >= 0 && j >= 0 && i < N && j < N) dados[(j * N + i) * 4 + canal] = 255 }
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / 2 - TAM / 2 + 0.25, z = j / 2 - TAM / 2 + 0.25, r = Math.hypot(x, z), k = (j * N + i) * 4
    const caminho = Math.abs(x) < 2.3 && (z > PRACA || z < -PRACA) && r < CERCA + 14
    if ((r > PRACA && r < ANEL) || caminho) dados[k] = 255
    else if (r <= PRACA) dados[k + 1] = 255
  }
  const tipos = new THREE.DataTexture(dados, N, N, THREE.RGBAFormat)
  tipos.magFilter = tipos.minFilter = THREE.LinearFilter; tipos.needsUpdate = true

  // ---- as cópias de cada modelo do Blockbench: o pé no ponto (x, z) do chão, o giro e o tamanho
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), t = new THREE.Vector3()
  const copias = new Map<string, THREE.Matrix4[]>()
  const por = (nome: string, x: number, z: number, gy = 0, gx = 0, gz = 0, esc = 1, escX = esc) => {
    e.set(gx, gy, gz, 'YXZ'); q.setFromEuler(e)
    const lista = copias.get(nome) ?? []; copias.set(nome, lista)
    lista.push(m.compose(p.set(x, altura(x, z) - 0.03, z), q, t.set(escX, esc, esc)).clone())
  }
  /** Um ponto do modelo (em m, no referencial dele) no mundo: onde fica a vela, o vidro. */
  const noMundo = (x: number, z: number, gy: number, local: [number, number, number]) => new THREE.Vector3(...local).applyAxisAngle(new THREE.Vector3(0, 1, 0), gy).add(t.set(x, altura(x, z), z))
  const lampioes: THREE.Vector3[] = []
  const LAPIDES = ['lapide-arredondada', 'lapide-reta', 'lapide-quebrada', 'lapide-arredondada', 'lapide-reta', 'lapide-bruta', 'lapide-corvo', 'lapide-cordeiro', 'cruz', 'cruz', 'cruz-celtica', 'cruz-caida', 'cruz-madeira']
  // o que ocupa lugar no anel das covas: os mausoléus, o anjo, a árvore grande e a cova aberta
  const OCUPADO: [number, number, number][] = [[-24, -18, 5], [27, -6, 3.5], [22, -18, 5], [29, 9, 3], [-31, 14, 2], [30, 15, 2], [14, -29, 2]]

  // as covas: anéis entre a pedra e a cerca, de frente para a praça; os caminhos ficam livres
  for (const r of [26, 29.5, 33]) {
    const passo = 2.4 / r
    for (let a = 0; a < Math.PI * 2; a += passo) {
      const x = Math.sin(a) * r, z = Math.cos(a) * r
      if (Math.abs(x) < 4.5 || sorte() < 0.22) continue // o caminho do portão e da capela; e os buracos de um cemitério velho
      if (OCUPADO.some(([ox, oz, raio]) => Math.hypot(x - ox, z - oz) < raio)) continue
      const gy = Math.atan2(-x, -z), tomba = (sorte() - 0.5) * 0.3, lado = (sorte() - 0.5) * 0.2
      por(LAPIDES[Math.floor(sorte() * LAPIDES.length)], x, z, gy, tomba, lado, 0.9 + sorte() * 0.25)
      if (sorte() < 0.6) pintarRet(x - Math.sin(a) * 1.2, z - Math.cos(a) * 1.2, 0.9, 1.9, gy, 2) // a terra da cova, na frente
    }
  }
  // a cerca: um pilar a cada 6 m e a grade (um modelo por metro) entre eles; o portão ao sul (z+), entre dois pilares
  // com lampião (a lâmpada no vidro deles); a fachada da capela, ao norte, faz as vezes da cerca
  const passoCerca = 6 / CERCA, portaoA = Math.asin((PORTAO + 0.4) / CERCA), capela = (x: number, z: number) => z < 0 && Math.abs(x) < 5.4
  for (let a = portaoA; a < Math.PI * 2 - portaoA - 0.01; a += passoCerca) {
    const x = Math.sin(a) * CERCA, z = Math.cos(a) * CERCA
    if (!capela(x, z)) por('pilar', x, z, a)
    for (let k = 1; k < 6; k++) { const b = a + (k / 6) * passoCerca, xb = Math.sin(b) * CERCA, zb = Math.cos(b) * CERCA; if (b < Math.PI * 2 - portaoA && !capela(xb, zb)) por('grade', xb, zb, b, 0, 0, 1, 0.93) }
  }
  for (const s of [-1, 1]) { por('pilar-lampiao', s * PORTAO, CERCA); lampioes.push(new THREE.Vector3(s * PORTAO, altura(s * PORTAO, CERCA) + 2.3, CERCA)) }
  por('portao', 0, CERCA, 0, 0, 0, 1, (PORTAO * 2 - 0.6) / 2.6)
  // a capela em ruína ao norte, de frente para a praça; a lâmpada nas velas da porta
  por('capela', 0, -CERCA - 6.5); lampioes.push(noMundo(0, -CERCA - 6.5, 0, [0, 0.6, 7.4]))
  // os mausoléus: o grande a oeste (a lâmpada nas velas da porta), o pequeno a leste
  const gm = Math.atan2(24, 18); por('mausoleu', -24, -18, gm); lampioes.push(noMundo(-24, -18, gm, [0, 0.5, 3.4]))
  por('mausoleu-pequeno', 27, -6, Math.atan2(-27, 6))
  // os anjos que choram
  for (const [x, z] of [[-31, 14], [30, 15], [14, -29]]) por('anjo', x, z, Math.atan2(-x, -z))
  // a árvore grande a nordeste; as secas e os tocos, mais dentro da cerca que fora
  por('arvore-grande', 22, -18, 2.2)
  for (let i = 0; i < 14; i++) { const a = sorte() * Math.PI * 2, r = i < 3 ? 34 + sorte() * 2 : 40 + sorte() * 20; por(i % 4 === 3 ? 'toco' : 'arvore-seca', Math.sin(a) * r, Math.cos(a) * r, sorte() * 6.3, 0, 0, 0.8 + sorte() * 0.6) }
  // os pinheiros em volta (a névoa esconde o resto); o caminho do portão fica aberto
  for (let i = 0; i < 150; i++) {
    const a = sorte() * Math.PI * 2, r = 48 + sorte() * 40, x = Math.sin(a) * r, z = Math.cos(a) * r
    if (z > 0 && Math.abs(x) < 7) continue
    por('pinheiro', x, z, sorte() * 6.3, 0, 0, 1.2 + sorte() * 0.9)
  }
  // a cova aberta a leste: o caixão encostado, o monte de terra e a pá fincada
  pintarRet(29, 9, 3.2, 3.6, -1.2, 2)
  por('cova-aberta', 29, 9, -1.2); por('caixao', 30.2, 7.6, -1.2, -0.45, 0.1); por('monte-terra', 27.4, 10.6, -0.6); por('pa', 28.2, 11.9, 0.4, 0.15, 0.1)
  por('picareta', -26, -14.2, 1.1, 0.2)

  // ---- o chão
  const geo = new THREE.PlaneGeometry(TAM, TAM, 200, 200); geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, altura(pos.getX(i), pos.getZ(i)))
  geo.computeVertexNormals()
  const extra = { tTipos: { value: tipos }, tGrama: { value: textura('grama') }, tTerra: { value: textura('cascalho') }, tPedra: { value: textura('pedra') }, tCova: { value: textura('cinza') }, uMapa: { value: new THREE.Vector3(-TAM / 2, -TAM / 2, 1 / TAM) } }
  const matChao = pintado(ar, {
    chave: 'proto-chao', extra, arNoVertice: true,
    pars: 'uniform sampler2D tTipos, tGrama, tTerra, tPedra, tCova; uniform vec3 uMapa;\n',
    cor: /* glsl */ `
  // o tipo é lido no pixel da textura (32 por metro), um pouco deslocado por um sorteio: a borda fica serrilhada em pixel
  vec2 pp = floor(vMundo.xz * 32.0) / 32.0;
  vec4 tipo = texture2D(tTipos, (pp - uMapa.xy) * uMapa.z + (vec2(sorteio(pp), sorteio(pp + 7.1)) - 0.5) * uMapa.z * 0.7);
  // só a textura do tipo do ponto (11/dez: ler as quatro em todo pixel era o mais caro do chão); a escolha da mipmap vem
  // das derivadas tiradas antes do if (dentro dele elas não valem)
  vec2 uv = vMundo.xz, gx = dFdx(uv), gy = dFdy(uv);
  vec3 base;
  if (tipo.b > 0.5) base = textureGrad(tCova, uv, gx, gy).rgb * vec3(1.1, 0.95, 0.85);
  else if (tipo.r > 0.5) base = textureGrad(tPedra, uv, gx, gy).rgb * 0.9;
  else if (tipo.g > 0.5) base = textureGrad(tTerra, uv, gx, gy).rgb;
  else {
    // a grama em manchas de 1 m, mais viva ou mais seca (como os verdes do prado, à noite)
    float m = ruido(floor(vMundo.xz) * 0.21) * 0.6 + ruido(floor(vMundo.xz) * 0.07 + 9.0) * 0.4;
    base = textureGrad(tGrama, uv, gx, gy).rgb * mix(vec3(0.75, 0.85, 0.95), vec3(1.25, 1.15, 0.9), m);
  }`,
  })
  const chao = new THREE.Mesh(geo, matChao); chao.name = 'chao'
  grupo.add(chao); descartes.push(geo, matChao, tipos, ...Object.values(extra).map((v) => v.value).filter((v): v is THREE.Texture => v instanceof THREE.Texture))

  // ---- os modelos do Blockbench: cada um, uma malha de cópias com a textura dele; o que brilha (luz_), outra
  const caixas: Caixa[] = []
  for (const [nome, lista] of copias) {
    const bb = montarBB(arquivoModelo(`cemiterio/${nome}`)), corpo: THREE.BufferGeometry[] = [], luz: THREE.BufferGeometry[] = []
    bb.raiz.updateMatrixWorld(true)
    bb.raiz.traverse((o) => { if (o instanceof THREE.Mesh) (o.material === bb.luz ? luz : corpo).push(o.geometry.clone().applyMatrix4(o.matrixWorld)) })
    const mapa = (bb.material as THREE.MeshStandardMaterial).map
    bb.material.dispose(); bb.luz.dispose()
    // as caixas de colisão: a caixa do modelo (no espaço dele) girada e escalada por cópia
    if (!PASSA.has(nome)) {
      const cx = new THREE.Box3(); corpo.forEach((g) => { g.computeBoundingBox(); cx.union(g.boundingBox!) })
      const tronco = TRONCO[nome]
      for (const mm of lista) {
        mm.decompose(p, q, t); e.setFromQuaternion(q, 'YXZ')
        const hx = tronco ?? ((cx.max.x - cx.min.x) / 2) * t.x, hz = tronco ?? ((cx.max.z - cx.min.z) / 2) * t.z
        const ox = tronco ? 0 : ((cx.max.x + cx.min.x) / 2) * t.x, oz = tronco ? 0 : ((cx.max.z + cx.min.z) / 2) * t.z
        const c = Math.cos(e.y), s = Math.sin(e.y)
        caixas.push({ x: p.x + ox * c + oz * s, z: p.z - ox * s + oz * c, hx, hz, yaw: e.y, level: 0, y0: p.y - 1, y1: p.y + cx.max.y * t.y }) // do pé no relevo até o alto
      }
    }
    for (const [geos, brilha] of [[corpo, false], [luz, true]] as const) {
      if (!geos.length) continue
      const geo = geos.length > 1 ? juntar(geos) : geos[0]
      const mat = brilha ? brilho(ar, mapa ?? null, 2.2) : pintado(ar, { chave: 'proto-modelo', extra: { tMapa: { value: mapa } }, pars: 'uniform sampler2D tMapa;\n', cor: 'vec3 base = texture2D(tMapa, vUvM).rgb;' })
      const malha = new THREE.InstancedMesh(geo, mat, lista.length); malha.name = nome + (brilha ? '#luz' : '')
      lista.forEach((mm, i) => malha.setMatrixAt(i, mm))
      grupo.add(malha); descartes.push(geo, mat)
    }
  }

  // ---- as 4 lâmpadas: os dois lampiões do portão e as velas da capela e do mausoléu
  lampioes.forEach((l, i) => ar.lampadas[i].set(l.x, l.y, l.z, 11))

  const ehGrama = (x: number, z: number) => {
    const [i, j] = px(x, z)
    if (i < 0 || j < 0 || i >= N || j >= N) return false
    const k = (j * N + i) * 4
    return !dados[k] && !dados[k + 1] && !dados[k + 2]
  }
  return { grupo, caixas, ehGrama, descartar: () => descartes.forEach((d) => d.dispose()) }
}

/** Junta as geometrias de um modelo numa só (o UV e as normais vêm junto). */
function juntar(geos: THREE.BufferGeometry[]) { const g = mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x))); geos.forEach((x) => x.dispose()); return g }

/** O tremor dos lampiões (a chama), a cada quadro. */
export function animarLampadas(ar: Ar, t: number) {
  const cor = AR.lampada
  ar.cores.slice(0, 4).forEach((c, i) => { const k = 0.88 + 0.08 * Math.sin(t * 9 + i * 2.1) + 0.04 * Math.sin(t * 23 + i * 5.3); c.set(cor.r * k, cor.g * k, cor.b * k) })
}

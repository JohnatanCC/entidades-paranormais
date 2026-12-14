// O cemitério do protótipo visual, montado em código como nas referências (11/dez): no meio, a igreja do Mestre com o
// jardim em volta (12/dez) e o anel de pedra; o caminho do portão (ao sul) até a igreja, as covas em volta, a cerca com os
// pilares, os mausoléus, os anjos, a árvore grande e a cova aberta.
// O chão é uma malha só, pintada por uma textura de tipos (a grama, a terra, a pedra, a cova), com as texturas do jogo
// em pixel (32 por metro) e a borda entre os tipos serrilhada em pixel. **Todo o resto**
// é modelo do Blockbench (modelos/cemiterio/): cada um entra como uma malha de cópias, com a textura dele e a mesma luz
// pintada (uma chamada de desenho por modelo, e outra para o que brilha: os vidros, os vitrais, as chamas).
import * as THREE from 'three'
import { arquivoModelo, montarBB } from '../../render/bbmodel'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AR, GLSL_ATLAS, brilho, pintado, type Ar } from './ar'
import type { Caixa } from '../../game/world/colisao'
import { lowpoly } from './lowpoly'
import type { Sebe } from './galhos'
import { FLORESTA, montarFloresta } from './floresta'

const IMAGENS = import.meta.glob('/texturas/{grama,cascalho,pedra,cinza}.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>
const carregador = new THREE.TextureLoader()
function textura(nome: string) {
  const t = carregador.load(IMAGENS[`/texturas/${nome}.png`])
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** O chão (13/dez): um ponto por metro onde se anda (o relevo e as bases dos prédios batem com a altura do Matheus) e um a
 *  cada CHAO.fora m além de CHAO.dentro m do centro, onde a névoa já esconde (eram 80 mil triângulos, um por meio metro
 *  quadrado até a beira do mundo). */
const CHAO = { dentro: 48, fora: 4 }
function malhaDoChao() {
  const lado: number[] = [] // de dentro para fora, de um lado; o outro é o espelho
  for (let x = 1; x <= CHAO.dentro; x++) lado.push(x)
  for (let x = CHAO.dentro + CHAO.fora; x <= TAM / 2; x += CHAO.fora) lado.push(x)
  const xs = [...lado.map((x) => -x).reverse(), 0, ...lado]
  const n = xs.length, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx: number[] = []
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = xs[i], z = xs[j]
    pos.set([x, altura(x, z), z], k * 3); uv.set([i / (n - 1), 1 - j / (n - 1)], k * 2)
    if (i < n - 1 && j < n - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

/** O tamanho do mundo (m), a cerca e a praça. */
const TAM = 200, CERCA = 37, PRACA = 18, ANEL = 23, PORTAO = 2.1

// o sorteio fixo: o mesmo cemitério toda vez
function sorteador(semente: number) { let a = semente; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/** O relevo em pinceladas (11/dez): um círculo (o centro, o raio em m) que sobe (ou desce, h < 0) com a borda suave. É o
 *  que o pincel de relevo do criador de mapas gravaria um dia (a ideia: segurar o botão num círculo e o chão sobe).
 *  Dentro da cerca, morros baixos entre as covas (o Matheus pisa); fora, o barranco ao norte. */
export const PINCELADAS: { x: number; z: number; r: number; h: number }[] = [
  { x: -31, z: -2, r: 6, h: 1.3 }, // a colina a oeste, entre as covas
  { x: -21, z: 24, r: 6, h: 1 },
  { x: -16, z: -28, r: 5, h: 0.8 },
  { x: 12, z: 31, r: 5, h: 0.9 }, // perto do portão
  { x: 20, z: 21, r: 4.5, h: -0.8 }, // a depressão a leste
  { x: 0, z: -52, r: 13, h: 4 }, { x: -15, z: -46, r: 8, h: 3 }, { x: 14, z: -47, r: 8, h: 2.5 }, // o barranco ao norte
]
const pincel = (x: number, z: number) => {
  let h = 0
  for (const p of PINCELADAS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) h += p.h * 0.5 * (1 + Math.cos((Math.PI * d) / p.r)) }
  return h
}

/** O chão sem as bases dos prédios: plano dentro da cerca (com um ondular leve e as pinceladas), morros fora dela. */
function relevo(x: number, z: number) {
  const r = Math.hypot(x, z)
  const leve = 0.12 * Math.sin(x * 0.31) * Math.cos(z * 0.27) * THREE.MathUtils.smoothstep(r, PRACA, ANEL)
  const morro = THREE.MathUtils.smoothstep(r, CERCA + 6, 90) * (7 + 3 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06))
  return leve + morro + pincel(x, z)
}

/** O mausoléu grande, a oeste, de frente para a praça: o lugar e o giro (o piso de dentro e a colisão seguem). */
const MAUSOLEU = { x: -24, z: -18, gy: Math.atan2(24, 18) }

/** As bases planas dos prédios (11/dez: o barranco subia por dentro da capela, que saiu): o retângulo do prédio (o centro, o giro,
 *  as meias medidas com os degraus) fica na altura do chão da porta, e a borda volta ao relevo em BORDA m. */
const BORDA = 2
const BASES = ([
  [0, 0, 0, 6.2, 10.9], // a igreja, no meio (12/dez)
  [MAUSOLEU.x + Math.sin(MAUSOLEU.gy) * 0.6, MAUSOLEU.z + Math.cos(MAUSOLEU.gy) * 0.6, MAUSOLEU.gy, 2.9, 3.2], // o mausoléu grande
  [27, -6, Math.atan2(-27, 6), 1.4, 1.6], // o pequeno
  ...[[-31, 14], [30, 15], [14, -29]].map(([x, z]) => [x, z, Math.atan2(-x, -z), 0.7, 0.7]), // os anjos
] as const).map(([x, z, gy, mx, mz]) => ({ x, z, gy, mx, mz, h: relevo(x + Math.sin(gy) * (mz + 0.5), z + Math.cos(gy) * (mz + 0.5)) }))

/** A altura do chão: o relevo, com as bases dos prédios aplainadas. */
export function altura(x: number, z: number) {
  let h = relevo(x, z)
  for (const b of BASES) {
    const dx = x - b.x, dz = z - b.z, c = Math.cos(b.gy), s = Math.sin(b.gy)
    const fora = Math.max(Math.abs(dx * c - dz * s) - b.mx, Math.abs(dx * s + dz * c) - b.mz, 0) // a distância até o retângulo
    if (fora < BORDA) h = THREE.MathUtils.lerp(h, b.h, 1 - THREE.MathUtils.smoothstep(fora, 0, BORDA))
  }
  return h
}

/** Onde o Matheus pisa: o chão, e dentro do mausoléu o piso e os degraus, na altura do modelo
 *  (tools/blender/cemiterio.py, mausoleu). x e z viram o referencial dele (a frente é +z). */
export function piso(mx: number, mz: number) {
  const h = altura(mx, mz)
  for (const p of PISOS) {
    const dx = mx - p.x, dz = mz - p.z, c = Math.cos(p.gy), s = Math.sin(p.gy)
    const d = p.altura(dx * c - dz * s, dx * s + dz * c)
    if (d !== null) return h - 0.03 + d
  }
  return h
}

/** Os pisos dos prédios onde se entra: o lugar, o giro e a altura do piso no referencial do modelo (null = fora dele).
 *  Os números são os dos modelos (tools/blender/cemiterio.py, mausoleu e igreja); a frente é +z. */
const PISOS: { x: number; z: number; gy: number; altura(x: number, z: number): number | null }[] = [
  { ...MAUSOLEU, altura(x, z) {
    const ax = Math.abs(x)
    if (ax > 2.5 || z < -3.1 || z > 3.7) return null
    if (z <= 2.3) return 0.32
    if (ax > 1.5) return null
    return z < 2.8 ? 0.3 : z < 3.25 ? 0.2 : 0.1
  } },
  { x: 0, z: 0, gy: 0, altura(x, z) { // a igreja: a nave, o altar em dois degraus no fundo, a soleira e os 4 degraus da porta
    const ax = Math.abs(x)
    if (ax <= 4.2 && z >= -9.8 && z <= 9.0) return ax <= 2.45 && z <= -6.6 ? (z <= -7.4 ? 0.8 : 0.6) : 0.41
    if (z > 9.0 && z <= 10.6) {
      for (let k = 3; k >= 0; k--) if (ax <= (4.6 - 0.3 * k) / 2 && z <= 10.6 - 0.4 * k) return 0.1 * (k + 1)
    }
    return null
  } },
]

/** Um ponto de ligação da cerca: um pilar (a grade entra no corpo dele). */
interface Poste { x: number; z: number }
const MEIO_PILAR = 0.25 // a grade entra até aqui no pilar (o corpo tem 0,28 de meia largura)

/** A cerca que se liga sozinha (12/dez, a pedido: como as grades do Minecraft): entre dois pontos de ligação seguidos,
 *  uma reta cheia de grades iguais, esticadas para fechar o vão (a grade tem 1 m; cada uma fica entre 0,67 e 1,5 m), da
 *  face de um pilar à do outro. Os pilares podem estar tortos ou fora de linha: a grade segue a reta entre eles. */
export function ligarCerca(postes: Poste[]): { x: number; z: number; gy: number; largura: number }[] {
  const out: { x: number; z: number; gy: number; largura: number }[] = []
  for (let i = 0; i + 1 < postes.length; i++) {
    const p = postes[i], q = postes[i + 1]
    let dx = q.x - p.x, dz = q.z - p.z
    const d = Math.hypot(dx, dz); dx /= d; dz /= d
    const ini = MEIO_PILAR, vao = d - 2 * MEIO_PILAR
    if (vao < 0.2) continue
    const n = Math.max(1, Math.round(vao)), larg = vao / n
    for (let k = 0; k < n; k++) {
      const t = ini + larg * (k + 0.5)
      out.push({ x: p.x + dx * t, z: p.z + dz * t, gy: Math.atan2(-dz, dx), largura: larg })
    }
  }
  return out
}

export interface Cemiterio {
  grupo: THREE.Group; descartar(): void
  /** As caixas que seguram o Matheus no passeio (a colisão do jogo, world/colisao.ts): uma por cópia, do tamanho do modelo. */
  caixas: Caixa[]
  /** As cópias dos pinheiros (os raminhos que balançam vão nelas: galhos.ts). */
  pinheiros: THREE.Matrix4[]
  /** As sebes do jardim, só no low poly: a geometria de cada tipo e as cópias (os raminhos de folhas: galhos.ts). */
  sebes: Sebe[]
  /** Onde está cada cópia de cada modelo (os corvos procuram onde pousar: corvos.ts). */
  copias: Map<string, THREE.Matrix4[]>
  /** O chão em (x, z) é grama (não a pedra, a terra da praça nem a cova)? Onde a grama nasce. */
  ehGrama(x: number, z: number): boolean
}

// o que bate só no tronco (a copa e os galhos passam por cima da cabeça), com a meia largura dele (m); e o que não bate
const TRONCO: Record<string, number> = { 'arvore-grande': 0.5, 'arvore-seca': 0.22, pinheiro: 0.18 }
/** Os modelos ocos, onde se entra: as caixas das paredes (no referencial do modelo, x, z, as meias medidas e o alto) no
 *  lugar da caixa inteira; o vão da porta fica livre. */
const OCO: Record<string, [number, number, number, number, number][]> = {
  // as passagens do jardim: só os lados seguram, o vão passa
  'cerca-viva-arco': [[-0.9, 0, 0.3, 0.3, 2.3], [0.9, 0, 0.3, 0.3, 2.3]],
  'arco-rosas': [[-0.95, 0, 0.25, 0.25, 2.7], [0.95, 0, 0.25, 0.25, 2.7]],
  mausoleu: [
    [0, -2.625, 2.2, 0.18, 3.3], [-2.03, -0.4, 0.18, 2.4, 3.3], [2.03, -0.4, 0.18, 2.4, 3.3], // o fundo e os lados
    [-1.45, 1.83, 0.75, 0.18, 3.3], [1.45, 1.83, 0.75, 0.18, 3.3], [-1.1, 2.1, 0.26, 0.17, 3.1], [1.1, 2.1, 0.26, 0.17, 3.1], // a frente e as pilastras
    [-2.35, 2.15, 0.43, 0.43, 4.7], [2.35, 2.15, 0.43, 0.43, 4.7], [-2.35, -2.95, 0.43, 0.43, 4.7], [2.35, -2.95, 0.43, 0.43, 4.7], // os pilares
    [-1.85, 3.0, 0.3, 0.7, 0.5], [1.85, 3.0, 0.3, 0.7, 0.5], // os blocos das velas
    [0, -1.4, 0.54, 1.07, 1.05], [0, -2.3, 1.3, 0.15, 0.9], // o sarcófago e o banco
    [-0.47, 1.4, 0.05, 0.33, 2.2], [0.5, 1.4, 0.05, 0.33, 2.2], // as folhas da porta, abertas para dentro
  ],
  igreja: [
    [-4.5, -1.0, 0.3, 9.4, 7], [4.5, -1.0, 0.3, 9.4, 7], [0, -10.1, 4.8, 0.3, 7], // os lados e o fundo
    [-3.1, 8.1, 1.2, 0.3, 7], [3.1, 8.1, 1.2, 0.3, 7], [-1.53, 8.4, 0.38, 0.6, 7], [1.53, 8.4, 0.38, 0.6, 7], // a fachada e o portal
    [-4.95, 8.2, 0.8, 0.8, 11], [4.95, 8.2, 0.8, 0.8, 11], [-4.85, -10.2, 0.63, 0.63, 9], [4.85, -10.2, 0.63, 0.63, 9], // as quinas
    ...[3.5, -1, -5.5].flatMap((z) => [[-5.45, z, 0.75, 0.5, 7], [5.45, z, 0.75, 0.5, 7], [-2.7, z, 0.48, 0.48, 6.5], [2.7, z, 0.48, 0.48, 6.5]] as [number, number, number, number, number][]), // os contrafortes e as colunas
    [-2.75, 9.9, 0.28, 0.25, 0.5], [2.75, 9.9, 0.28, 0.25, 0.5], // os blocos das velas
    [-1.0, 7.31, 0.06, 0.55, 2.8], [1.0, 7.31, 0.06, 0.55, 2.8], // as folhas da porta, abertas para dentro
  ],
}
/** Os modelos que só existem no low poly (no estilo Blocos ficam de fora). */
const SO_LOWPOLY = new Set(['igreja', 'vitral', 'vitral-quebrado', 'banco-igreja', 'tumulo', 'tumulo-tampa', 'crucifixo', 'estandarte',
  'arandela', 'tapete', 'velas-chao', 'entulho-pedra', 'arbusto', 'arbusto-pequeno', 'arbusto-flores', 'roseira', 'canteiro', 'cerca-viva', 'cerca-viva-arco',
  'cerca-viva-canto', 'cerca-viva-quebrada', 'cerca-viva-pilar', 'chafariz', 'estatua-encapuzada', 'estatua-santa', 'banco-jardim',
  'bebedouro', 'arco-rosas', 'poste-jardim', 'meio-fio'])
const PASSA = new Set(['roseira', 'meio-fio', 'vitral', 'vitral-quebrado', 'tumulo-tampa', 'crucifixo', 'estandarte', 'arandela', 'tapete', 'velas-chao', 'pa', 'picareta', 'monte-terra', 'cova-aberta'])

/** estilo 'lowpoly': os modelos que têm versão do Blender (dev/prototipo/lowpoly.ts) entram no lugar dos do Blockbench. */
export function montarCemiterio(ar: Ar, estilo: 'blocos' | 'lowpoly' = 'blocos'): Cemiterio {
  const sorte = sorteador(7)
  const grupo = new THREE.Group(), descartes: { dispose(): void }[] = []

  // ---- os tipos do chão: uma imagem de 2 pixels por metro. r = a pedra (o anel, os caminhos e as calçadas), g = a terra
  // (o pé das sebes), b = a cova (a terra mexida); o resto é grama (o jardim no meio)
  const N = TAM * 2, dados = new Uint8Array(N * N * 4)
  const px = (x: number, z: number) => [Math.floor((x + TAM / 2) * 2), Math.floor((z + TAM / 2) * 2)]
  const pintarRoda = (cx: number, cz: number, raio: number, canal: number) => {
    for (let z = cz - raio; z <= cz + raio; z += 0.25) for (let x = cx - raio; x <= cx + raio; x += 0.25) {
      if (Math.hypot(x - cx, z - cz) <= raio) { const [i, j] = px(x, z); dados[(j * N + i) * 4 + canal] = 255 }
    }
  }
  const pintarRet = (cx: number, cz: number, larg: number, comp: number, giro: number, canal: number) => {
    const c = Math.cos(giro), s = Math.sin(giro), raio = Math.hypot(larg, comp) / 2 + 0.5
    for (let z = cz - raio; z <= cz + raio; z += 0.25) for (let x = cx - raio; x <= cx + raio; x += 0.25) {
      const dx = x - cx, dz = z - cz, u = dx * c - dz * s, v = dx * s + dz * c
      if (Math.abs(u) <= larg / 2 && Math.abs(v) <= comp / 2) { const [i, j] = px(x, z); if (i >= 0 && j >= 0 && i < N && j < N) dados[(j * N + i) * 4 + canal] = 255 }
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / 2 - TAM / 2 + 0.25, z = j / 2 - TAM / 2 + 0.25, r = Math.hypot(x, z), k = (j * N + i) * 4
    const caminho = Math.abs(x) < 2.3 && z > PRACA && r < CERCA + 14
    if ((r > PRACA && r < ANEL) || caminho) dados[k] = 255
  }
  const tipos = new THREE.DataTexture(dados, N, N, THREE.RGBAFormat)
  tipos.magFilter = tipos.minFilter = THREE.LinearFilter; tipos.needsUpdate = true

  // ---- as cópias de cada modelo do Blockbench: o pé no ponto (x, z) do chão, o giro e o tamanho
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), t = new THREE.Vector3()
  const copias = new Map<string, THREE.Matrix4[]>()
  const por = (nome: string, x: number, z: number, gy = 0, gx = 0, gz = 0, esc = 1, escX = esc, dy = 0) => {
    e.set(gx, gy, gz, 'YXZ'); q.setFromEuler(e)
    const lista = copias.get(nome) ?? []; copias.set(nome, lista)
    lista.push(m.compose(p.set(x, altura(x, z) - 0.03 + dy, z), q, t.set(escX, esc, esc)).clone())
  }
  /** Um ponto do modelo (em m, no referencial dele) no mundo: onde fica a vela, o vidro. */
  const noMundo = (x: number, z: number, gy: number, local: [number, number, number]) => new THREE.Vector3(...local).applyAxisAngle(new THREE.Vector3(0, 1, 0), gy).add(t.set(x, altura(x, z), z))
  const lampioes: THREE.Vector3[] = []
  const LAPIDES = ['lapide-arredondada', 'lapide-reta', 'lapide-quebrada', 'lapide-arredondada', 'lapide-reta', 'lapide-bruta', 'lapide-corvo', 'lapide-cordeiro', 'cruz', 'cruz', 'cruz-celtica', 'cruz-caida', 'cruz-madeira']
  // o que ocupa lugar no anel das covas: os mausoléus, o anjo, a árvore grande e a cova aberta
  const OCUPADO: [number, number, number][] = [[-24, -18, 5], [27, -6, 3.5], [22, -18, 5], [29, 9, 3], [-31, 14, 2], [30, 15, 2], [14, -29, 2]]

  // as covas: anéis entre a pedra e a cerca, de frente para a praça; os caminhos ficam livres
  const norte = sorteador(7)
  for (const r of [26, 29.5, 33]) {
    const passo = 2.4 / r
    for (let a = 0; a < Math.PI * 2; a += passo) {
      const x = Math.sin(a) * r, z = Math.cos(a) * r
      // o caminho do portão fica livre; no norte, onde era o caminho da capela, covas de outro sorteio; e os buracos de um
      // cemitério velho
      const s = Math.abs(x) >= 4.5 ? sorte : z < 0 ? norte : null
      if (!s || s() < 0.22) continue
      if (OCUPADO.some(([ox, oz, raio]) => Math.hypot(x - ox, z - oz) < raio)) continue
      const gy = Math.atan2(-x, -z), tomba = (s() - 0.5) * 0.3, lado = (s() - 0.5) * 0.2
      por(LAPIDES[Math.floor(s() * LAPIDES.length)], x, z, gy, tomba, lado, 0.9 + s() * 0.25)
      if (s() < 0.6) pintarRet(x - Math.sin(a) * 1.2, z - Math.cos(a) * 1.2, 0.9, 1.9, gy, 2) // a terra da cova, na frente
    }
  }
  // a cerca: um pilar a cada 6 m e a grade (um modelo por metro) entre eles; o portão ao sul (z+), entre dois pilares
  // com lampião (a lâmpada no vidro deles). Os postes em volta, do lampião da direita do portão ao da esquerda, com o
  // passo acertado para dar certo nas duas pontas (13/dez: o primeiro e o último ficavam grudados nos lampiões)
  const portaoA = Math.asin(PORTAO / CERCA), volta = Math.PI * 2 - portaoA * 2, nCerca = Math.round(volta / (6 / CERCA))
  const postes: Poste[] = [{ x: PORTAO, z: CERCA }]
  for (let i = 1; i < nCerca; i++) {
    const a = portaoA + (i * volta) / nCerca, x = Math.sin(a) * CERCA, z = Math.cos(a) * CERCA
    postes.push({ x, z }); por('pilar', x, z, a)
  }
  postes.push({ x: -PORTAO, z: CERCA })
  for (const g of ligarCerca(postes)) por('grade', g.x, g.z, g.gy, 0, 0, 1, g.largura)
  for (const s of [-1, 1]) { por('pilar-lampiao', s * PORTAO, CERCA); lampioes.push(new THREE.Vector3(s * PORTAO, altura(s * PORTAO, CERCA) + 2.3, CERCA)) }
  por('portao', 0, CERCA, 0, 0, 0, 1, (PORTAO * 2 - 0.6) / 2.6)
  // os mausoléus: o grande a oeste, de frente para a praça (a lâmpada nas velas da escada, que alcança o interior), o
  // pequeno a leste
  // a igreja no meio, de frente para o portão (12/dez), e os vitrais nas janelas (modelos à parte: o vitral-quebrado
  // entra no lugar na cena dos corvos): 4 de cada lado e os 3 do fundo
  por('igreja', 0, 0)
  for (const s of [-1, 1]) for (const zj of [5.8, 1.25, -3.25, -7.8]) por('vitral', s * 4.5, zj, Math.PI / 2, 0, 0, 1, 1, 1.8)
  for (const [xj, ex, ez, dy] of [[0, 0.923, 0.978, 2.0], [-1.6, 0.692, 0.733, 2.2], [1.6, 0.692, 0.733, 2.2]]) por('vitral', xj, -10.1, 0, 0, 0, ez, ex, dy)
  // o interior (12/dez, lote 2): os bancos (uns faltando, uns tortos, um caído no corredor do lado), o tapete, os
  // estandartes nas colunas, as arandelas entre as janelas, o túmulo do Mestre no altar com a tampa fechada e o crucifixo
  // deitado no pano dentro dele, as velas no chão e o entulho. O piso da nave fica a 0,41 m e o alto do altar a 0,8.
  const NAVE = 0.41, ALTAR = 0.8
  for (const s of [-1, 1]) for (const z of [6.8, 5.7, 4.6, 3.5, 2.4, 1.3, 0.2, -0.9, -2.0, -3.1, -4.2]) {
    if ((s > 0 && z === 2.4) || (s < 0 && z === -3.1)) continue
    const torto = s < 0 && z === 4.6 ? 0.25 : s > 0 && z === -0.9 ? -0.2 : 0
    por('banco-igreja', s * 1.4 + torto * 0.4, z, Math.PI + torto, 0, 0, 1, 1, NAVE)
  }
  por('banco-igreja', 3.6, -2.6, Math.PI / 2 + 0.2, -1.4, 0, 1, 1, NAVE + 0.32)
  por('tapete', 0, 0.6, 0, 0, 0, 1, 1, NAVE)
  for (const s of [-1, 1]) for (const z of [3.5, -1, -5.5]) {
    por('estandarte', s * 2.32, z, Math.PI / 2, 0, 0, 1, 1, NAVE + 2.4)
    por('arandela', s * 4.2, z, -s * Math.PI / 2, 0, 0, 1, 1, NAVE + 2.4)
  }
  por('tumulo', 0, -8.6, 0, 0, 0, 1, 1, ALTAR)
  por('tumulo-tampa', 0, -8.6, 0, 0, 0, 1, 1, ALTAR + 1.06)
  por('crucifixo', 0.3, -8.6, Math.PI / 2 + 0.1, -Math.PI / 2, 0, 1, 1, ALTAR + 0.645)
  for (const [x, z, dy] of [[-1.7, -7.6, ALTAR], [1.7, -7.7, ALTAR], [-1.9, -9.4, ALTAR], [1.8, -9.3, ALTAR], [-2.0, -6.8, 0.6], [2.1, -6.85, 0.6],
    [2.3, 3.0, NAVE], [-2.3, -1.5, NAVE], [1.7, 7.3, NAVE], [-3.6, 6.0, NAVE]]) por('velas-chao', x, z, x * z, 0, 0, 1, 1, dy)
  for (const [x, z] of [[3.6, 5.0], [-3.7, -4.0], [3.5, -7.5]]) por('entulho-pedra', x, z, x + z, 0, 0, 1, 1, NAVE)
  // a lâmpada nas velas do altar, em volta do túmulo (a da capela, que saiu, veio para cá);
  // alcança a nave e sai pela porta
  lampioes.push(noMundo(0, 0, 0, [0, 2.1, -7.4]))
  // ---- o jardim em volta da igreja (12/dez, lote 4: a vista de cima das referências, apertada no que cabe). A praça
  // virou gramado: a calçada de pedra em volta da igreja; na frente, a pracinha redonda com o chafariz (quem entra pelo
  // portão vê o chafariz e a igreja atrás); os caminhos dos lados passam na cerca viva por baixo dos arcos; atrás, o
  // caminho até o anel, por baixo do arco de rosas. Os lados se espelham com uma diferença em cada um (a santa e a
  // encapuzada, o bebedouro e a roseira, o banco de um lado e do outro do caminho, a sebe falhada a oeste)
  pintarRet(0, 0, 15.2, 24.8, 0, 0) // a calçada (e embaixo da igreja: a grama não atravessa o piso)
  pintarRoda(0, 14.5, 3.4, 0) // a pracinha do chafariz
  pintarRet(0, -15.2, 2.4, 5.6, 0, 0) // o caminho de trás
  const L = -Math.PI / 2
  por('chafariz', 0, 14.5, Math.PI / 8); por('anjo', 0, 14.5, Math.PI, 0, 0, 0.3, 0.3, 1.62)
  por('arco-rosas', 0, -16)
  for (const s of [-1, 1]) {
    const v = s * L // de frente para a igreja
    pintarRet(s * 12.8, 0, 10.4, 2.4, 0, 0) // o caminho do lado
    pintarRet(s * 15, 0, 1.2, 15.8, 0, 1); pintarRet(s * 3.8, -13.3, 3.6, 1.1, 0, 1); pintarRet(s * 2.2, -13.9, 1.1, 1.6, 0, 1) // o pé das sebes
    // a sebe do lado, com o arco no caminho e os pilares nas pontas; os postes na passagem
    for (const z of [-6.2, -4.2, -2.2, 2.2, 4.2, 6.2]) por(s < 0 && z === -4.2 ? 'cerca-viva-quebrada' : 'cerca-viva', s * 15, z, v)
    por('cerca-viva-arco', s * 15, 0, v)
    for (const z of [-7.5, 7.5]) por('cerca-viva-pilar', s * 15, z, v)
    for (const z of [-1.7, 1.7]) por('poste-jardim', s * 14.1, z)
    // as pontas (12/dez, a pedido): da ponta reta, a sebe segue em arco pela borda do gramado, para a frente e para trás,
    // e termina num pilar; fecha os cantos sem fechar a passagem do meio
    const R = 16.9, passo = 2 * Math.asin(1 / R), ini = Math.atan2(7.8, 15)
    const naBorda = (a: number, lado: number) => { const x = s * R * Math.cos(a), z = lado * R * Math.sin(a); return [x, z, -Math.atan2(z, x) - Math.PI / 2] }
    for (const lado of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const [x, z, gy] = naBorda(ini + (k + 0.5) * passo, lado)
        por(s < 0 && lado > 0 && k === 2 ? 'cerca-viva-quebrada' : 'cerca-viva', x, z, gy); pintarRet(x, z, 2.1, 1.2, gy, 1)
      }
      const [x, z, gy] = naBorda(ini + 4 * passo + Math.asin(0.3 / R), lado)
      por('cerca-viva-pilar', x, z, gy)
    }
    // o gramado do lado: os canteiros junto à parede, a estátua, o banco virado para o caminho, os arbustos na sebe
    for (const z of [-8, -5, 5, 8]) por('canteiro', s * 8.7, z, v)
    por(s > 0 ? 'estatua-santa' : 'estatua-encapuzada', s * 11.8, -6.5, v)
    por(s > 0 ? 'bebedouro' : 'roseira', s * 11.8, 6.5, s)
    por('banco-jardim', s * 11, s * 2.1, s > 0 ? Math.PI : 0)
    for (const [z, nome] of [[-7.6, 'arbusto'], [-3.6, 'arbusto-flores'], [3.6, 'arbusto-flores'], [7.6, 'arbusto']] as const) por(nome, s * 13.4, z, z * s)
    for (const z of [-9.5, 9.5]) por('arbusto-pequeno', s * 10.5, z, z)
    for (const z of [-2.3, 2.3]) por('roseira', s * 9.2, z, z + s)
    for (let k = 0; k < 6; k++) for (const z of [-1.3, 1.3]) por('meio-fio', s * (8.1 + k), z, 0)
    // a frente: os arbustos em volta da pracinha, um canteiro e os postes na entrada do jardim
    por('arbusto-flores', s * 4.6, 16.2, s); por('arbusto', s * 5.2, 13.2, s * 2); por('arbusto-pequeno', s * 9.6, 11, s)
    por('canteiro', s * 7.6, 13.4, 0); por('poste-jardim', s * 2.9, 17.4)
    // atrás: os cantos de sebe na boca do caminho, as roseiras, o meio-fio do caminho
    por('cerca-viva-canto', s * 2.2, -13.3, s > 0 ? 0 : Math.PI / 2); por('cerca-viva', s * 4.3, -13.3, 0)
    por('roseira', s * 3.5, -15.5, s); por('roseira', s * 6, -14.6, 2 * s); por('arbusto-pequeno', s * 7.4, -13.2, s)
    for (let z = -13; z >= -17; z--) por('meio-fio', s * 1.3, z, L)
  }
  por('mausoleu', MAUSOLEU.x, MAUSOLEU.z, MAUSOLEU.gy); lampioes.push(noMundo(MAUSOLEU.x, MAUSOLEU.z, MAUSOLEU.gy, [0, 0.9, 2.6]))
  por('mausoleu-pequeno', 27, -6, Math.atan2(-27, 6))
  // os anjos que choram
  for (const [x, z] of [[-31, 14], [30, 15], [14, -29]]) por('anjo', x, z, Math.atan2(-x, -z))
  // a árvore grande a nordeste; as secas e os tocos, mais dentro da cerca que fora
  por('arvore-grande', 22, -18, 2.2)
  for (let i = 0; i < 14; i++) { const a = sorte() * Math.PI * 2, r = i < 3 ? 34 + sorte() * 2 : 40 + sorte() * 20; por(i % 4 === 3 ? 'toco' : 'arvore-seca', Math.sin(a) * r, Math.cos(a) * r, sorte() * 6.3, 0, 0, 0.8 + sorte() * 0.6) }
  // os pinheiros em volta, só numa faixa perto da cerca (13/dez: daí para fora, a floresta de planos: floresta.ts); o
  // caminho do portão fica aberto
  for (let i = 0; i < 70; i++) {
    const a = sorte() * Math.PI * 2, r = 48 + sorte() * (FLORESTA.de - 48), x = Math.sin(a) * r, z = Math.cos(a) * r
    if (z > 0 && Math.abs(x) < 7) continue
    por('pinheiro', x, z, sorte() * 6.3, 0, 0, 1.2 + sorte() * 0.9)
  }
  // a cova aberta a leste: o caixão encostado, o monte de terra e a pá fincada
  pintarRet(29, 9, 3.2, 3.6, -1.2, 2)
  // embaixo do mausoléu, pedra: a grama não atravessa o piso de dentro, e na frente dos degraus fica o calçamento
  pintarRet(MAUSOLEU.x + Math.sin(MAUSOLEU.gy) * 0.5, MAUSOLEU.z + Math.cos(MAUSOLEU.gy) * 0.5, 5.8, 8.6, MAUSOLEU.gy, 0)
  por('cova-aberta', 29, 9, -1.2); por('caixao', 30.2, 7.6, -1.2, -0.45, 0.1); por('monte-terra', 27.4, 10.6, -0.6); por('pa', 28.2, 11.9, 0.4, 0.15, 0.1)
  por('picareta', -26, -14.2, 1.1, 0.2)

  // ---- o chão: o relevo numa malha só
  const geo = malhaDoChao()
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
  const floresta = montarFloresta(ar, altura); grupo.add(floresta.malha); descartes.push({ dispose: floresta.descartar })
  grupo.add(chao); descartes.push(geo, matChao, tipos, ...Object.values(extra).map((v) => v.value).filter((v): v is THREE.Texture => v instanceof THREE.Texture))

  // ---- os modelos do Blockbench: cada um, uma malha de cópias com a textura dele; o que brilha (luz_), outra.
  // Os do Blender (12/dez, medido: cada malha à parte era o que pesava, não os pixels) dividem o atlas e o material, e
  // os que não se mexem viram uma malha só por bloco de 16 m (uma chamada de desenho por bloco, e a placa ainda corta os
  // blocos fora da vista); ficam em cópias os que se repetem muito (a cerca, os pilares, os pinheiros), os que a cena
  // move (a tampa, o crucifixo, os vitrais) e os de shader próprio (a água, as flores)
  const caixas: Caixa[] = []
  const lp0 = estilo === 'lowpoly'
  const mats = new Map<string, THREE.Material>()
  const material = (chave: string, fazer: () => THREE.Material) => { let m = mats.get(chave); if (!m) { m = fazer(); mats.set(chave, m); descartes.push(m) } return m }
  const blocos = new Map<string, THREE.BufferGeometry[]>()
  const conteudo = new Map<string, Record<string, number>>() // o que cada bloco juntou: triângulos por modelo (o gravador de desempenho mostra)
  for (const [nome, lista] of copias) {
    if (estilo !== 'lowpoly' && SO_LOWPOLY.has(nome)) continue // não têm modelo do Blockbench
    const corpo: THREE.BufferGeometry[] = [], luz: THREE.BufferGeometry[] = [], vidro: THREE.BufferGeometry[] = [], recorte: THREE.BufferGeometry[] = []
    const lp = estilo === 'lowpoly' ? lowpoly(nome) : undefined
    let mapa: THREE.Texture | null
    if (lp) {
      corpo.push(lp.geo.clone()); mapa = lp.mapa
      if (lp.luz) luz.push(lp.luz.clone())
      if (lp.vidro) vidro.push(lp.vidro.clone())
      if (lp.recorte) recorte.push(lp.recorte.clone())
    }
    else {
      const bb = montarBB(arquivoModelo(`cemiterio/${nome}`))
      bb.raiz.updateMatrixWorld(true)
      bb.raiz.traverse((o) => { if (o instanceof THREE.Mesh) (o.material === bb.luz ? luz : corpo).push(o.geometry.clone().applyMatrix4(o.matrixWorld)) })
      mapa = (bb.material as THREE.MeshStandardMaterial).map
      bb.material.dispose(); bb.luz.dispose()
    }
    // as caixas de colisão: a caixa do modelo (no espaço dele) girada e escalada por cópia
    if (OCO[nome]) for (const mm of lista) {
      mm.decompose(p, q, t); e.setFromQuaternion(q, 'YXZ')
      const c = Math.cos(e.y), s = Math.sin(e.y)
      for (const [ox, oz, hx, hz, alto] of OCO[nome]) caixas.push({ x: p.x + ox * c + oz * s, z: p.z - ox * s + oz * c, hx, hz, yaw: e.y, level: 0, y0: p.y - 1, y1: p.y + alto })
    } else if (!PASSA.has(nome)) {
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
    const fixo = lp0 && !EM_COPIAS.has(nome) && !AGUA.has(nome) && !BALANCA[nome]
    for (const [geos, tipo] of [[corpo, 0], [luz, 1], [vidro, 2], [recorte, 3]] as const) {
      if (!geos.length) continue
      const geo = geos.length > 1 ? juntar(geos) : geos[0]
      if (fixo) { // cada cópia, já no lugar, no balde do bloco dela
        const plana = geo.index ? geo.toNonIndexed() : geo
        for (const mm of lista) {
          const chave = `${Math.floor(mm.elements[12] / 16)},${Math.floor(mm.elements[14] / 16)},${tipo}`
          const balde = blocos.get(chave) ?? []; blocos.set(chave, balde)
          balde.push(plana.clone().applyMatrix4(mm))
          const c = conteudo.get(chave) ?? {}; conteudo.set(chave, c); c[nome] = (c[nome] ?? 0) + plana.attributes.position.count / 3
        }
        if (plana !== geo) plana.dispose()
        geo.dispose(); continue
      }
      const mat = !lp0 ? (tipo === 1 ? brilho(ar, mapa ?? null, 2.2) : materialDoModelo(ar, nome, mapa))
        : material(tipo === 1 ? 'brilho' : tipo === 2 ? 'vidro' : tipo === 3 ? 'recorte' : AGUA.has(nome) ? 'agua' : BALANCA[nome] ? nome : 'comum',
          () => (tipo === 0 ? materialDoModelo(ar, nome, mapa) : materialDoTipo(ar, tipo, mapa)))
      const malha = new THREE.InstancedMesh(geo, mat, lista.length); malha.name = nome + ['', '#luz', '#vidro', '#recorte'][tipo]
      lista.forEach((mm, i) => malha.setMatrixAt(i, mm))
      grupo.add(malha); descartes.push(geo)
      if (!lp0) descartes.push(mat)
    }
  }
  for (const [chave, geos] of blocos) {
    const tipo = Number(chave.slice(chave.lastIndexOf(',') + 1)), mapa = lowpoly('igreja')?.mapa ?? null
    const geo = juntar(geos)
    const malha = new THREE.Mesh(geo, material(['comum', 'brilho', 'vidro', 'recorte'][tipo],
      () => (tipo === 0 ? materialDoModelo(ar, '', mapa) : materialDoTipo(ar, tipo, mapa))))
    malha.name = 'bloco ' + chave; malha.userData.conteudo = conteudo.get(chave); grupo.add(malha); descartes.push(geo)
  }

  // ---- as 4 lâmpadas: os dois lampiões do portão e as velas do altar e do mausoléu (a quinta é a lamparina)
  lampioes.forEach((l, i) => ar.lampadas[i].set(l.x, l.y, l.z, 11))

  const ehGrama = (x: number, z: number) => {
    const [i, j] = px(x, z)
    if (i < 0 || j < 0 || i >= N || j >= N) return false
    const k = (j * N + i) * 4
    return !dados[k] && !dados[k + 1] && !dados[k + 2]
  }
  // as sebes e os arbustos ganham os raminhos de folhas que balançam (galhos.ts); o poste e o arco, a hera
  const sebes = estilo === 'lowpoly' ? ['cerca-viva', 'cerca-viva-arco', 'cerca-viva-canto', 'cerca-viva-quebrada', 'cerca-viva-pilar',
    'arbusto', 'arbusto-pequeno', 'arbusto-flores', 'poste-jardim', 'arco-rosas']
    .map((nome) => ({ geo: lowpoly(nome)!.geo, copias: copias.get(nome) ?? [], hera: HERA[nome] })) : []
  return { grupo, caixas, ehGrama, pinheiros: copias.get('pinheiro') ?? [], sebes, copias, descartar: () => descartes.forEach((d) => d.dispose()) }
}

/** O atlas dos objetos low poly (tools/blender/estilo.py, atlas): 8 colunas e 8 linhas (14/dez: com lugar para as
 *  estampas), uma célula por textura na ordem de FAMILIAS (célula = linha × 8 + coluna; a linha conta de cima, como o v
 *  do glTF). As que o shader mexe: o tecido (as rosas), as folhas e a água; e as folhas, com as flores ou não, ganham os
 *  raminhos (galhos.ts). flores: as células das estampas da roseira e dos lírios (cemiterio.py), pintadas com recorte.
 *  Mudou a ordem ou o tamanho lá, muda aqui. */
export const CEL = { tecido: 15, folhas: 16, agua: 17, folhasFlores: 20, flores: [38, 39, 46, 47, 48, 49] }
export const celula = (u: number, v: number) => Math.floor(v * 8) * 8 + Math.floor(u * 8)
export const GLSL_CELULA = 'float celula(vec2 uv) { vec2 c = floor(uv * 8.0); return c.y * 8.0 + c.x; }\n'

/** A água que corre (12/dez, a pedido): no chafariz e no bebedouro, a célula da água desliza dentro dela mesma (a textura
 *  dá a volta): a parada devagar, em duas camadas cruzadas (o brilho fica onde as duas acendem); os fios, as faces em pé,
 *  descem depressa. */
const AGUA = new Set(['chafariz', 'bebedouro'])
/** Os do Blender que ficam em cópias e não entram nos blocos: os muito repetidos e os que a cena dos corvos move. */
const EM_COPIAS = new Set(['grade', 'pilar', 'pinheiro', 'tumulo-tampa', 'crucifixo', 'vitral', 'vitral-quebrado'])
const COR_AGUA = /* glsl */ `vec3 base = texture2D(tMapa, vUvM).rgb;
  if (abs(celula(vUvM) - ${CEL.agua}.0) < 0.5) {
    vec2 c = floor(vUvM * 8.0), l = fract(vUvM * 8.0);
    vec2 corre = n.y < 0.5 ? vec2(0.0, -uT * 0.9) : vec2(uT * 0.035, uT * 0.05);
    vec3 a = texture2D(tMapa, (c + fract(l + corre)) / 8.0).rgb;
    vec3 b = texture2D(tMapa, (c + fract(l.yx - corre * 0.7 + 0.37)) / 8.0).rgb;
    base = max(a, b) * 1.35; // um pouco mais clara que a textura: à noite a água parada some
  }`

/** A hera do poste e do arco (14/dez, a pedido: eram bolas de folhas no modelo): os pontos onde ela se prende, no
 *  referencial do modelo (x, y para cima, z), e para onde os raminhos apontam (rad, no chão: para fora da coluna). */
const HERA: Record<string, [number, number, number, number][]> = {
  // subindo a coluna do poste em espiral, do pé até o anel
  'poste-jardim': [0, 1, 2, 3, 4, 5].map((k) => [Math.cos(k * 2.4) * 0.05, 0.42 + k * 0.17, Math.sin(k * 2.4) * 0.05, k * 2.4]),
  // pelas quinas das duas colunas de treliça e por cima do arco
  'arco-rosas': [
    ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((k): [number, number, number, number] => {
      const a = (k * 1.9 + (s > 0 ? 0.8 : 0)) % (Math.PI * 2)
      return [s * 0.95 + Math.cos(a) * 0.2, 0.7 + k * 0.42, Math.sin(a) * 0.2, a]
    })),
    [-0.45, 2.68, 0, Math.PI / 2], [0.1, 2.75, 0, -Math.PI / 2], [0.45, 2.68, 0, Math.PI / 2],
  ],
}

/** As flores que balançam (12/dez, a pedido): nos vértices, só o que a máscara pega (pela célula do atlas), mais quanto
 *  mais alto (de y0 a y1, no referencial do modelo: o pé fica preso); cada cópia no seu tempo. */
const BALANCA: Record<string, { mascara: string; y0: number; y1: number; forca: number }> = {
  'arbusto-flores': { mascara: 'true', y0: 0.3, y1: 0.9, forca: 0.02 }, // 14/dez: as flores pintadas: a copa toda balança
  roseira: { mascara: 'true', y0: 0.1, y1: 1.3, forca: 0.07 },
  canteiro: { mascara: 'true', y0: 0.2, y1: 0.7, forca: 0.05 },
  'arco-rosas': { mascara: `c == ${CEL.tecido}.0 || c == ${CEL.folhas}.0`, y0: 0.6, y1: 2.8, forca: 0.025 },
}
const RECORTE = new Set(['roseira', 'canteiro']) // os que têm flores pintadas em planos, com o vazio recortado
const mexer = (b: { mascara: string; y0: number; y1: number; forca: number }) => /* glsl */ `{
  float c = celula(uv);
  vec3 pe = vec3(0.0);
  #ifdef USE_INSTANCING
  pe = instanceMatrix[3].xyz;
  #endif
  float fase = pe.x * 1.7 + pe.z * 1.3 + position.x * 1.5 + position.z * 1.2;
  float peso = ((${b.mascara}) ? 1.0 : 0.0) * smoothstep(${b.y0.toFixed(2)}, ${b.y1.toFixed(2)}, position.y) * ${b.forca.toFixed(3)};
  vec2 v = normalize(uVento + 1e-4) * (0.6 + 0.4 * sin(uT * 1.6 + fase)) + vec2(sin(uT * 3.1 + fase * 1.3), cos(uT * 2.7 + fase)) * 0.5;
  transformed += vec3(v.x, 0.3 * sin(uT * 2.3 + fase), v.y) * peso;
}`

/** O material de um modelo: a textura dele com a luz pintada; a água e as flores ganham o movimento. O ar (a névoa, a
 *  manta e o halo) é contado nos vértices, como no chão (12/dez, medido: era o mais caro de cada pixel dos modelos, e as
 *  faces do Blender são cortadas em até 1 m, fino o bastante para a névoa macia; nas construções, em até 4 m, com a
 *  textura que se repete: GLSL_ATLAS); as lâmpadas continuam no pixel. A água e o que balança não repetem. */
function materialDoModelo(ar: Ar, nome: string, mapa: THREE.Texture | null) {
  const extra = { tMapa: { value: mapa } }, pars = 'uniform sampler2D tMapa;\n' + GLSL_CELULA, b = BALANCA[nome]
  if (AGUA.has(nome)) return pintado(ar, { chave: 'proto-modelo-agua', extra, pars, cor: COR_AGUA })
  if (b && RECORTE.has(nome)) {
    // as flores em planos (14/dez): o vazio da pintura sai (o 4º canal do atlas); a luz de cima, como a grama, para os
    // planos cruzados não acenderem cada um de um jeito; os dois lados
    const m = pintado(ar, { chave: 'proto-modelo-' + nome, extra, pars, mexe: mexer(b),
      cor: `vec4 tx = texture2D(tMapa, vUvM);\n  if (tx.a < 0.5) discard;\n  float cf = celula(vUvM);\n  if (${CEL.flores.map((c) => `cf == ${c}.0`).join(' || ')}) n = vec3(0.0, 1.0, 0.0);\n  vec3 base = tx.rgb;` })
    m.side = THREE.DoubleSide
    return m
  }
  if (b) return pintado(ar, { chave: 'proto-modelo-' + nome, extra, pars, cor: 'vec3 base = texture2D(tMapa, vUvM).rgb;', mexe: mexer(b) })
  return pintado(ar, { chave: 'proto-modelo', arNoVertice: true, extra, pars: 'uniform sampler2D tMapa;\n' + GLSL_ATLAS, cor: 'vec3 base = amostra(tMapa, vUvM).rgb;' })
}

/** Os materiais dos objetos do Blender além do de tudo (tipo 0): 1 o que acende (a chama das velas em dois quadros), 2 o
 *  vitral e 3 o recorte. O vitral (14/dez, a pedido: era aceso, amarelado): pintado com a luz da cena, como o resto, e
 *  meio transparente (vê-se o que está do outro lado); a transparência das estampas vem da pintura (a pedra pintada
 *  nele, os arquinhos e a rosácea, opaca), a do vidro que repete é 0,55; sem gravar a profundidade, para não esconder o
 *  que vem atrás. O recorte (a crista da igreja): o vazio da pintura sai, os dois lados, a luz de cima (como a grama). */
function materialDoTipo(ar: Ar, tipo: number, mapa: THREE.Texture | null) {
  if (tipo === 1) return brilho(ar, mapa, 2.2, true)
  const extra = { tMapa: { value: mapa } }, pars = 'uniform sampler2D tMapa;\n' + GLSL_ATLAS
  if (tipo === 3) {
    const m = pintado(ar, { chave: 'proto-recorte', arNoVertice: true, extra, pars,
      cor: 'vec4 tx = amostra(tMapa, vUvM);\n  if (tx.a < 0.5) discard;\n  n = vec3(0.0, 1.0, 0.0);\n  vec3 base = tx.rgb;' })
    m.side = THREE.DoubleSide
    return m
  }
  const m = pintado(ar, { chave: 'proto-vidro', arNoVertice: true, extra, pars,
    cor: 'vec4 tx = amostra(tMapa, vUvM);\n  diffuseColor.a = vUvM.x >= 50.0 ? 0.55 : tx.a;\n  vec3 base = tx.rgb;' })
  m.transparent = true; m.depthWrite = false
  return m
}

/** Junta as geometrias de um modelo numa só (o UV e as normais vêm junto). */
function juntar(geos: THREE.BufferGeometry[]) { const g = mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x))); geos.forEach((x) => x.dispose()); return g }

/** O tremor dos lampiões (a chama), a cada quadro. */
export function animarLampadas(ar: Ar, t: number) {
  const cor = AR.lampada
  ar.cores.slice(0, 4).forEach((c, i) => { const k = 0.88 + 0.08 * Math.sin(t * 9 + i * 2.1) + 0.04 * Math.sin(t * 23 + i * 5.3); c.set(cor.r * k, cor.g * k, cor.b * k) })
}

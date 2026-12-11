// Os corvos do cenário (12/dez): corvos de verdade, não as Gralhas (docs/cap2-sombra.md); só compõem o cemitério.
// - Pousados nas lápides, nas cruzes, nos pilares da cerca, no telhado da igreja, nos anjos e no mausoléu. O Matheus chega
//   perto ou atira por perto: eles grasnam e levantam voo (os vizinhos vão junto, um logo depois do outro), dão voltas
//   longe e, 20 s depois, voltam para o mesmo lugar e pousam (se ele ainda estiver ali, esperam mais um pouco no ar).
// - Uns poucos sempre no céu, dando voltas grandes.
// - Um tiro num deles: some numa nuvem de penas (os efeitos da Gralha), sem corpo nem sangue; o morto não volta.
// O modelo é o do Blender (modelos/lowpoly/corvo.glb: tools/blender/cemiterio.py), em partes com os nomes das pastas da
// Gralha. Aqui elas viram uma malha só com ossos (uma chamada de desenho por corvo; todos dividem a geometria e o
// material) e mexem com as contas da Gralha (game/enemies/gralha/animacao.ts: o bater de asas, planar, pousar, a cabeça
// aos trancos). A bala passa por eles (não param o tiro nem soltam orbe: não são inimigos).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { prepararMolas } from '../../game/corpo/molas'
import { animarGralha, pousar } from '../../game/enemies/gralha/animacao'
import { novosEfeitosGralha, passoEfeitosGralha, soltarPenas } from '../../game/enemies/gralha/efeitos'
import type { AsaDaGralha, Gralha } from '../../game/enemies/gralha/modelo'
import { MOLAS } from '../../game/enemies/gralha/numeros'
import { asaDePena, grasnado } from '../../game/enemies/gralha/sons'
import { somEm, type Tocar } from '../../game/enemies/sons'
import type { Alvejavel } from '../../game/weapons/bala'
import { pintado, type Ar } from './ar'
import { GLSL_CELULA, type Cemiterio } from './cemiterio'
import { lowpoly } from './lowpoly'

// os números (pontos de partida: ajustar andando). perto = o Matheus a menos disso (m) assusta; tiro = atirar a menos
// disso (m) assusta, e a bala passando a menos de `bala` m; vizinho = quem está a menos disso (m) de um que voou vai junto,
// `atraso` s depois (sorteado); volta = depois de quantos s ele volta ao poleiro (com o Matheus ainda perto, espera mais
// `espera` s); vel = o voo (m/s); vira = o quanto o rumo muda por s; decola = o arranque para longe e para cima (m/s);
// longe e alto = para onde foge (m do poleiro, m de altura); roda = o raio das voltas lá (m); acerto = a bala que passa
// a menos disso (m) do corpo mata; penas = quantas saem no tiro; pousa = o quanto o rumo muda por s na descida (firme: não
// passa do poleiro). No céu: quantos, a altura (m), o raio das voltas (m) e a velocidade
export const CORVOS = {
  perto: 4.5, tiro: 14, bala: 3, vizinho: 6, atraso: [0.1, 0.6], volta: 20, espera: 5,
  vel: 7, vira: 2.2, decola: [2.5, 3.5], longe: [18, 28], alto: [10, 16], roda: [6, 10], acerto: 0.28, penas: 18, pousa: 7,
  ceu: { n: 5, alto: [20, 32], raio: [22, 45], vel: [5, 7.5] },
} as const

// onde pousam: o modelo, quantas cópias dele (sorteadas) e o ponto no referencial dele (x, z; o alto vem do modelo)
const POLEIROS: [nome: string, n: number, x: number, z: number][] = [
  ['igreja', 1, 0, -4], ['igreja', 1, 0, 2], ['pilar', 4, 0, 0], ['lapide-reta', 2, 0, 0], ['lapide-arredondada', 2, 0, 0],
  ['lapide-bruta', 1, 0, 0], ['cruz', 2, 0, 0], ['cruz-celtica', 1, 0, 0], ['anjo', 1, 0, 0], ['mausoleu', 1, 0, 0],
]

// as partes (as pastas da Gralha) e de quem cada uma é filha
const ORDEM = ['corpo', 'pescoco', 'cabeca', 'bico_baixo', 'asa_e', 'asa_ponta_e', 'asa_d', 'asa_ponta_d', 'cauda', 'perna_e', 'perna_d'] as const
type NomeParte = (typeof ORDEM)[number]
const PAI: Record<NomeParte, NomeParte | null> = {
  corpo: null, pescoco: 'corpo', cabeca: 'pescoco', bico_baixo: 'cabeca', asa_e: 'corpo', asa_ponta_e: 'asa_e', asa_d: 'corpo', asa_ponta_d: 'asa_d',
  cauda: 'corpo', perna_e: 'corpo', perna_d: 'corpo',
}
const CELULA_LUZ = 18 // a célula do atlas que acende (o olho): tools/blender/estilo.py

type Estado = 'pousado' | 'fugindo' | 'voltando' | 'ceu' | 'morto'
interface Roda { c: THREE.Vector3; r: number; a: number; w: number; h: number }
interface Corvo {
  g: Gralha; malha: THREE.SkinnedMesh; estado: Estado
  p: THREE.Vector3; v: THREE.Vector3; yaw: number; t: number; susto: number
  poleiro: { p: THREE.Vector3; yaw: number } | null; roda: Roda; pousando: boolean
  /** a caixa de `bala` m em volta dele: a bala que entra nela assusta, e a que vem na linha dele mata */
  zona: Alvejavel
}

export interface Corvos {
  grupo: THREE.Group
  /** as zonas do tiro (a bala atravessa): o Passeio põe nos alvos do Testar */
  alvos: Alvejavel[]
  /** onde o Matheus está (null: a câmera solta) e se ele atirou neste quadro: o Passeio conta */
  ouvir(agente: THREE.Vector3 | null, atirou: boolean): void
  passo(dt: number): void
  descartar(): void
}

const rnd = (ab: readonly number[]) => ab[0] + Math.random() * (ab[1] - ab[0])
const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _a = new THREE.Vector3(), _l = new THREE.Vector3()

/** A bala que entrou na zona dele (em `ponto`, indo para `dir`) vem na linha do corpo? Conta pela linha, e não pela caixa
 *  do corpo: o corvo pousado no alto de uma estátua fica colado na caixa de colisão dela, e a bala de baixo batia nela antes. */
function naLinha(c: Corvo, ponto: THREE.Vector3, dir: THREE.Vector3) {
  if (dir.lengthSq() < 0.5) return false // (a explosão: sem linha, só assusta)
  _l.copy(c.g.corpo.getWorldPosition(_l)).sub(ponto)
  const t = _l.dot(dir)
  return t > 0 && _l.addScaledVector(dir, -t).length() < CORVOS.acerto
}

/** Uma volta no ângulo, pelo lado mais curto. */
const virar = (de: number, para: number, k: number, dt: number) => {
  const d = Math.atan2(Math.sin(para - de), Math.cos(para - de))
  return de + d * (1 - Math.exp(-k * dt))
}

/** O molde: as partes do Blender juntas numa geometria com os ossos (cada vértice preso inteiro à parte dele). */
function moldeDoCorvo() {
  const lp = lowpoly('corvo')
  if (!lp || ORDEM.some((n) => !lp.partes.has(n))) return null
  const geos = ORDEM.map((n, i) => {
    const p = lp.partes.get(n)!, g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone(), k = g.attributes.position.count
    const ind = new Uint16Array(k * 4), peso = new Float32Array(k * 4)
    for (let j = 0; j < k; j++) { ind[j * 4] = i; peso[j * 4] = 1 }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ind, 4))
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(peso, 4))
    return g
  })
  const geo = mergeGeometries(geos)
  geos.forEach((g) => g.dispose())
  return { geo, pivos: ORDEM.map((n) => lp.partes.get(n)!.pivo), mapa: lp.mapa }
}

/** Um corvo: os ossos nos pivôs, a malha que divide a geometria e o material, e a Gralha de faz de conta que a animação
 *  dela entende (as asas abertas no modelo: o giro de base é zero). */
function novoCorvo(M: NonNullable<ReturnType<typeof moldeDoCorvo>>, mat: THREE.Material) {
  const root = new THREE.Group()
  const ossos = ORDEM.map((n) => { const b = new THREE.Bone(); b.name = n; return b })
  ORDEM.forEach((n, i) => {
    const pai = PAI[n], ip = pai ? ORDEM.indexOf(pai) : -1
    ossos[i].position.copy(M.pivos[i]).sub(ip < 0 ? _a.set(0, 0, 0) : M.pivos[ip])
    ;(ip < 0 ? root : ossos[ip]).add(ossos[i])
  })
  const malha = new THREE.SkinnedMesh(M.geo, mat)
  root.add(malha)
  root.updateMatrixWorld(true)
  malha.bind(new THREE.Skeleton(ossos))
  const o = (n: NomeParte) => ossos[ORDEM.indexOf(n)] as unknown as THREE.Group
  const asas = ([1, -1] as const).map((s): AsaDaGralha => ({ s, asa: o(s > 0 ? 'asa_e' : 'asa_d'), ponta: o(s > 0 ? 'asa_ponta_e' : 'asa_ponta_d'), base: 0, basePonta: 0, baseY: 0 })) as [AsaDaGralha, AsaDaGralha]
  const g: Gralha = {
    root, corpo: o('corpo'), pescoco: o('pescoco'), cauda: o('cauda'), bico: o('bico_baixo'), pernas: [o('perna_e'), o('perna_d')], asas,
    molas: prepararMolas([], o('corpo'), o('corpo'), MOLAS), base: { pescoco: 0, bico: 0 },
    anim: { t: Math.random() * 10, fase: Math.random(), bate: 1, planar: null, ataque: null, dano: null, vida: 1, estourada: false, pousada: false, pousa: 0, tique: { espera: 0.5, y: 0, z: 0, ay: 0, az: 0 }, proxPlanar: 1 + Math.random() * 3, vel: new THREE.Vector3(), ultimo: null },
  }
  return { g, malha }
}

/** O quanto o corpo fica acima do poleiro, pousado: o pé mais baixo com a pose de pouso inteira. */
function alturaPousado(g: Gralha, malha: THREE.SkinnedMesh) {
  g.anim.pousada = true; g.anim.pousa = 1
  animarGralha(g, 0.001)
  g.root.updateMatrixWorld(true); malha.skeleton.update()
  const ind = malha.geometry.attributes.skinIndex, pernas = [ORDEM.indexOf('perna_e'), ORDEM.indexOf('perna_d')]
  let min = 0
  for (let i = 0; i < ind.count; i++) if (pernas.includes(ind.getX(i))) min = Math.min(min, malha.getVertexPosition(i, _v).y)
  g.anim.pousada = false; g.anim.pousa = 0
  return -min
}

/** Os corvos do cemitério (só no low poly: o modelo é o do Blender). chao(x, z) = a altura do chão (as penas pousam nele). */
export function montarCorvos(ar: Ar, cem: Cemiterio, chao: (x: number, z: number) => number): Corvos | null {
  const M = moldeDoCorvo()
  if (!M) return null
  const grupo = new THREE.Group(); grupo.name = 'corvos'
  // as penas do tiro: só desenhadas enquanto alguma cai (duas chamadas de desenho a menos no resto do tempo)
  const E = novosEfeitosGralha()
  let penasNoAr = 0
  E.grupo.visible = false
  grupo.add(E.grupo)
  // o olho (a célula da luz) acende sozinho, dentro do ar (como o brilho dos objetos)
  const mat = pintado(ar, {
    chave: 'proto-corvo', arNoVertice: true, extra: { tMapa: { value: M.mapa } }, pars: 'uniform sampler2D tMapa;\n' + GLSL_CELULA,
    cor: 'vec3 base = texture2D(tMapa, vUvM).rgb;', depois: `if (celula(vUvM) == ${CELULA_LUZ}.0) outgoingLight = ar(base * 2.2, vMundo);`,
  })

  // os poleiros: o alto de cada modelo escolhido, no ponto dado (um raio de cima para baixo na geometria dele)
  const raio = new THREE.Raycaster(), baixo = new THREE.Vector3(0, -1, 0)
  let semente = 11
  const sorte = () => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646
  const poleiros: { p: THREE.Vector3; yaw: number }[] = []
  for (const [nome, n, lx, lz] of POLEIROS) {
    const lista = cem.copias.get(nome), lp = lowpoly(nome)
    if (!lista?.length || !lp) continue
    const teste = new THREE.Mesh(lp.geo)
    const livres = lista.map((_, i) => i)
    for (let k = 0; k < n && livres.length; k++) {
      const mm = lista[livres.splice(Math.floor(sorte() * livres.length), 1)[0]]
      teste.matrix.copy(mm); teste.matrixWorld.copy(mm); teste.matrixAutoUpdate = false
      const pe = new THREE.Vector3(lx, 0, lz).applyMatrix4(mm)
      raio.set(_a.copy(pe).setY(pe.y + 40), baixo)
      const bateu = raio.intersectObject(teste)[0]
      if (bateu) poleiros.push({ p: bateu.point.clone(), yaw: sorte() * Math.PI * 2 })
    }
  }

  const corvos: Corvo[] = [], alvos: Alvejavel[] = []
  let altura = 0
  const novo = (estado: Estado): Corvo => {
    const { g, malha } = novoCorvo(M, mat)
    if (!corvos.length) altura = alturaPousado(g, malha)
    grupo.add(g.root)
    const c: Corvo = {
      g, malha, estado, p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, t: 0, susto: -1, poleiro: null, pousando: false,
      roda: { c: new THREE.Vector3(), r: 10, a: 0, w: 0.5, h: 20 },
      zona: { c: new THREE.Vector3(), m: new THREE.Vector3().setScalar(CORVOS.bala), atravessa: true, acerta: (_dano, ponto, dir) => (naLinha(c, ponto, dir) ? morrer(c) : assustar(c, 0)) },
    }
    c.zona.dono = c
    corvos.push(c)
    alvos.push(c.zona)
    return c
  }
  for (const pl of poleiros) {
    const c = novo('pousado')
    c.poleiro = { p: pl.p.clone().setY(pl.p.y + altura), yaw: pl.yaw }
    c.p.copy(c.poleiro.p); c.yaw = pl.yaw
    pousar(c.g, true); c.g.anim.pousa = 1
  }
  for (let i = 0; i < CORVOS.ceu.n; i++) {
    const c = novo('ceu'), r = rnd(CORVOS.ceu.raio), lado = i % 2 ? 1 : -1
    c.roda = { c: new THREE.Vector3(rnd([-10, 10]), 0, rnd([-10, 10])), r, a: Math.random() * Math.PI * 2, w: (lado * rnd(CORVOS.ceu.vel)) / r, h: rnd(CORVOS.ceu.alto) }
  }

  let agente: THREE.Vector3 | null = null, atirou = false
  const som = (c: Corvo, f: Tocar) => somEm(c.p, f, 3)

  function assustar(c: Corvo, atraso: number) {
    if ((c.estado === 'pousado' || (c.estado === 'voltando' && !c.pousando)) && c.susto < 0) c.susto = atraso
  }
  function decolar(c: Corvo) {
    const pl = c.poleiro!
    if (agente) _d.set(c.p.x - agente.x, 0, c.p.z - agente.z)
    if (!agente || _d.lengthSq() < 1e-4) _d.set(Math.sin(c.yaw), 0, Math.cos(c.yaw))
    _d.normalize()
    const longe = rnd(CORVOS.longe), r = rnd(CORVOS.roda)
    c.roda = { c: new THREE.Vector3(pl.p.x + _d.x * longe, 0, pl.p.z + _d.z * longe), r, a: Math.random() * Math.PI * 2, w: ((Math.random() < 0.5 ? 1 : -1) * CORVOS.vel) / r, h: pl.p.y + rnd(CORVOS.alto) }
    c.v.copy(_d).multiplyScalar(rnd(CORVOS.decola)).setY(rnd(CORVOS.decola))
    c.estado = 'fugindo'; c.t = 0; c.susto = -1; c.pousando = false
    pousar(c.g, false)
    som(c, (s, t, d) => { grasnado(s, t, d, 1, 1.15); grasnado(s, t + 0.3, d, 0.8, 1.1); for (let i = 0; i < 4; i++) asaDePena(s, t + i * 0.13, d, 1.4 - i * 0.2); return 0.7 })
    // os vizinhos pousados vão junto, um depois do outro
    for (const o of corvos) if (o !== c && o.estado === 'pousado' && o.p.distanceTo(c.p) < CORVOS.vizinho) assustar(o, rnd(CORVOS.atraso))
  }
  function morrer(c: Corvo) {
    if (c.estado === 'morto') return
    soltarPenas(E, c.g.corpo.getWorldPosition(_v), CORVOS.penas, chao(c.p.x, c.p.z), 1.6)
    penasNoAr = 5; E.grupo.visible = true
    som(c, (s, t, d) => { grasnado(s, t, d, 1.1, 1.5); asaDePena(s, t, d, 1.6); return 0.3 })
    c.estado = 'morto'; c.g.root.visible = false
    c.zona.c.set(0, -999, 0)
    for (const o of corvos) if (o.estado === 'pousado' && o.p.distanceTo(c.p) < CORVOS.vizinho * 1.5) assustar(o, rnd(CORVOS.atraso))
  }
  /** Voa em direção a `alvo` a `vel` m/s, virando aos poucos (`vira` por s). */
  function voar(c: Corvo, alvo: THREE.Vector3, vel: number, dt: number, vira: number = CORVOS.vira) {
    _d.subVectors(alvo, c.p)
    const d = _d.length()
    if (d > 1e-4) _d.multiplyScalar(vel / d)
    c.v.lerp(_d, 1 - Math.exp(-vira * dt))
    c.p.addScaledVector(c.v, dt)
    if (c.v.x * c.v.x + c.v.z * c.v.z > 0.09) c.yaw = virar(c.yaw, Math.atan2(c.v.x, c.v.z), 5, dt)
  }
  const naRoda = (R: Roda, a: number, out: THREE.Vector3) => out.set(R.c.x + Math.cos(a) * R.r, R.h + Math.sin(a * 2.3) * 1.2, R.c.z + Math.sin(a) * R.r)

  return {
    grupo, alvos,
    ouvir(a, tiro) { agente = a; atirou = atirou || tiro },
    passo(dt) {
      dt = Math.min(dt, 0.05)
      const tiro = atirou
      atirou = false
      for (const c of corvos) {
        if (c.estado === 'morto') continue
        c.t += dt
        // o susto: o Matheus perto, ou atirando a menos de `tiro` m
        if (agente && c.estado === 'pousado') {
          const dist = _v.copy(agente).setY(agente.y + 1.2).distanceTo(c.p)
          if (dist < CORVOS.perto || (tiro && dist < CORVOS.tiro)) assustar(c, 0)
        }
        if (c.susto >= 0 && (c.susto -= dt) < 0) decolar(c)
        if (c.estado === 'pousado') {
          c.p.copy(c.poleiro!.p); c.yaw = virar(c.yaw, c.poleiro!.yaw, 3, dt)
        } else if (c.estado === 'ceu') {
          const R = c.roda
          R.a += R.w * dt
          naRoda(R, R.a, c.p)
          c.yaw = Math.atan2(-Math.sin(R.a) * Math.sign(R.w), Math.cos(R.a) * Math.sign(R.w))
        } else if (c.estado === 'fugindo') {
          const R = c.roda
          R.a += R.w * dt
          voar(c, naRoda(R, R.a + Math.sign(R.w) * 0.6, _a), CORVOS.vel, dt)
          if (c.t >= CORVOS.volta) {
            // o Matheus ainda perto do poleiro: mais umas voltas
            if (agente && agente.distanceTo(c.poleiro!.p) < CORVOS.perto + 2) c.t = CORVOS.volta - CORVOS.espera
            else { c.estado = 'voltando'; c.t = 0; c.pousando = false }
          }
        } else if (c.estado === 'voltando') {
          // chega por trás e por cima do poleiro, e então desce devagar até ele
          const pl = c.poleiro!
          if (agente && agente.distanceTo(pl.p) < CORVOS.perto && !c.pousando) { c.estado = 'fugindo'; c.t = CORVOS.volta - CORVOS.espera; continue }
          if (!c.pousando) {
            _a.set(pl.p.x - Math.sin(pl.yaw) * 3, pl.p.y + 2, pl.p.z - Math.cos(pl.yaw) * 3)
            voar(c, _a, CORVOS.vel, dt)
            if (c.p.distanceTo(_a) < 1.5) c.pousando = true
          } else {
            const d = c.p.distanceTo(pl.p)
            voar(c, pl.p, Math.min(CORVOS.vel * 0.6, 0.6 + d * 1.6), dt, CORVOS.pousa)
            if (d < 0.7) pousar(c.g, true)
            if (d < 0.08) { c.estado = 'pousado'; c.v.set(0, 0, 0); c.p.copy(pl.p) }
          }
        }
        c.g.root.position.copy(c.p); c.g.root.rotation.y = c.yaw
        animarGralha(c.g, dt)
        c.zona.c.copy(c.p)
      }
      if (penasNoAr > 0) { passoEfeitosGralha(E, dt); if ((penasNoAr -= dt) <= 0) E.grupo.visible = false }
    },
    descartar() { M.geo.dispose(); mat.dispose(); E.penas.geometry.dispose(); (E.penas.material as THREE.Material).dispose(); E.nuvens.malha.geometry.dispose(); (E.nuvens.malha.material as THREE.Material).dispose() },
  }
}

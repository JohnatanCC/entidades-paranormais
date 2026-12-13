// O gravador de desempenho (13/dez): enquanto se joga, guarda os quadros por segundo e, quando eles caem, o que estava
// acontecendo naquela hora: onde a câmera estava e para onde olhava, o que estava na vista (os modelos com mais
// triângulos), quantas chamadas de desenho e triângulos, o tempo do processador, e o que apareceu de novo na placa (um
// shader compilado pela primeira vez trava o quadro: é a causa mais comum de um tranco isolado).
// Quem alimenta é o medidor (Desempenho.tsx), a cada quadro; o relatório sai em texto (copiar e colar) e no painel do
// protótipo. Fica guardado no navegador (localStorage) para sobreviver a um recarregar.
import * as THREE from 'three'

export const GRAVADOR = {
  janela: 0.5, // s: cada amostra junta os quadros desse tempo
  queda: 40, // fps: abaixo disso a amostra é uma queda
  tranco: 70, // ms: um quadro mais lento que isso é um tranco (mesmo com a média boa)
  intervalo: 2, // s: entre duas quedas anotadas (a não ser que piore)
  vista: 5, // quantos modelos da vista entram em cada queda
  max: 60, // quedas guardadas (as mais antigas saem)
  aquece: 3, // s: logo depois de a cena abrir (carregando, compilando) as quedas não contam
}

/** Uma queda: o momento, os números e o que estava na vista. */
export interface Queda {
  t: number; fps: number; pior: number; desenhos: number; triangulos: number; cpu: number
  onde: [number, number, number]; olhando: string; novos: { shaders: number; texturas: number; geometrias: number }
  vista: { nome: string; triangulos: number; tela?: [number, number]; dentro?: string }[]; causa: string
}
export interface Registro { inicio: string; segundos: number; fps: number[]; quedas: Queda[] }

const CHAVE = 'cros-gravador'
let reg: Registro = ler()
const avisos = new Set<() => void>()
export const registro = () => reg
/** Avisa quem mostra o relatório (uma vez por amostra). */
export function aoMudar(f: () => void) { avisos.add(f); return () => { avisos.delete(f) } }
export function limparRegistro() { reg = novo(); A.ultimaQueda = -99; A.piorQueda = 0; salvar(); avisos.forEach((f) => f()) }
function novo(): Registro { return { inicio: new Date().toLocaleString('pt-BR'), segundos: 0, fps: [], quedas: [] } }
function ler(): Registro { try { const r = JSON.parse(localStorage.getItem(CHAVE) ?? ''); if (r && Array.isArray(r.quedas)) return r } catch { /* começa vazio */ } return novo() }
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(reg)) } catch { /* sem espaço: segue sem guardar */ } }

// o estado da amostra em curso
const A = { aquece: 0, t: 0, n: 0, soma: 0, pior: 0, cpu: 0, desenhos: 0, triangulos: 0, ultimaQueda: -99, piorQueda: 0, mem: { shaders: -1, texturas: -1, geometrias: -1 } }
const _caixa = new THREE.Sphere(), _frustum = new THREE.Frustum(), _m = new THREE.Matrix4(), _dir = new THREE.Vector3()

/** Uma cena de jogo abriu: os primeiros segundos (carregando) não contam. */
export function comecarGravacao() { A.aquece = GRAVADOR.aquece; A.t = A.n = A.soma = A.pior = A.cpu = A.desenhos = A.triangulos = 0; A.mem.shaders = -1 }

/** Um quadro: o tempo dele (s), o que ele desenhou e o tempo do processador mandando desenhar (s). */
export function anotarQuadro(dt: number, desenhos: number, triangulos: number, cpu: number, gl: THREE.WebGLRenderer, cena: THREE.Scene, camera: THREE.Camera) {
  if (document.visibilityState !== 'visible' || dt > 1) return // escondida (ou voltando dela): não vale
  if (A.aquece > 0) { A.aquece -= dt; return }
  A.t += dt; A.n++; A.soma += dt; A.pior = Math.max(A.pior, dt); A.cpu += cpu
  A.desenhos = Math.max(A.desenhos, desenhos); A.triangulos = Math.max(A.triangulos, triangulos)
  if (A.t < GRAVADOR.janela) return
  const fps = A.n / A.soma, piorMs = A.pior * 1000, I = gl.info
  const mem = { shaders: I.programs?.length ?? 0, texturas: I.memory.textures, geometrias: I.memory.geometries }
  const novos = A.mem.shaders < 0 ? { shaders: 0, texturas: 0, geometrias: 0 }
    : { shaders: Math.max(0, mem.shaders - A.mem.shaders), texturas: Math.max(0, mem.texturas - A.mem.texturas), geometrias: Math.max(0, mem.geometrias - A.mem.geometrias) }
  A.mem = mem
  reg.segundos += A.t
  reg.fps.push(Math.round(fps))
  if (reg.fps.length > 1800) reg.fps.shift() // os últimos 15 minutos (a cada meio segundo)
  const caiu = fps < GRAVADOR.queda || piorMs > GRAVADOR.tranco
  const agora = reg.segundos
  if (caiu && (agora - A.ultimaQueda > GRAVADOR.intervalo || fps < A.piorQueda - 8)) {
    A.ultimaQueda = agora; A.piorQueda = fps
    const cpuMs = (A.cpu / A.n) * 1000
    camera.getWorldDirection(_dir)
    reg.quedas.push({
      t: Math.round(agora), fps: Math.round(fps), pior: Math.round(piorMs), desenhos: A.desenhos, triangulos: A.triangulos, cpu: +cpuMs.toFixed(1),
      onde: camera.position.toArray().map((v) => Math.round(v * 10) / 10) as [number, number, number], olhando: rumo(_dir), novos,
      vista: naVista(cena, camera), causa: causa(novos, cpuMs, 1000 / fps, A.desenhos, A.triangulos),
    })
    if (reg.quedas.length > GRAVADOR.max) reg.quedas.shift()
  } else if (!caiu) A.piorQueda = 0
  A.t = A.n = A.soma = A.pior = A.cpu = A.desenhos = A.triangulos = 0
  salvar()
  avisos.forEach((f) => f())
}

// para onde a câmera olha, em palavras (no mapa: −z é o norte)
function rumo(d: THREE.Vector3) {
  const nomes = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste']
  const a = Math.atan2(d.x, -d.z), i = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8
  return nomes[i] + (d.y < -0.5 ? ', para baixo' : d.y > 0.5 ? ', para cima' : '')
}

// o palpite da causa: shader novo (o tranco de quando algo aparece pela primeira vez), o processador (chamadas de
// desenho demais) ou a placa (pixels e triângulos)
function causa(n: Queda['novos'], cpuMs: number, quadroMs: number, desenhos: number, triangulos: number) {
  if (n.shaders) return `${n.shaders} shader${n.shaders > 1 ? 's' : ''} compilado${n.shaders > 1 ? 's' : ''} agora: algo apareceu pela primeira vez (o tranco some da segunda vez)`
  if (n.texturas || n.geometrias > 20) return `coisas novas subindo para a placa (${n.texturas} texturas, ${n.geometrias} geometrias)`
  if (cpuMs > quadroMs * 0.5) return `o processador mandando desenhar (${cpuMs.toFixed(1)} ms de ${quadroMs.toFixed(0)}): ${desenhos} chamadas de desenho`
  return `a placa de vídeo: ${Math.round(triangulos / 1000)} mil triângulos e os pixels da tela (névoa, transparências)`
}

// o que a placa recebe naquele quadro, os maiores primeiro. Uma malha fora da vista o three nem manda desenhar; uma malha
// de cópias (InstancedMesh: os pinheiros, a grama) vai inteira, mesmo com poucas cópias na tela: por isso cada uma diz
// quantas cópias estavam de fato na tela. Um bloco do cemitério (os modelos parados juntados) diz o que tem dentro.
const _mi = new THREE.Matrix4()
function naVista(cena: THREE.Scene, camera: THREE.Camera) {
  camera.updateMatrixWorld()
  _frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const soma = new Map<string, { t: number; tela?: [number, number]; dentro?: string }>()
  const visita = (o: THREE.Object3D) => {
    if (!o.visible) return
    const m = o as THREE.Mesh
    if (m.isMesh && m.geometry) {
      const g = m.geometry, tri = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3
      const inst = (m as unknown as THREE.InstancedMesh).isInstancedMesh ? (m as unknown as THREE.InstancedMesh) : null
      let dentro = true
      if (!g.boundingSphere) g.computeBoundingSphere()
      if (inst) { if (!inst.boundingSphere) inst.computeBoundingSphere(); if (m.frustumCulled) dentro = _frustum.intersectsSphere(_caixa.copy(inst.boundingSphere!).applyMatrix4(m.matrixWorld)) }
      else if (m.frustumCulled) dentro = _frustum.intersectsSphere(_caixa.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld))
      if (dentro) {
        const n = nome(m), s = soma.get(n) ?? { t: 0 }
        soma.set(n, s)
        s.t += tri * (inst ? inst.count : 1)
        if (inst) { // as cópias de fato na tela
          let v = 0
          for (let i = 0; i < inst.count; i++) { inst.getMatrixAt(i, _mi); if (_frustum.intersectsSphere(_caixa.copy(g.boundingSphere!).applyMatrix4(_mi).applyMatrix4(m.matrixWorld))) v++ }
          s.tela = [(s.tela?.[0] ?? 0) + v, (s.tela?.[1] ?? 0) + inst.count]
        }
        const c = m.userData.conteudo as Record<string, number> | undefined
        if (c) s.dentro = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, t]) => `${k} ${mil(t)}`).join(', ')
      }
    }
    for (const c of o.children) visita(c)
  }
  visita(cena)
  return [...soma].sort((a, b) => b[1].t - a[1].t).slice(0, GRAVADOR.vista).map(([nome, s]) => ({ nome, triangulos: Math.round(s.t), tela: s.tela, dentro: s.dentro }))
}
const mil = (t: number) => `${Math.round(t / 1000)} mil`
function peca(v: Queda['vista'][number]) {
  const extra = v.tela ? `: ${v.tela[0]} de ${v.tela[1]} na tela` : v.dentro ? `: ${v.dentro}` : ''
  return `${v.nome} (${mil(v.triangulos)}${extra})`
}
function nome(o: THREE.Object3D): string {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name && !p.name.startsWith('#')) return p.name
  const mat = (o as THREE.Mesh).material as THREE.Material
  return o.name || mat?.name || o.type
}

/** O relatório em texto, para copiar e colar. */
export function relatorio(): string {
  const r = reg, f = [...r.fps].sort((a, b) => a - b)
  if (!f.length) return 'O gravador ainda não tem nada: jogue um pouco.'
  const media = Math.round(f.reduce((s, v) => s + v, 0) / f.length), pior = f[Math.floor(f.length * 0.01)]
  const linhas = [`Gravador de desempenho · desde ${r.inicio} · ${Math.round(r.segundos)} s jogados`,
    `fps: média ${media}, o 1% pior ${pior}, o menor ${f[0]} · ${r.quedas.length} quedas (abaixo de ${GRAVADOR.queda} fps ou um quadro acima de ${GRAVADOR.tranco} ms)`, '']
  // preso em 30: várias quedas em 30 fps certinhos com a cena mudando muito (o peso não muda o fps: é o aparelho)
  const em30 = r.quedas.filter((q) => q.fps >= 29 && q.fps <= 31 && q.pior <= 38), tris = em30.map((q) => q.triangulos)
  if (em30.length >= 5 && Math.max(...tris) - Math.min(...tris) > 80000)
    linhas.push(`atenção: ${em30.length} quedas presas em 30 fps com a cena de ${mil(Math.min(...tris))} a ${mil(Math.max(...tris))} triângulos: o fps não seguiu o peso, então é provável que o aparelho tenha limitado (a economia de bateria, a taxa da tela, o calor)`, '')
  for (const q of r.quedas) {
    linhas.push(`${q.t} s · ${q.fps} fps (pior quadro ${q.pior} ms) · ${q.desenhos} desenhos · ${Math.round(q.triangulos / 1000)} mil triângulos · processador ${q.cpu} ms`,
      `  em (${q.onde.join(', ')}) olhando para ${q.olhando}`,
      `  causa provável: ${q.causa}`,
      `  a placa recebeu (os maiores): ${q.vista.map(peca).join(', ')}`)
  }
  return linhas.join('\n')
}

// Os efeitos no corpo da Mãe, leves para o celular (nenhuma luz nova; cada um é uma chamada de desenho, só enquanto aparece):
//   o rosto que escurece: os vértices da cabeça e do queixo escurecem no próprio material dela (no grito: rosto.ts);
//   a fase 4 (a última barra): o corpo inteiro preto e partículas brancas subindo dela (os olhos maiores: rosto.ts);
//   as ondas do grito: anéis cinzas, chapados (2D), que saem da boca para a frente e abrem até sumir;
//   as lágrimas que pingam: gotas pretas de Luto que se soltam do queixo e caem até o chão (mais quando ela chora).
// As ondas, as partículas e as gotas ficam no mundo (não vão junto quando ela anda): ponha `grupo` na cena, fora do root dela.
import * as THREE from 'three'
import type { Mae } from './modelo'
import { EFEITOS } from './numeros'

const N_ONDAS = 10, N_PARTICULAS = 140, N_GOTAS = 8

interface Onda { t: number; dur: number; o: THREE.Vector3; d: THREE.Vector3 }
export interface Efeitos {
  grupo: THREE.Group
  preta: { value: number } // o quanto o corpo está preto (o uniforme do material do corpo: a fase 4)
  ondas: THREE.InstancedMesh; forca: THREE.InstancedBufferAttribute; onda: Onda[]
  pontos: THREE.Points; pos: Float32Array; cor: Float32Array; vel: Float32Array; vida: Float32Array; dura: Float32Array; prox: number; acc: number
  fontes: THREE.Object3D[] // de onde as partículas saem: os ossos do corpo e os painéis da saia
  gotas: THREE.Points; gPos: Float32Array; gVel: Float32Array; gProx: number; gEspera: number
  pingos: THREE.Object3D[] // de onde as gotas se soltam: a ponta das lágrimas, no queixo
}

/** Ensina o material do corpo a escurecer: o rosto (os vértices presos na cabeça e no queixo multiplicam a cor por
 *  1 − escuro; o uniforme é do rosto: rosto.ts muda) e o corpo inteiro na fase 4 (a cor final, com o reflexo junto:
 *  preta de verdade, mesmo sob luz forte). */
function corpoQueEscurece(corpo: THREE.SkinnedMesh, ossos: THREE.Object3D[], escuro: { value: number }, preta: { value: number }) {
  const mat = corpo.material as THREE.MeshStandardMaterial
  const ossosRosto = { value: new THREE.Vector2(...ossos.map((o) => corpo.skeleton.bones.indexOf(o as THREE.Bone))) }
  const antes = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r) // o que o material já fazia (hoje nada; fica encadeado para quem vier antes)
    s.uniforms.uEscuro = escuro; s.uniforms.uOssosRosto = ossosRosto; s.uniforms.uPreta = preta
    s.vertexShader = 'uniform float uEscuro;\nuniform vec2 uOssosRosto;\nvarying float vEscuro;\n' + s.vertexShader.replace('#include <skinning_vertex>',
      '#include <skinning_vertex>\nvEscuro = (abs(skinIndex.x - uOssosRosto.x) < 0.5 || abs(skinIndex.x - uOssosRosto.y) < 0.5) ? uEscuro : 0.0;')
    s.fragmentShader = 'uniform float uPreta;\nvarying float vEscuro;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 1.0 - vEscuro;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= 1.0 - uPreta;')
  }
  mat.customProgramCacheKey = () => 'mae' // outro programa que o dos outros personagens
}

/** Monta os efeitos de uma Mãe (depois do corpo vestido). */
export function prepararEfeitos(m: Mae): Efeitos {
  const grupo = new THREE.Group(); grupo.name = 'mae-efeitos'
  const corpo = m.root.getObjectByName('#corpo') as THREE.SkinnedMesh | undefined, preta = { value: 0 }
  if (corpo) corpoQueEscurece(corpo, [m.cabeca, m.mandibula], m.rosto.escuro, preta)

  // as ondas: um anel só, desenhado várias vezes (InstancedMesh); a força (a opacidade) de cada uma num atributo
  const geo = new THREE.RingGeometry(0.8, 1, 20)
  const forca = new THREE.InstancedBufferAttribute(new Float32Array(N_ONDAS), 1)
  geo.setAttribute('aForca', forca)
  const mat = new THREE.MeshBasicMaterial({ color: EFEITOS.onda.cor, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aForca;\nvarying float vForca;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvForca = aForca;')
    s.fragmentShader = 'varying float vForca;\n' + s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity * vForca );')
  }
  mat.customProgramCacheKey = () => 'ondas-mae'
  const ondas = new THREE.InstancedMesh(geo, mat, N_ONDAS)
  ondas.frustumCulled = false; ondas.visible = false
  const zero = new THREE.Matrix4().makeScale(0, 0, 0)
  for (let i = 0; i < N_ONDAS; i++) ondas.setMatrixAt(i, zero)
  grupo.add(ondas)

  // as partículas da fase 4: pontos brancos quadrados (o pixel), cada um com a sua transparência (a cor RGBA)
  const pos = new Float32Array(N_PARTICULAS * 3).fill(-99), cor = new Float32Array(N_PARTICULAS * 4)
  const pg = new THREE.BufferGeometry()
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(cor, 4))
  const pontos = new THREE.Points(pg, new THREE.PointsMaterial({ size: EFEITOS.fase4.tamanho, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false }))
  pontos.frustumCulled = false; pontos.visible = false
  grupo.add(pontos)

  // as gotas de Luto: pontos pretos quadrados (paradas ficam longe, embaixo do chão)
  const gPos = new Float32Array(N_GOTAS * 3).fill(-99), gg = new THREE.BufferGeometry()
  gg.setAttribute('position', new THREE.BufferAttribute(gPos, 3))
  const gotas = new THREE.Points(gg, new THREE.PointsMaterial({ color: EFEITOS.gota.cor, size: EFEITOS.gota.tamanho, sizeAttenuation: true }))
  gotas.frustumCulled = false; gotas.visible = false
  grupo.add(gotas)
  const pingos = ['lagrima_pingo_d', 'lagrima_pingo_e'].map((n) => m.root.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o)

  const fontes = [m.quadril, m.tronco, m.peito, m.cabeca, ...m.bracos.flatMap((b) => [b.up, b.fo]), ...m.saiaRaiz, ...m.saiaRaiz]
  return {
    grupo, preta, ondas, forca, onda: Array.from({ length: N_ONDAS }, () => ({ t: 1, dur: 1, o: new THREE.Vector3(), d: new THREE.Vector3() })),
    pontos, pos, cor, vel: new Float32Array(N_PARTICULAS * 3), vida: new Float32Array(N_PARTICULAS), dura: new Float32Array(N_PARTICULAS), prox: 0, acc: 0, fontes,
    gotas, gPos, gVel: new Float32Array(N_GOTAS), gProx: 0, gEspera: 1, pingos,
  }
}

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4()
const FRENTE = new THREE.Vector3(0, 0, 1)

/** Uma onda do grito: sai da boca aberta, na direção do rosto. */
export function ondaDoGrito(m: Mae) {
  const E = m.efeitos
  const o = E.onda.reduce((a, b) => (b.t / b.dur > a.t / a.dur ? b : a)) // a mais velha (ou uma livre)
  m.cabeca.getWorldQuaternion(_q)
  o.o.copy(m.cabeca.localToWorld(_p.set(0, 0.02, 0.16)))
  // um tremor no rumo de cada uma: as ondas não saem todas certinhas
  o.d.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12, 1).normalize().applyQuaternion(_q)
  o.t = 0; o.dur = EFEITOS.onda.dura
}

/** Um quadro dos efeitos: preta = o quanto ela está na forma da fase 4 (0..1). */
export function passoEfeitos(m: Mae, preta: number, dt: number) {
  const E = m.efeitos, O = EFEITOS.onda, F = EFEITOS.fase4
  E.preta.value = F.preta * preta
  // ---------- as ondas: andam para a frente abrindo e somem ----------
  let ondas = false
  for (let i = 0; i < E.onda.length; i++) {
    const o = E.onda[i]
    if (o.t >= o.dur) continue
    o.t += dt
    const u = Math.min(1, o.t / o.dur), r = O.r0 + (O.r1 - O.r0) * (1 - (1 - u) * (1 - u))
    if (u >= 1) { E.ondas.setMatrixAt(i, _m.makeScale(0, 0, 0)); E.forca.setX(i, 0) } else {
      _p.copy(o.o).addScaledVector(o.d, O.vel * o.t)
      E.ondas.setMatrixAt(i, _m.compose(_p, _q.setFromUnitVectors(FRENTE, o.d), _s.set(r, r, r)))
      E.forca.setX(i, O.forca * (1 - u) * Math.min(1, u * 8)); ondas = true
    }
    E.ondas.instanceMatrix.needsUpdate = true; E.forca.needsUpdate = true
  }
  E.ondas.visible = ondas
  // ---------- as partículas da fase 4: nascem pelo corpo e sobem, somem devagar ----------
  E.acc += F.particulas * preta * dt
  while (E.acc >= 1) {
    E.acc -= 1
    const j = E.prox; E.prox = (E.prox + 1) % E.vida.length
    E.fontes[Math.floor(Math.random() * E.fontes.length)].getWorldPosition(_p)
    E.pos.set([_p.x + (Math.random() - 0.5) * 0.2, _p.y + (Math.random() - 0.5) * 0.25, _p.z + (Math.random() - 0.5) * 0.2], j * 3)
    E.vel.set([(Math.random() - 0.5) * 0.25, F.sobe[0] + Math.random() * (F.sobe[1] - F.sobe[0]), (Math.random() - 0.5) * 0.25], j * 3)
    E.dura[j] = E.vida[j] = F.vida[0] + Math.random() * (F.vida[1] - F.vida[0])
  }
  let vivas = false
  for (let j = 0; j < E.vida.length; j++) {
    if (E.vida[j] <= 0) continue
    E.vida[j] -= dt
    const i = j * 3, u = 1 - Math.max(0, E.vida[j]) / E.dura[j]
    E.pos[i] += E.vel[i] * dt; E.pos[i + 1] += E.vel[i + 1] * dt; E.pos[i + 2] += E.vel[i + 2] * dt
    E.vel[i] += (Math.random() - 0.5) * dt; E.vel[i + 2] += (Math.random() - 0.5) * dt // derivam, como cinza no ar
    E.cor.set([1, 1, 1, E.vida[j] > 0 ? Math.min(1, u * 6) * (1 - u) : 0], j * 4)
    if (E.vida[j] <= 0) E.pos[i + 1] = -99
    vivas = true
  }
  E.pontos.visible = vivas
  if (vivas) { E.pontos.geometry.attributes.position.needsUpdate = true; E.pontos.geometry.attributes.color.needsUpdate = true }
  // ---------- as lágrimas que pingam: soltam do queixo (mais depressa quando o Luto engrossa) e caem até o chão ----------
  const G = EFEITOS.gota, chao = m.root.getWorldPosition(_p).y
  E.gEspera -= dt * m.expressao.lagrima
  if (E.gEspera <= 0 && E.pingos.length && m.root.visible) {
    E.gEspera = G.cada[0] + Math.random() * (G.cada[1] - G.cada[0])
    const j = E.gProx; E.gProx = (E.gProx + 1) % E.gVel.length
    E.pingos[Math.floor(Math.random() * E.pingos.length)].getWorldPosition(_p)
    E.gPos.set([_p.x, _p.y, _p.z], j * 3); E.gVel[j] = 0
  }
  let caindo = false
  for (let j = 0; j < E.gVel.length; j++) {
    const i = j * 3 + 1
    if (E.gPos[i] < -90) continue
    E.gVel[j] += G.peso * dt; E.gPos[i] -= E.gVel[j] * dt
    if (E.gPos[i] <= chao) E.gPos[i] = -99; else caindo = true
  }
  if (caindo || E.gotas.visible) E.gotas.geometry.attributes.position.needsUpdate = true
  E.gotas.visible = caindo
}

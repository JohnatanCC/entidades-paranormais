// Os raminhos dos pinheiros low poly (12/dez, a pedido: folhas que se movem como a grama). Em volta da borda de cada
// andar da copa, raminhos de agulhas que caem para fora e balançam com o vento: a copa em cone deixa de ter a borda
// dura. E nas sebes do jardim (12/dez, a pedido), uma camada de raminhos de folhas soltos pela superfície: a sebe deixa
// de ser uma caixa lisa; nos arbustos (14/dez, que viraram blocos) também, e a hera do poste e do arco (eram bolas) virou
// raminhos presos em pontos dados (HERA, em cemiterio.ts). Uma malha de cópias só para os dois (uma chamada de desenho): a textura tem as agulhas em cima e
// as folhas embaixo, e cada raminho diz qual é o dele.
// - Cada raminho são dois planos cruzados no comprimento (um em pé, um deitado), com a textura pintada em pixel (32 por
//   metro, na fórmula das texturas: o galhinho, as agulhas do lado de cima claras e as de baixo escuras, a ponta clara).
// - O vento empurra a ponta (a base presa no tronco), e o raminho sobe e desce devagar, cada um no seu tempo: no shader,
//   nada por quadro na CPU. A luz e a névoa são contadas nos vértices, como na grama.
// - Os andares são os do pinheiro do Blender (tools/blender/cemiterio.py, pinheiro): a altura da base e o raio.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GLSL_AR, type Ar } from './ar'
import { CEL, celula } from './cemiterio'

/** Os andares da copa do pinheiro: a altura da base (m) e o raio (m), iguais aos do modelo. */
const ANDARES: [number, number][] = [[1.0, 1.45], [2.0, 1.22], [3.0, 1.0], [4.0, 0.78], [5.0, 0.58]]

/** Os raminhos pintados em pixel: 32 × 32; em cima, o de agulhas (32 × 16: 1 m × meio metro), embaixo, o de folhas
 *  (as cores da textura das sebes); presos à esquerda, a ponta à direita. */
function textura() {
  const W = 32, H = 32, d = new Uint8Array(W * H * 4)
  let s = 7
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647
  const T = [[18, 30, 28], [28, 44, 38], [40, 60, 48], [54, 78, 60], [72, 98, 72], [94, 120, 84]]
  const pinta = (x: number, y: number, c: number[]) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return
    const k = ((H - 1 - y) * W + x) * 4 // y conta de cima (a linha 0 do DataTexture é a de baixo)
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255
  }
  const galho = (x: number) => 6 + x * 0.06 + (x / W) ** 2 * 3 // o galhinho cai para a ponta
  for (let x = 1; x < W - 1; x++) {
    const y0 = galho(x), fim = x / W
    const comp = Math.round((7.5 - 4 * fim) * (0.8 + 0.4 * sorte())) // as agulhas encurtam para a ponta
    for (const lado of [-1, 1]) { // as de cima (lado -1) curtas e claras; as de baixo compridas, caídas e escuras
      const n = lado < 0 ? Math.max(2, comp - 3) : comp
      for (let i = 1; i <= n; i++) {
        const tom = lado < 0 ? 5 - Math.floor((i / n) * 2) : 3 - Math.floor((i / n) * 3)
        const px = Math.round(x + i * 0.45), py = Math.round(y0 + lado * i * 0.85 + (lado > 0 ? i * 0.25 : 0))
        pinta(px, py, T[Math.max(0, tom - (sorte() < 0.2 ? 1 : 0))])
        if (i > 1 && sorte() < 0.5) pinta(px + 1, py, T[Math.max(0, tom - 1)]) // a agulha mais grossa: o tufo fica cheio
      }
    }
  }
  for (let x = 0; x < W - 3; x++) pinta(x, Math.round(galho(x)), x < 6 ? [58, 42, 30] : T[2]) // o galhinho (marrom perto do tronco)
  for (let x = W - 4; x < W; x++) pinta(x, Math.round(galho(x)), T[5]) // a ponta clara
  // o de folhas (a metade de baixo): o raminho no meio e as folhas pontudas para os dois lados, alternadas, cada uma clara
  // do lado de cima e com a nervura escura; as da ponta menores
  const F = [[34, 44, 14], [48, 62, 20], [64, 80, 26], [82, 100, 34], [104, 122, 44], [126, 142, 58]]
  for (let x = 0; x < W - 2; x++) pinta(x, 24, x < 4 ? [58, 42, 30] : F[1])
  for (let i = 0, x = 3; x < W - 3; i++, x += 3 + Math.floor(sorte() * 2)) {
    const lado = i % 2 ? 1 : -1, comp = x > W - 9 ? 3 : 4 + Math.floor(sorte() * 2)
    for (let k = 1; k <= comp; k++) {
      const cx = x + k, cy = 24 + lado * k, larg = k === comp ? 0 : 1
      for (let w = -larg; w <= larg; w++) pinta(cx + w, cy - w * lado, F[Math.min(5, 3 + (w < 0 ? 1 : 0) + (k > comp / 2 ? 1 : 0) - (sorte() < 0.15 ? 2 : 0))])
      if (k > 1 && k < comp) pinta(cx, cy, F[2]) // a nervura
    }
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat)
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true
  return t
}

const VERT = /* glsl */ `attribute float aFase, aFolha;
varying vec2 vUv; varying vec3 vA, vB;
void main() {
  vec3 pe = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  // a ponta balança (uv.x: 0 no tronco, 1 na ponta): o vento de lado, e o sobe e desce devagar, cada um no seu tempo
  float ponta = uv.x * uv.x;
  float solto = mix(1.0, 0.35, aFolha); // os de folha são curtos e presos na sebe: balançam menos
  vec2 vento = solto * normalize(uVento + 1e-4) * (0.07 + 0.06 * sin(uT * 1.3 + aFase + pe.x * 0.3) + 0.03 * sin(uT * 3.7 + aFase * 2.0));
  float sobe = solto * 0.06 * sin(uT * 1.9 + aFase * 3.0) + 0.03 * sin(uT * 4.3 + aFase);
  vec4 mundo = modelMatrix * instanceMatrix * vec4(position, 1.0);
  mundo.xyz += vec3(vento.x, sobe, vento.y) * ponta; // no mundo: o raminho é esticado, a conta na cópia entortaria
  vec3 n = vec3(0.0, 1.0, 0.0);
  vec3 lamp = lampadas(mundo.xyz, n), k;
  arAfimL(mundo.xyz, lamp, k, vB);
  vA = (luzDoCeu(mundo.xyz, n, sombraLua(mundo.xyz + uLua * 0.4, 0.1)) + lamp) * k; // a sombra da lua, um pouco para fora da copa
  vUv = vec2(uv.x, uv.y * 0.5 + 0.5 * (1.0 - aFolha)); // as agulhas na metade de cima, as folhas na de baixo
  gl_Position = projectionMatrix * viewMatrix * mundo;
}`
const FRAG = /* glsl */ `uniform sampler2D tGalho; varying vec2 vUv; varying vec3 vA, vB;
void main() {
  vec4 tx = texture2D(tGalho, vUv);
  if (tx.a < 0.5) discard;
  gl_FragColor = vec4(tx.rgb * vA + vB, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export interface Galhos { malha: THREE.InstancedMesh; descartar(): void }

/** As sebes e os arbustos do jardim: a geometria de cada tipo (a do Blender) e as cópias dele no cemitério. Ou, na hera
 *  (14/dez, a pedido: eram bolas de folhas no poste e no arco), os pontos onde ela se prende: x, y, z no referencial do
 *  modelo e o ângulo (rad, no chão) para onde os raminhos apontam. */
export interface Sebe { geo: THREE.BufferGeometry; copias: THREE.Matrix4[]; hera?: [number, number, number, number][] }
const POR_M2 = 3.5 // raminhos de folhas por m² de folha da sebe
const POR_PONTO = 2 // raminhos em cada ponto da hera

/** Os raminhos de todos os pinheiros (as matrizes das cópias deles, as mesmas do cemitério) e das sebes. */
export function montarGalhos(ar: Ar, pinheiros: THREE.Matrix4[], sebes: Sebe[]): Galhos {
  // o raminho: 1 m de comprido (x de 0 a 1, preso em x = 0), meio metro de largura; em pé e deitado
  const a = new THREE.PlaneGeometry(1, 0.5), b = new THREE.PlaneGeometry(1, 0.5)
  b.rotateX(-Math.PI / 2)
  const geo = mergeGeometries([a, b]); a.dispose(); b.dispose()
  geo.deleteAttribute('normal')
  geo.translate(0.5, 0, 0)
  const tex = textura()
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...ar.u, tGalho: { value: tex } },
    vertexShader: GLSL_AR + VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
  })

  // em volta de cada andar: os raminhos virados para fora, caídos, de tamanhos e giros sorteados
  const lista: THREE.Matrix4[] = [], fases: number[] = [], folhas: number[] = []
  let s = 3
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), t = new THREE.Vector3()
  for (const pin of pinheiros) {
    for (const [y, r] of ANDARES) {
      const n = Math.round(4 + r * 3)
      for (let i = 0; i < n; i++) {
        const ang = ((i + sorte() * 0.6) / n) * Math.PI * 2
        e.set(sorte() * 0.5 - 0.25, -ang, -0.25 - sorte() * 0.3, 'YZX') // para fora (o giro em y), caído (em z), torto (em x)
        q.setFromEuler(e)
        const comp = r * (0.75 + sorte() * 0.3)
        m.compose(p.set(Math.cos(ang) * r * 0.4, y + 0.2 + sorte() * 0.15, Math.sin(ang) * r * 0.4), q, t.set(comp, 0.5 + r * 0.35, 0.5 + r * 0.35))
        lista.push(new THREE.Matrix4().multiplyMatrices(pin, m))
        fases.push(sorte() * 6.28); folhas.push(0)
      }
    }
  }
  // nas sebes: pontos sorteados na superfície de folhas do modelo (os triângulos da célula das folhas, pelo tamanho; não
  // os virados para baixo), o raminho preso um pouco para dentro e virado para fora, caído
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), nor = new THREE.Vector3()
  for (const { geo: g, copias, hera } of sebes) {
    if (hera) {
      // a hera: em cada ponto, raminhos pendurados para fora, abrindo um pouco para os lados
      for (const copia of copias) {
        for (const [x, y, z, ang] of hera) {
          for (let i = 0; i < POR_PONTO; i++) {
            e.set(sorte() * 0.8 - 0.4, -(ang + (i - (POR_PONTO - 1) / 2) * 1.1 + sorte() * 0.4 - 0.2), -0.5 - sorte() * 0.5, 'YZX')
            q.setFromEuler(e)
            const comp = 0.26 + sorte() * 0.14
            m.compose(p.set(x, y + sorte() * 0.06, z), q, t.set(comp, 0.5 + sorte() * 0.15, 0.5 + sorte() * 0.15))
            lista.push(new THREE.Matrix4().multiplyMatrices(copia, m))
            fases.push(sorte() * 6.28); folhas.push(1)
          }
        }
      }
      continue
    }
    const pos = g.attributes.position, uv = g.attributes.uv, idx = g.index
    const tris: { a: number; b: number; c: number; area: number }[] = []
    const vert = (k: number) => (idx ? idx.getX(k) : k)
    for (let k = 0; k < (idx ? idx.count : pos.count); k += 3) {
      const ia = vert(k), ib = vert(k + 1), ic = vert(k + 2)
      const u = (uv.getX(ia) + uv.getX(ib) + uv.getX(ic)) / 3, v = (uv.getY(ia) + uv.getY(ib) + uv.getY(ic)) / 3
      const c = celula(u, v)
      if (c !== CEL.folhas && c !== CEL.folhasFlores) continue
      A.fromBufferAttribute(pos, ia); B.fromBufferAttribute(pos, ib); C.fromBufferAttribute(pos, ic)
      nor.crossVectors(B.clone().sub(A), C.clone().sub(A))
      const area = nor.length() / 2
      if (nor.normalize().y > -0.3) tris.push({ a: ia, b: ib, c: ic, area })
    }
    const total = tris.reduce((s, t) => s + t.area, 0)
    for (const copia of copias) {
      for (let i = 0; i < Math.round(total * POR_M2); i++) {
        let alvo = sorte() * total, tri = tris[0]
        for (const t of tris) { tri = t; if ((alvo -= t.area) <= 0) break }
        A.fromBufferAttribute(pos, tri.a); B.fromBufferAttribute(pos, tri.b); C.fromBufferAttribute(pos, tri.c)
        nor.crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize()
        let ra = sorte(), rb = sorte(); if (ra + rb > 1) { ra = 1 - ra; rb = 1 - rb }
        p.copy(A).addScaledVector(B.clone().sub(A), ra).addScaledVector(C.clone().sub(A), rb).addScaledVector(nor, -0.04)
        const deitado = Math.hypot(nor.x, nor.z) < 0.3
        const ang = deitado ? sorte() * Math.PI * 2 : Math.atan2(nor.z, nor.x)
        e.set(sorte() * 0.8 - 0.4, -ang, Math.asin(THREE.MathUtils.clamp(nor.y, -1, 1)) * 0.7 - 0.25 - sorte() * 0.35, 'YZX')
        q.setFromEuler(e)
        const comp = 0.28 + sorte() * 0.16
        m.compose(p, q, t.set(comp, 0.5 + sorte() * 0.15, 0.5 + sorte() * 0.15))
        lista.push(new THREE.Matrix4().multiplyMatrices(copia, m))
        fases.push(sorte() * 6.28); folhas.push(1)
      }
    }
  }
  geo.setAttribute('aFase', new THREE.InstancedBufferAttribute(new Float32Array(fases), 1))
  geo.setAttribute('aFolha', new THREE.InstancedBufferAttribute(new Float32Array(folhas), 1))
  const malha = new THREE.InstancedMesh(geo, mat, lista.length)
  malha.name = 'galhos'; malha.frustumCulled = false
  lista.forEach((mm, i) => malha.setMatrixAt(i, mm))
  return { malha, descartar: () => { geo.dispose(); mat.dispose(); tex.dispose(); malha.dispose() } }
}

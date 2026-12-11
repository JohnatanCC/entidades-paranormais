// A grama do protótipo (11/dez): tufos em pixel só em volta da câmera, uma malha de cópias só (uma chamada de desenho).
// - Cada tufo são dois planos cruzados com uma textura pintada em pixel (32 por metro, como o cenário): folhas de
//   alturas e verdes diferentes, umas secas; 4 tufos diferentes (o sorteio de cada um escolhe).
// - Os tufos ficam numa grade fixa no mundo (com um sorteio por casa). A lista é refeita quando a câmera anda 2 m, mas
//   o que aparece e some é contado no shader a cada quadro, pela distância: nada salta (11/dez, a pedido: a troca a
//   10 m e de 2 em 2 m aparecia muito).
// - Cheia até `perto` (14 m no Médio); daí até a borda cada tufo vai encolhendo aos poucos até sumir (uns antes, outros
//   depois, pelo sorteio dele), e na borda todos somem. O balanço também apaga devagar com a distância: longe, a grama
//   fica parada. O raio e a distância entre os tufos vão pelo nível de qualidade.
// - Só nasce onde o chão é grama (não no caminho de pedra, na praça de terra nem nas covas) e assenta no relevo.
// - Balança com o vento da névoa e abre quando o Matheus passa (no shader; nada por quadro na CPU).
// - A luz e a névoa são as do resto (ar.ts), mas contadas **nos vértices**, não em cada pixel (11/dez, medido: a luz
//   por pixel em cada folha custava tanto quanto o céu inteiro). A cor pintada é afim na cor-base (base · A + B): o
//   vértice conta A e B uma vez e o pixel só lê a textura. E o pixel vazio do tufo é descartado logo no começo.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { nivelAtual } from '../../render/qualidade'
import { GLSL_AR, type Ar } from './ar'

const REFAZ = 2 // m que a câmera anda até refazer a lista
const LONGE = 0.35 // na borda, a fração dos tufos que ainda está de pé
// por nível: até onde a grama vai (m), até onde ela é cheia (m) e a distância entre os tufos (m)
const NIVEL: Record<string, { raio: number; perto: number; espaco: number }> = {
  baixo: { raio: 14, perto: 8, espaco: 0.8 }, medio: { raio: 22, perto: 14, espaco: 0.55 },
  alto: { raio: 26, perto: 17, espaco: 0.48 }, ultra: { raio: 30, perto: 20, espaco: 0.42 },
}
const MAX = Math.ceil(Math.PI * ((NIVEL.ultra.raio + REFAZ) / NIVEL.ultra.espaco) ** 2 * 0.75)

/** Os tufos pintados em pixel (12/dez, na fórmula das texturas dos objetos): 4 tufos de 16 × 16 (meio metro) lado a lado
 *  (o verde cheio, o misturado com seco, o alto com sementes, o baixo e escuro). Cada folha tem largura (2 px na base,
 *  1 na ponta), o lado de cá claro e o de lá escuro, o seu tom; as de trás mais escuras, as da frente por cima; a base
 *  escura (a sombra do tufo). */
const VARIANTES = 4
function textura() {
  const W = 16, d = new Uint8Array(W * VARIANTES * W * 4)
  let s = 11
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647
  const verde = [[22, 34, 22], [34, 52, 28], [48, 72, 36], [64, 92, 44], [84, 112, 52], [104, 128, 60]]
  const seca = [[46, 40, 26], [66, 58, 34], [90, 80, 44], [112, 98, 54], [132, 116, 64], [150, 132, 76]]
  const pinta = (v: number, x: number, y: number, c: number[]) => {
    if (x < 0 || x >= W || y < 0 || y >= W) return
    const k = (y * W * VARIANTES + v * W + x) * 4 // a linha 0 é a de baixo (a base do tufo)
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255
  }
  const QUANTAS = [13, 12, 9, 15], ALTURA = [[6, 15], [5, 14], [9, 16], [3, 8]], SECAS = [0.08, 0.45, 0.25, 0.05]
  for (let v = 0; v < VARIANTES; v++) {
    const n = QUANTAS[v]
    for (let f = 0; f < n; f++) {
      const atras = f < n / 2 // as primeiras ficam atrás: mais escuras, as da frente pintam por cima
      const x0 = 2 + sorte() * 12, h = ALTURA[v][0] + Math.floor(sorte() * (ALTURA[v][1] - ALTURA[v][0]))
      const curva = (sorte() - 0.5) * 0.9, tons = sorte() < SECAS[v] ? seca : verde, tom = Math.floor(sorte() * 2) - (atras ? 1 : 0)
      for (let y = 0; y < h; y++) {
        const x = Math.round(x0 + curva * y * y / h)
        const i = Math.max(0, Math.min(5, Math.floor((y / h) * 4) + 1 + tom))
        if (y < h * 0.5) { pinta(v, x, y, tons[i]); pinta(v, x + 1, y, tons[Math.max(0, i - 2)]) } // a folha larga: o lado claro e o escuro
        else pinta(v, x, y, tons[Math.min(5, i + (y === h - 1 ? 1 : 0))]) // a ponta fina, clara
      }
      if (v === 2 && !atras && h > 12 && sorte() < 0.6) { // a semente no alto
        const x = Math.round(x0 + curva * h)
        pinta(v, x, h, seca[5]); pinta(v, x, h + 1, seca[4]); pinta(v, x - 1, h, seca[3])
      }
    }
    for (let x = 0; x < W; x++) { const k = (v * W + x) * 4; if (d[k + 3]) { d[k] *= 0.6; d[k + 1] *= 0.6; d[k + 2] *= 0.6 } } // a base, na sombra
  }
  const t = new THREE.DataTexture(d, W * VARIANTES, W, THREE.RGBAFormat)
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true
  return t
}

/** Um sorteio fixo por casa da grade (0..1). */
function sorteio(a: number, b: number, k: number) {
  let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(k, 1442695041)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

const VERT = /* glsl */ `uniform vec3 uAgente; uniform vec3 uGrama; // uGrama: o perto, o raio e o quanto fica na borda
attribute float aSorte; attribute float aVariante;
varying vec2 vUv; varying vec3 vA, vB;
void main() {
  vec3 pe = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float l0 = length(pe.xz - cameraPosition.xz);
  // longe, cada tufo encolhe aos poucos até sumir (o sorteio dele diz quando): suave, a cada quadro
  float fica = mix(1.0, uGrama.z, smoothstep(uGrama.x, uGrama.y, l0));
  float tam = smoothstep(aSorte - 0.12, aSorte, fica) * (1.0 - smoothstep(uGrama.y - 3.0, uGrama.y, l0));
  vec3 pos = position * tam;
  // o vento e o Matheus empurram a ponta (a base fica presa); a conta é no mundo e volta para o referencial da cópia.
  // Longe o balanço apaga devagar (a grama fica parada)
  float alto = uv.y * uv.y * tam * (1.0 - smoothstep(uGrama.x * 0.7, uGrama.x * 1.2, l0));
  vec2 vento = normalize(uVento + 1e-4) * (0.05 + 0.05 * sin(uT * 1.7 + pe.x * 0.6 + pe.z * 0.4) + 0.02 * sin(uT * 4.1 + pe.z * 1.3));
  vec2 d = pe.xz - uAgente.xz; float l = max(length(d), 1e-3);
  vec2 abre = d / l * (1.0 - smoothstep(0.25, 0.9, l)) * 0.32 * step(abs(pe.y - uAgente.y), 1.5);
  pos += transpose(mat3(instanceMatrix)) * (vec3(vento.x + abre.x, 0.0, vento.y + abre.y) * alto);
  pos.y -= length(abre) * alto * 0.3; // pisada, deita
  vec4 mundo = modelMatrix * instanceMatrix * vec4(pos, 1.0);
  // a luz e a névoa do resto (pintar), contadas aqui: a normal para cima (acende como o chão; a folha é fina)
  vec3 n = vec3(0.0, 1.0, 0.0);
  vec3 lamp = lampadas(mundo.xyz, n), k;
  arAfimL(mundo.xyz, lamp, k, vB);
  vA = (luzDoCeu(mundo.xyz, n, sombraLua(pe + vec3(0.0, 0.15, 0.0), 0.2)) + lamp) * k; // a sombra da lua: o tufo inteiro de uma vez
  vUv = vec2((uv.x + aVariante) / 4.0, uv.y);
  gl_Position = projectionMatrix * viewMatrix * mundo;
}`
const FRAG = /* glsl */ `uniform sampler2D tTufo; varying vec2 vUv; varying vec3 vA, vB;
void main() {
  vec4 tx = texture2D(tTufo, vUv);
  if (tx.a < 0.5) discard; // o vazio entre as folhas: sai antes de qualquer conta
  gl_FragColor = vec4(tx.rgb * (0.6 + 0.4 * vUv.y) * vA + vB, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export interface Grama { malha: THREE.InstancedMesh; atualizar(cam: THREE.Vector3): void; descartar(): void }

export function montarGrama(ar: Ar, ehGrama: (x: number, z: number) => boolean, altura: (x: number, z: number) => number): Grama {
  const a = new THREE.PlaneGeometry(0.5, 0.5), b = new THREE.PlaneGeometry(0.5, 0.5)
  b.rotateY(Math.PI / 2)
  const geo = mergeGeometries([a, b]); a.dispose(); b.dispose()
  geo.deleteAttribute('normal')
  geo.translate(0, 0.25, 0)
  const tufo = textura()
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...ar.u, tTufo: { value: tufo }, uGrama: { value: new THREE.Vector3() } },
    vertexShader: GLSL_AR + VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
  })

  const sortes = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1), variantes = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1)
  geo.setAttribute('aSorte', sortes); geo.setAttribute('aVariante', variantes)
  const malha = new THREE.InstancedMesh(geo, mat, MAX)
  malha.name = 'grama'; malha.frustumCulled = false; malha.count = 0

  const centro = new THREE.Vector2(1e9, 1e9), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), t = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
  let nivel = ''
  function atualizar(cam: THREE.Vector3) {
    const n = nivelAtual()
    if (n === nivel && Math.hypot(cam.x - centro.x, cam.z - centro.y) < REFAZ) return
    nivel = n; centro.set(cam.x, cam.z)
    const { raio, perto, espaco: e } = NIVEL[n] ?? NIVEL.medio
    ;(mat.uniforms.uGrama.value as THREE.Vector3).set(perto, raio, LONGE)
    // a lista leva tudo o que pode aparecer enquanto a câmera não andar REFAZ metros (o shader decide o tamanho)
    const R = raio + REFAZ
    let i = 0
    for (let gz = Math.floor((cam.z - R) / e); gz <= Math.ceil((cam.z + R) / e); gz++) {
      for (let gx = Math.floor((cam.x - R) / e); gx <= Math.ceil((cam.x + R) / e); gx++) {
        const x = (gx + sorteio(gx, gz, 1)) * e, z = (gz + sorteio(gx, gz, 2)) * e
        const dist = Math.hypot(x - cam.x, z - cam.z)
        if (dist > R || i >= MAX) continue
        // o que já estaria sumido mesmo com a câmera REFAZ metros mais perto não entra
        const sorte = sorteio(gx, gz, 6), fica = 1 - (1 - LONGE) * THREE.MathUtils.smoothstep(dist - REFAZ, perto, raio)
        if (sorte - 0.12 > fica || !ehGrama(x, z)) continue
        const esc = 0.7 + 0.7 * sorteio(gx, gz, 3)
        q.setFromAxisAngle(Y, sorteio(gx, gz, 4) * Math.PI)
        sortes.setX(i, sorte); variantes.setX(i, Math.floor(sorteio(gx, gz, 7) * VARIANTES))
        malha.setMatrixAt(i++, m.compose(p.set(x, altura(x, z) - 0.02, z), q, t.set(esc, esc * (0.8 + 0.5 * sorteio(gx, gz, 5)), esc)))
      }
    }
    malha.count = i; malha.instanceMatrix.needsUpdate = true; sortes.needsUpdate = true; variantes.needsUpdate = true
  }

  return { malha, atualizar, descartar: () => { geo.dispose(); mat.dispose(); tufo.dispose(); malha.dispose() } }
}

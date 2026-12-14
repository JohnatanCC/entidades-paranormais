// A floresta de longe (13/dez, a pedido): pinheiros de mentira, dois planos cruzados com um pinheiro pintado em pixel
// (como a grama e as flores do Minecraft), num anel em volta do cemitério, além dos pinheiros de verdade. Longe, no escuro
// e na névoa, ninguém vê que são planos; cada um custa 4 triângulos (os de verdade, 80), todos numa malha de cópias só.
// - A luz é simples: o céu de cima e a névoa do resto (ar.ts), contadas nos vértices, e mais escura (FLORESTA.escuro)
//   para esconder o desenho; sem lua, sem sombra, sem lâmpada.
// - O pixel vazio é descartado (recorte duro, como a grama): nada de transparência suave, que pesa no celular e acende
//   a borda na névoa.
// - 13/dez, o celular caiu de 60 para 20 fps com ela: o pixel recortado custa caro na placa do celular. Menos árvores,
//   num anel mais estreito, e desenhada depois de todo o resto: o pixel que o cemitério já cobre nem chega a ser pintado.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GLSL_AR, type Ar } from './ar'

// quantos, o anel (m do centro), a altura (m, sorteada), o quanto escurece e o caminho do portão que fica aberto (a meia
// largura, em m, para z > 0)
export const FLORESTA = { quantos: 160, de: 64, ate: 84, altura: [6, 10], escuro: 0.55, portao: 9 }

/** Os pinheiros pintados em pixel: VARIANTES lado a lado, de L × A px (o mais alto, o largo, o torto). Andares de galhos
 *  em triângulo, com a borda serrilhada, o lado de cá mais claro e o de lá escuro; o tronco escuro embaixo. */
const VARIANTES = 3, L = 24, A = 48
function textura() {
  const d = new Uint8Array(L * VARIANTES * A * 4)
  let s = 29
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647
  const tons = [[10, 18, 14], [16, 27, 19], [22, 36, 24], [30, 46, 30], [40, 58, 36]]
  const pinta = (v: number, x: number, y: number, c: number[]) => {
    if (x < 0 || x >= L || y < 0 || y >= A) return
    const k = (y * L * VARIANTES + v * L + x) * 4 // a linha 0 é a de baixo
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255
  }
  const FORMA = [{ andares: 6, largo: 11, torto: 0 }, { andares: 5, largo: 12, torto: 0 }, { andares: 6, largo: 10, torto: 1 }]
  for (let v = 0; v < VARIANTES; v++) {
    const f = FORMA[v], meio = L / 2
    for (let y = 0; y < 6; y++) { pinta(v, meio - 1, y, [26, 20, 16]); pinta(v, meio, y, [18, 14, 12]) } // o tronco
    const topo = A - 1, base = 4, passo = (topo - base) / (f.andares + 0.6)
    for (let i = 0; i < f.andares; i++) {
      // cada andar: da base dele, larga, até a ponta, que encosta no andar de cima
      const y0 = Math.round(base + i * passo), y1 = Math.round(y0 + passo * 1.7), larg = f.largo * (1 - i / (f.andares + 0.5))
      const desvio = f.torto * Math.round((sorte() - 0.5) * 2)
      for (let y = y0; y <= Math.min(y1, topo); y++) {
        const k = 1 - (y - y0) / Math.max(1, y1 - y0), meia = Math.round(larg * k + (sorte() - 0.5) * 1.6)
        for (let x = -meia; x <= meia; x++) {
          const lado = x / Math.max(1, meia) // -1 a esquerda (a luz), 1 a direita (o escuro)
          const t = Math.max(0, Math.min(4, Math.round(2.4 - lado * 1.4 + (y - y0 < 2 ? -1 : 0) + (sorte() - 0.5) * 1.2)))
          pinta(v, Math.round(meio + x + desvio), y, tons[t])
        }
      }
    }
    pinta(v, meio, topo, tons[3]); pinta(v, meio - 1, topo - 1, tons[3])
  }
  const t = new THREE.DataTexture(d, L * VARIANTES, A, THREE.RGBAFormat)
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true
  return t
}

const VERT = /* glsl */ `uniform float uEscuro; attribute float aVariante;
varying vec2 vUv; varying vec3 vA, vB;
void main() {
  vec4 mundo = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 k; arAfimL(mundo.xyz, vec3(0.0), k, vB);
  vA = luzDoCeu(mundo.xyz, vec3(0.0, 1.0, 0.0), 0.0) * k * uEscuro; // só o céu: sem lua e sem lâmpada
  vUv = vec2((uv.x + aVariante) / ${VARIANTES}.0, uv.y);
  gl_Position = projectionMatrix * viewMatrix * mundo;
}`
const FRAG = /* glsl */ `uniform sampler2D tArvore; varying vec2 vUv; varying vec3 vA, vB;
void main() {
  vec4 tx = texture2D(tArvore, vUv);
  if (tx.a < 0.5) discard;
  gl_FragColor = vec4(tx.rgb * vA + vB, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** O anel de pinheiros planos: a malha (uma só) e o descarte. altura = o chão em (x, z). */
export function montarFloresta(ar: Ar, altura: (x: number, z: number) => number) {
  const a = new THREE.PlaneGeometry(L / A, 1), b = new THREE.PlaneGeometry(L / A, 1)
  b.rotateY(Math.PI / 2)
  const geo = mergeGeometries([a, b]); a.dispose(); b.dispose()
  geo.deleteAttribute('normal'); geo.translate(0, 0.5, 0)
  const tex = textura()
  const mat = new THREE.ShaderMaterial({ uniforms: { ...ar.u, tArvore: { value: tex }, uEscuro: { value: FLORESTA.escuro } }, vertexShader: GLSL_AR + VERT, fragmentShader: FRAG, side: THREE.DoubleSide })

  // o sorteio fixo: a mesma floresta toda vez
  let s = 977
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647
  const lista: { x: number; z: number; h: number; giro: number; v: number }[] = []
  for (let tentativa = 0; lista.length < FLORESTA.quantos && tentativa < FLORESTA.quantos * 3; tentativa++) {
    const ang = sorte() * Math.PI * 2, r = FLORESTA.de + Math.sqrt(sorte()) * (FLORESTA.ate - FLORESTA.de) // mais densa por fora
    const x = Math.sin(ang) * r, z = Math.cos(ang) * r
    const h = FLORESTA.altura[0] + sorte() * (FLORESTA.altura[1] - FLORESTA.altura[0]), giro = sorte() * Math.PI, v = Math.floor(sorte() * VARIANTES)
    if (z > 0 && Math.abs(x) < FLORESTA.portao) continue
    lista.push({ x, z, h, giro, v })
  }
  const variantes = new THREE.InstancedBufferAttribute(new Float32Array(lista.length), 1)
  geo.setAttribute('aVariante', variantes)
  const malha = new THREE.InstancedMesh(geo, mat, lista.length)
  malha.name = 'floresta'
  malha.renderOrder = 1 // depois dos opacos: o teste de profundidade descarta o que está atrás da cerca e dos pinheiros
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), t = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
  lista.forEach((f, i) => {
    malha.setMatrixAt(i, m.compose(p.set(f.x, altura(f.x, f.z) - 0.1, f.z), q.setFromAxisAngle(Y, f.giro), t.set(f.h, f.h, f.h)))
    variantes.setX(i, f.v)
  })
  malha.computeBoundingSphere()
  return { malha, descartar: () => { geo.dispose(); mat.dispose(); tex.dispose() } }
}

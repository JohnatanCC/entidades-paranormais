// A névoa em volta do olho (o protótipo visual, 11/dez): as duas peças da névoa que não cabem no material de cada
// coisa (ar.ts faz os bancos e o halo em tudo o que tem chão atrás).
// - O ar do céu: uma esfera em volta da câmera que cobre o céu baixo com a névoa (senão as árvores do fundo, já da cor
//   dela, recortam contra o céu escuro) e soma o halo das lâmpadas onde atrás delas só há céu.
// - Os planos de névoa: poucos planos virados para a câmera, com ruído que anda com o vento, que se repetem numa caixa
//   em volta dela (como a grama do small-magic): andar dentro da névoa, e não só vê-la ao longe. Uma malha de cópias
//   só; o que pesa é a transparência sobreposta, por isso poucos e grandes. A cor, a luz das lâmpadas, o ar e os bancos
//   são contados nos vértices (o plano dividido em pedaços: a névoa é macia, não perde nada); o pixel só faz a forma e o
//   ruído fino (11/dez, medido: os planos eram um quarto do quadro).
import * as THREE from 'three'
import { GLSL_AR, type Ar } from './ar'

const PLANOS = 26 // quantos
const CAIXA = 36 // a caixa em volta da câmera onde eles se repetem (m)

const VERT_CEU = /* glsl */ `
varying vec3 vMundo;
void main() { vec4 m = modelMatrix * vec4(position, 1.0); vMundo = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`
const FRAG_CEU = /* glsl */ `
varying vec3 vMundo;
void main() {
  vec3 r = normalize(vMundo - cameraPosition);
  vec3 nevoa = mix(uNevoa, uNevoaLua, pow(max(dot(r, uLua), 0.0), 4.0) * 0.85);
  float a = 1.0 - smoothstep(uCeuNevoa * 0.45, uCeuNevoa * 1.4, r.y); // inteira até a altura das copas, depois some
  gl_FragColor = vec4(nevoa * a + halo(cameraPosition, r, 300.0), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// o plano: o centro se repete na caixa em volta da câmera e o plano gira em y para olhar para ela
const VERT_PLANO = /* glsl */ `
uniform float uCaixa;
varying vec3 vMundo, vCor; varying vec2 vUv; varying float vSemente, vForca;
void main() {
  vec3 c = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  c.xz = cameraPosition.xz + mod(c.xz - cameraPosition.xz + uCaixa * 0.5, uCaixa) - uCaixa * 0.5;
  vec2 olho = normalize(cameraPosition.xz - c.xz + 1e-4);
  vec3 lado = vec3(olho.y, 0.0, -olho.x);
  vec2 tam = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
  vMundo = c + lado * position.x * tam.x + vec3(0.0, position.y * tam.y, 0.0);
  vUv = uv; vSemente = c.x * 0.37 + instanceMatrix[3].z * 1.3;
  // a cor: a névoa clareada pela lua e pelos lampiões perto (o próprio ar por cima, para sumir ao longe)
  vec3 k, b; arAfim(vMundo, k, b);
  vCor = (mix(uNevoa, uNevoaLua, 0.6) * 1.7 + lampadas(vMundo, normalize(cameraPosition - vMundo)) * 0.35) * k + b;
  // os bancos e a bolha da lamparina (dentro dela os planos somem: a névoa recua)
  float bolha = uLimpa.y * (1.0 - smoothstep(uLimpa.x * 0.6, uLimpa.x * 1.1, distance(vMundo, uLampada[4].xyz)));
  vForca = uPlanos * (0.6 + 0.8 * bancos(vMundo.xz)) * (1.0 - bolha);
  gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.0);
}`
const FRAG_PLANO = /* glsl */ `
varying vec3 vMundo, vCor; varying vec2 vUv; varying float vSemente, vForca;
void main() {
  // a forma: um rolo mole, sumindo nas bordas e mais ralo em cima
  vec2 e = vUv * 2.0 - 1.0;
  float forma = (1.0 - smoothstep(0.35, 1.0, abs(e.x))) * smoothstep(-1.0, -0.55, e.y) * (1.0 - smoothstep(-0.1, 1.0, e.y));
  // o ruído que anda com o vento (o mesmo dos bancos, mais fino)
  vec2 p = vMundo.xz * 0.5 + vec2(vMundo.y * 0.7, vSemente);
  float n = ruido(p * 0.55 - uVento * uT * 0.35) * 0.6 + ruido(p * 1.4 + uVento.yx * uT * 0.5) * 0.4;
  float d = distance(vMundo, cameraPosition);
  float a = forma * smoothstep(0.3, 0.75, n) * smoothstep(1.5, 5.0, d) * vForca;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCor, a);
  // a mesma saída dos materiais do three (o tom e o sRGB), senão a névoa não casa com o que está atrás
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function montarNevoa(ar: Ar) {
  const grupo = new THREE.Group(); grupo.name = 'nevoa'
  // o ar do céu
  const esfera = new THREE.SphereGeometry(300, 24, 12)
  const matCeu = new THREE.ShaderMaterial({
    uniforms: ar.u, vertexShader: VERT_CEU, fragmentShader: GLSL_AR + FRAG_CEU,
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    // a cor já vem multiplicada pela névoa (a), e o halo só soma: o fundo fica com (1 - a)
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  })
  const ceu = new THREE.Mesh(esfera, matCeu); ceu.name = 'ar-do-ceu'; ceu.frustumCulled = false; ceu.renderOrder = 1001
  ceu.onBeforeRender = (_r, _s, cam) => ceu.position.copy(cam.position)
  grupo.add(ceu)

  // os planos de névoa: cada cópia guarda o lugar na caixa, a altura e o tamanho; o shader repete e vira
  const plano = new THREE.PlaneGeometry(1, 1, 8, 3); plano.translate(0, 0.5, 0) // em pedaços: a luz nos vértices
  const matPlano = new THREE.ShaderMaterial({
    uniforms: { ...ar.u, uCaixa: { value: CAIXA } }, vertexShader: GLSL_AR + VERT_PLANO, fragmentShader: GLSL_AR + FRAG_PLANO,
    transparent: true, depthWrite: false, fog: false,
  })
  const planos = new THREE.InstancedMesh(plano, matPlano, PLANOS); planos.name = 'planos-de-nevoa'; planos.frustumCulled = false
  const m = new THREE.Matrix4(), s = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion()
  let semente = 7
  const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < PLANOS; i++) {
    p.set((sorte() - 0.5) * CAIXA, -0.3 + sorte() * 0.5, (sorte() - 0.5) * CAIXA)
    planos.setMatrixAt(i, m.compose(p, q, s.set(7 + sorte() * 7, 2.2 + sorte() * 2.2, 1)))
  }
  grupo.add(planos)

  return { grupo, descartar: () => { esfera.dispose(); matCeu.dispose(); plano.dispose(); matPlano.dispose() } }
}

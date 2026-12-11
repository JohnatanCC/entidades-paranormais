// O céu do protótipo (11/dez): o mesmo jeito do céu do jogo (game/luz/ceu.ts: uma cúpula, um material, só nos pixels
// livres), mais caprichado, para ver se vale levar para o jogo:
// - a lua em pixel com volume: o lado da sombra (um pouco cheia, não redonda chapada), os mares escuros, as crateras com
//   a borda clara, em poucos tons (como pintado à mão);
// - o halo em camadas: o brilho colado nela e o clarão largo;
// - as nuvens: fiapos que andam com o vento, em degraus de pixel; passam na frente da lua e das estrelas, e a borda das
//   que ficam perto da lua acende prateada;
// - as estrelas: de tamanhos e cores diferentes (as fortes em cruz), cintilando; somem perto da lua e no horizonte; e a
//   Via Láctea, uma faixa fraca com mais estrelas.
import * as THREE from 'three'
import { DIR_LUA } from './ar'

const VERT = /* glsl */ `varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0);
  gl_Position = p.xyww;
}`

const FRAG = /* glsl */ `
uniform vec3 uZenite, uHorizonte, uLua; uniform float uEstrelas, uForcaLua, uT, uNuvens; uniform vec2 uVento;
varying vec3 vDir;
float sorte(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float sorte2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sorte2(i), sorte2(i + vec2(1, 0)), f.x), mix(sorte2(i + vec2(0, 1)), sorte2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * ruido(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
// as estrelas de uma camada: o céu em caixinhas, algumas com uma estrela (as fortes em cruz)
vec3 estrelas(vec3 d, float grade, float limiar) {
  vec3 q = d * grade, caixa = floor(q), dentro = fract(q) - 0.5;
  float s = sorte(caixa);
  if (s < limiar) return vec3(0.0);
  float forca = fract(s * 13.7), tam = 0.07 + 0.07 * forca;
  float ponto = step(max(abs(dentro.x), max(abs(dentro.y), abs(dentro.z))), tam);
  // as mais fortes ganham os braços da cruz (um pixel para cada lado)
  vec3 a = abs(dentro);
  float cruz = forca > 0.96 ? step(min(a.x, min(a.y, a.z)), 0.05) * step(max(a.x, max(a.y, a.z)), tam * 2.4) * 0.4 : 0.0;
  vec3 cor = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.86, 0.7), step(0.7, fract(s * 3.1))); // umas azuladas, outras quentes
  float pisca = 0.7 + 0.3 * sin(uT * (0.8 + s * 3.0) + s * 60.0);
  return cor * max(ponto, cruz) * (0.25 + 0.9 * forca) * pisca;
}
void main() {
  vec3 d = normalize(vDir);
  // o degradê
  float alto = smoothstep(-0.02, 0.65, d.y);
  vec3 cor = mix(uHorizonte, uZenite, pow(alto, 0.8));

  // a lua: o referencial dela no céu
  vec3 lx = normalize(cross(vec3(0.0, 1.0, 0.0), uLua)), ly = cross(uLua, lx);
  float frente = dot(d, uLua), ang = sqrt(max(2.0 * (1.0 - frente), 0.0)); // o ângulo até o centro (rad)
  const float RAIO = 0.062; // o raio da lua no céu (rad)
  vec2 mv = vec2(dot(d, lx), dot(d, ly)) / RAIO;
  vec2 mq = (floor(mv * 11.0) + 0.5) / 11.0; // 22 pixels de lado a lado
  float r = length(mq), disco = step(r, 1.0) * step(0.0, frente);

  // as nuvens: um céu nublado, macio (11/dez, a pedido: como uma nebulosa, não fiapos soltos). Um plano alto visto de
  // baixo, andando com o vento, em duas camadas: os mantos largos e os fiapos por cima; somem no horizonte
  // (só onde elas aparecem: abaixo do horizonte não há nuvem, e as oito camadas de ruído são o mais caro do céu)
  float dens = 0.0;
  if (d.y > -0.05 && uNuvens > 0.0) {
    vec2 pn = d.xz / (d.y + 0.25) * 0.9 + uVento * uT * 0.012;
    float largo = fbm(pn * 0.8), fino = fbm(pn * 2.6 + vec2(largo * 1.5, 0.0) + uVento * uT * 0.01);
    float bruto = largo * 0.65 + fino * 0.45;
    dens = smoothstep(0.75 - uNuvens * 0.5, 1.05 - uNuvens * 0.35, bruto) * smoothstep(0.0, 0.25, d.y + 0.05);
  }
  float nuvem = dens;

  // as estrelas (duas camadas e a Via Láctea), apagadas pela lua, pelo horizonte e pelas nuvens
  // (só onde aparecem: acima do horizonte, longe da lua, fora do miolo das nuvens; a Via Láctea só na faixa dela)
  float some = smoothstep(0.04, 0.3, d.y) * smoothstep(0.08, 0.5, ang) * (1.0 - nuvem * 0.9) * uEstrelas;
  if (some > 0.003) {
    vec3 nVia = normalize(vec3(0.35, 0.55, 0.75));
    float faixa = exp(-pow(dot(d, nVia) / 0.2, 2.0)), via = 0.0;
    if (faixa > 0.01) via = faixa * (0.4 + 0.8 * fbm(vec2(dot(d, lx), dot(d, ly)) * 7.0));
    vec3 brilhos = estrelas(d, 150.0, 0.978) + estrelas(d.zxy, 240.0, 0.984 - via * 0.04) * 0.55;
    cor += brilhos * some;
    cor += vec3(0.5, 0.55, 0.8) * via * 0.035 * some;
  }

  // o halo: o brilho colado e o clarão largo
  float halo = exp(-ang / 0.035) * 0.55 + exp(-ang / 0.22) * 0.14 + exp(-ang / 0.7) * 0.05;
  vec3 corHalo = vec3(0.55, 0.68, 1.0) * halo;
  cor += corHalo * uForcaLua * (1.0 - nuvem * 0.6); // também atrás do disco: o lado escuro da lua mostra este céu

  // a lua: uma esfera com o sol de lado (a sombra num canto), os mares e as crateras, em poucos tons
  if (disco > 0.0) {
    vec3 n = vec3(mq, sqrt(max(1.0 - r * r, 0.0)));
    float luz = clamp(dot(n, normalize(vec3(-0.68, 0.25, 0.69))) * 1.2 + 0.1, 0.0, 1.0);
    float mar = smoothstep(0.52, 0.6, fbm(mq * 2.1 + vec2(3.7, 1.2)));
    float cratera = 0.0, borda = 0.0;
    for (int i = 0; i < 6; i++) {
      vec2 c = vec2(sorte2(vec2(float(i), 1.0)), sorte2(vec2(float(i), 2.0))) * 1.4 - 0.7;
      float rc = 0.08 + 0.1 * sorte2(vec2(float(i), 3.0)), dc = length(mq - c);
      cratera = max(cratera, step(dc, rc)); borda = max(borda, step(dc, rc + 0.07) * step(rc, dc) * step(0.0, dot(mq - c, vec2(-0.6, 0.5))));
    }
    float tom = luz * (1.0 - 0.4 * mar) * (1.0 - 0.22 * cratera) + 0.12 * borda * luz;
    tom *= 1.0 - 0.25 * smoothstep(0.75, 1.0, r); // a borda mais escura
    tom = floor(tom * 6.0 + 0.5) / 6.0; // seis tons, como pintada
    // o lado escuro não é uma mancha: deixa ver o céu de trás (senão a lua parece recortada, na frente de tudo)
    vec3 lua = mix(cor, vec3(0.9, 0.92, 0.98) * min(uForcaLua, 1.0), tom); // não passa do branco: os tons aparecem
    cor = mix(cor, lua, exp(-nuvem * 3.0) * min(uForcaLua, 1.0)); // a nuvem passa na frente: a lua some no miolo dela (e de dia, sem força)
  }

  // as nuvens por cima: azuis, acesas pela lua (mais claras perto dela, no escuro longe dela), o miolo um pouco mais
  // escuro que a borda
  vec3 corNuvem = mix(uHorizonte, uZenite, 0.35) * 1.5 + vec3(0.02, 0.04, 0.1);
  float luar = exp(-ang / 0.45) * 0.6 + exp(-ang / 1.2) * 0.25;
  corNuvem += vec3(0.25, 0.38, 0.75) * luar * uForcaLua * (1.0 - 0.35 * smoothstep(0.6, 1.0, dens));
  // a nuvem que passa na frente da lua acende por trás (a luz atravessa o véu)
  corNuvem += vec3(0.55, 0.65, 0.9) * exp(-ang / 0.09) * 0.9 * uForcaLua * (1.0 - 0.5 * nuvem);
  cor = mix(cor, corNuvem, nuvem * 0.85);

  gl_FragColor = vec4(cor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export interface CeuProto {
  malha: THREE.Mesh; zenite: THREE.Color; horizonte: THREE.Color
  u: { uEstrelas: { value: number }; uForcaLua: { value: number }; uT: { value: number }; uNuvens: { value: number }; uVento: { value: THREE.Vector2 } }
}

export function novoCeuProto(vento: THREE.Vector2): CeuProto {
  const zenite = new THREE.Color(), horizonte = new THREE.Color()
  const u = { uZenite: { value: zenite }, uHorizonte: { value: horizonte }, uLua: { value: DIR_LUA.clone() }, uEstrelas: { value: 1 }, uForcaLua: { value: 1.6 }, uT: { value: 0 }, uNuvens: { value: 0.6 }, uVento: { value: vento } }
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false })
  const malha = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mat)
  malha.name = 'ceu'; malha.frustumCulled = false; malha.renderOrder = 1000
  return { malha, zenite, horizonte, u }
}

export function descartarCeuProto(c: CeuProto) { c.malha.geometry.dispose(); (c.malha.material as THREE.Material).dispose() }

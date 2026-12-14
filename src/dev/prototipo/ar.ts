// O protótipo visual (11/dez): a técnica de luz do small-magic (src/air.js dele, código MIT de Patch) trazida para a
// noite do CROS, para ver como ficaria. A luz é pintada no shader com regras de pintor: o luar frio e o céu azul, o
// âmbar de poucas lâmpadas, e o ar entre o olho e cada coisa (a névoa) que empalidece o longe, mais clara na direção da
// lua e mais grossa rente ao chão.
// A sombra da lua também é nossa (13/dez, sombra.ts): tirada uma vez ao abrir, lida num pixel. O material ainda é um
// Lambert (a base dos remendos), mas a luz dele não entra na cor. Fica no Modo desenvolvedor, fora do jogo.
// A névoa "volumétrica" (11/dez, no clima do Silent Hill) sem marchar raios, em três camadas baratas: os bancos que
// andam com o vento (um ruído na densidade), o halo das lâmpadas (a luz que o ar espalha no caminho do olho, numa conta
// fechada por lâmpada) e os planos de névoa em volta da câmera (nevoa.ts).
import * as THREE from 'three'

const RUIDO = 256 // o lado da textura do ruído
// a lua do protótipo (12/dez, a pedido: um pouco mais baixa): o mesmo rumo da do jogo (LUA, maps/ambientes.ts), a 28° do
// horizonte em vez de 38°. O luar vem de lá também: um pouco mais deitado
export const DIR_LUA = new THREE.Vector3(-0.508, 0.469, -0.722).normalize()
const lin = (hex: string, k = 1) => new THREE.Color(hex).multiplyScalar(k)

/** As cores e os números do ar (as cores já em luz linear). */
export const AR = {
  lua: lin('#a9c2f0', 1.0), // o luar direto
  ceu: lin('#4a64a8', 0.32), // a luz do céu aberto: o que o luar não pega fica azul, nunca cinza
  contorno: lin('#c8d8ff', 0.5), // a luz rasante nas bordas, do lado da lua
  nevoa: lin('#0e1626'), // a cor da névoa (e a do horizonte do céu)
  nevoaLua: lin('#33476e'), // a névoa olhando para a lua
  densidade: 0.026, // a névoa geral
  rasteira: [0.1, 1.4] as const, // a névoa rente ao chão: quanto mais grossa e até que altura (m) ela cai pela metade
  lampada: lin('#ff9a48', 1.3), // o âmbar dos lampiões
  lamparina: lin('#ffd2a0'), // a lamparina do Matheus: um branco quente, menos saturado que os lampiões (para enxergar)
  vento: [0.55, 0.2] as const, // para onde os bancos de névoa andam (m/s, em x e z)
}

/** Os dois climas de névoa para comparar: a noite clara de agora e a densa, no clima do Silent Hill (vê-se uns 20 m). */
export const NEVOAS = {
  noite: { nome: 'Noite clara', nevoa: lin('#0b1730'), nevoaLua: lin('#2b4a84'), densidade: 0.026, rasteira: [0.1, 1.4], halo: 0.045, planos: 0.22, ceu: 0.06, chao: [0.7, 0.32] },
  densa: { nome: 'Densa (Silent Hill)', nevoa: lin('#182640'), nevoaLua: lin('#3d5a8e'), densidade: 0.085, rasteira: [0.22, 2.2], halo: 0.08, planos: 0.38, ceu: 0.32, chao: [1.6, 0.42] },
}
export type Nevoa = keyof typeof NEVOAS
/** O dia (13/dez, a pedido: para ver as sombras): o sol no lugar da lua, no mesmo ponto do céu; o céu e a névoa claros. */
export const DIA = {
  sol: lin('#fff0d8', 2.6), ceu: lin('#8fb0e8', 0.75), contorno: lin('#fff4e0', 0.35),
  nevoa: lin('#a9bdd6'), nevoaSol: lin('#f3e6d0'), densidade: 0.008, zenite: '#3f78c8',
}
/** As três camadas, para ligar e desligar e ver o que cada uma soma. */
export interface Camadas { bancos: boolean; halo: boolean; planos: boolean; chao: boolean; grama: boolean }

export interface Ar {
  u: Record<string, THREE.IUniform>
  /** As 5 lâmpadas: (x, y, z, alcance em m) e a cor de cada uma; as 4 primeiras são do cemitério, a quinta é a
   *  lamparina do Matheus (anda com ele). */
  lampadas: THREE.Vector4[]
  cores: THREE.Vector3[]
  /** A grama (grama.ts), que as camadas também ligam e desligam. */
  grama?: THREE.Object3D
}

export function novoAr(): Ar {
  const lampadas = [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, -999, 0, 1))
  const cores = [0, 1, 2, 3, 4].map(() => new THREE.Vector3())
  // a grade do ruído: valores sorteados, repetindo a cada RUIDO (o filtro linear mistura os vizinhos)
  const dados = new Uint8Array(RUIDO * RUIDO * 4)
  let s = 3
  for (let i = 0; i < dados.length; i += 4) dados[i] = Math.floor(((s = (s * 16807) % 2147483647) / 2147483647) * 256)
  const tRuido = new THREE.DataTexture(dados, RUIDO, RUIDO, THREE.RGBAFormat)
  tRuido.wrapS = tRuido.wrapT = THREE.RepeatWrapping; tRuido.magFilter = tRuido.minFilter = THREE.LinearFilter; tRuido.needsUpdate = true
  const u = {
    tRuido: { value: tRuido },
    uT: { value: 0 },
    uLua: { value: DIR_LUA.clone() },
    uCorLua: { value: AR.lua }, uCorCeu: { value: AR.ceu }, uContorno: { value: AR.contorno },
    uNevoa: { value: AR.nevoa.clone() }, uNevoaLua: { value: AR.nevoaLua.clone() }, uDensidade: { value: AR.densidade },
    uRasteira: { value: new THREE.Vector2(...AR.rasteira) },
    uLampada: { value: lampadas }, uCorLampada: { value: cores },
    uVento: { value: new THREE.Vector2(...AR.vento) }, uBancos: { value: 1 }, uHalo: { value: 0 }, uPlanos: { value: 0 }, uCeuNevoa: { value: 0.06 },
    uChao: { value: new THREE.Vector2(0, 0.4) }, // a névoa do chão: a densidade rente ao chão e a altura (m) em que ela cai a 37%
    uLimpa: { value: new THREE.Vector2(0, 0) },
    // a sombra da lua, tirada uma vez (sombra.ts); até lá, uma textura de um pixel no luar
    tSombra: { value: semSombra() }, uSombraM: { value: new THREE.Matrix4() }, uSombraProf: { value: 1 },
    uAgente: { value: new THREE.Vector3(0, -999, 0) }, // onde o Matheus pisa: a grama abre (grama.ts) // a bolha de ar limpo da lamparina: o raio (m) e o quanto limpa (0..1)
  }
  return { u, lampadas, cores }
}

/** Um pixel no luar: a sombra antes de ser tirada. */
function semSombra() {
  const t = new THREE.DataTexture(new Uint8Array([255, 255]), 1, 1, THREE.RGFormat, THREE.UnsignedByteType)
  t.needsUpdate = true
  return t
}

/** Troca o clima da névoa e liga as camadas (só uniforms: nenhum material recompila); de dia, o sol e o ar claro. */
export function aplicarNevoa(ar: Ar, qual: Nevoa, c: Camadas, dia = false) {
  const n = NEVOAS[qual]
  ;(ar.u.uNevoa.value as THREE.Color).copy(dia ? DIA.nevoa : n.nevoa); (ar.u.uNevoaLua.value as THREE.Color).copy(dia ? DIA.nevoaSol : n.nevoaLua)
  ar.u.uCorLua.value = dia ? DIA.sol : AR.lua; ar.u.uCorCeu.value = dia ? DIA.ceu : AR.ceu; ar.u.uContorno.value = dia ? DIA.contorno : AR.contorno
  ar.u.uDensidade.value = dia ? DIA.densidade : n.densidade; (ar.u.uRasteira.value as THREE.Vector2).set(dia ? 0 : n.rasteira[0], n.rasteira[1])
  ar.u.uCeuNevoa.value = n.ceu // até que altura do céu a névoa cobre (o seno do ângulo)
  ;(ar.u.uChao.value as THREE.Vector2).set(c.chao && !dia ? n.chao[0] : 0, n.chao[1]) // de dia, o ar limpo: sem a névoa do chão, os planos e o halo
  if (ar.grama) ar.grama.visible = c.grama
  ar.u.uBancos.value = c.bancos ? 1 : 0; ar.u.uHalo.value = c.halo && !dia ? n.halo : 0; ar.u.uPlanos.value = c.planos && !dia ? n.planos : 0
}

/** O que todo material pintado divide: o ar, as lâmpadas, a luz e o ruído. */
export const GLSL_AR = /* glsl */ `
uniform float uT; uniform vec3 uLua, uCorLua, uCorCeu, uContorno, uNevoa, uNevoaLua; uniform float uDensidade; uniform vec2 uRasteira;
uniform sampler2D tSombra; uniform mat4 uSombraM; uniform float uSombraProf;
uniform vec4 uLampada[5]; uniform vec3 uCorLampada[5]; uniform vec2 uVento; uniform float uBancos, uHalo, uPlanos, uCeuNevoa; uniform vec2 uLimpa, uChao; uniform sampler2D tRuido;
// a sombra da lua (sombra.ts): 1 no luar, 0 na sombra. vies (m): o quanto o ponto pode ficar atrás da superfície que a
// sombra gravou sem se sombrear (a própria superfície). Um pixel só, sem suavizar: a borda em degraus, como pintada
float sombraLua(vec3 p, float vies) {
  vec3 s = (uSombraM * vec4(p, 1.0)).xyz;
  if (any(lessThan(s.xy, vec2(0.0))) || any(greaterThan(s.xy, vec2(1.0)))) return 1.0;
  vec2 rg = texture2D(tSombra, s.xy).rg;
  return step(s.z - vies / uSombraProf, (rg.r * 65280.0 + rg.g * 255.0) / 65535.0);
}
// o ponto de um pixel da superfície: preso na grade de 32 por metro das texturas (a sombra muda de pixel em pixel) e
// um pouco para fora dela, na normal
float sombraDoPixel(vec3 mundo, vec3 n) { return sombraLua((floor(mundo * 32.0) + 0.5) / 32.0 + n * 0.06, 0.04); }
float sorteio(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// o ruído suave: os valores da grade vêm de uma textura (uma leitura no lugar de quatro senos, 11/dez); a leitura no
// ponto suavizado (i + f suave) faz a própria placa misturar os quatro cantos, igual à conta à mão
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(tRuido, (i + f + 0.5) / ${RUIDO}.0).r; }
// os bancos de névoa: dois ruídos que andam com o vento, de 0 a 1 (onde a névoa engrossa e onde abre)
float bancos(vec2 p) { return ruido(p * 0.06 - uVento * uT * 0.06) * 0.65 + ruido(p * 0.17 - uVento.yx * uT * 0.13) * 0.35; }
// o halo das lâmpadas: a luz que o ar espalha entre o olho (o) e a distância d na direção r. A conta fechada de uma luz
// pontual numa névoa uniforme: a integral de 1 / (h² + (t - b)²) no caminho, sem marchar o raio
vec3 halo(vec3 o, vec3 r, float d) {
  vec3 s = vec3(0.0);
  // só os quatro lampiões do cemitério: a lamparina (a quinta) fica colada na câmera, todo raio passa perto dela e o
  // halo dela tingia o céu e a névoa inteiros (11/dez); ela acende o chão, as coisas e a névoa do chão em volta
  for (int i = 0; i < 4; i++) {
    vec3 q = uLampada[i].xyz - o; float b = dot(q, r), h = sqrt(max(dot(q, q) - b * b, 0.09));
    s += uCorLampada[i] * (atan((d - b) / h) - atan(-b / h)) / h * exp(-max(b, 0.0) * uDensidade * 1.2 - h * 0.3); // longe do raio, o ar já apagou a luz: o halo não tinge tudo
  }
  s *= uHalo;
  return s / (1.0 + 0.6 * s); // perto da chama, satura macio em vez de estourar
}
// a bolha da lamparina (a quinta lâmpada): quanto do caminho do olho até o ponto passa dentro dela, já descontado o
// quanto ela limpa. A névoa conta só o resto do caminho: erguida, a névoa recua em volta do Matheus
float limpo(vec3 o, vec3 r, float d) {
  vec3 q = uLampada[4].xyz - o; float b = dot(q, r), h2 = dot(q, q) - b * b, R2 = uLimpa.x * uLimpa.x;
  if (h2 >= R2) return 0.0;
  float meia = sqrt(R2 - h2), dentro = max(min(b + meia, d) - max(b - meia, 0.0), 0.0);
  return dentro * uLimpa.y * (1.0 - h2 / R2 * 0.5); // mais limpo no meio da bolha, macio na borda
}
// o ar entre o olho e um ponto: a névoa geral e a rasteira (mais grossa embaixo: conta pela altura média do caminho),
// as duas variando com os bancos (no ponto e no meio do caminho); e o halo das lâmpadas por cima
vec3 lampadas(vec3 mundo, vec3 n);
// a névoa do chão: uma manta densa colada no chão (some em poucos palmos de altura), com o trecho do caminho do olho que
// passa por ela contado exato (a integral da névoa que cai com a altura). A bolha da lamparina NÃO tira esta: a luz só
// acende a manta (os lampiões e a lamparina pintam ela de âmbar onde chegam)
// (devolve a cor da manta e o quanto ela cobre: a cor final é mix(cor, manta, cobre)). As lâmpadas no ponto (lamp) e os
// bancos (bm) vêm de quem chama: a coisa pintada já contou os dois (11/dez: contar de novo aqui era o peso da manta)
vec3 nevoaDoChao(vec3 mundo, float d, vec3 lamp, float bm, out float cobre) {
  cobre = 0.0;
  if (uChao.x <= 0.0) return vec3(0.0);
  float H = uChao.y, y0 = max(cameraPosition.y, 0.0), y1 = max(mundo.y, 0.0), dy = y1 - y0;
  float e0 = exp(-y0 / H), e1 = exp(-y1 / H);
  float tau = uChao.x * d * (abs(dy) > 1e-3 ? H * (e0 - e1) / dy : e0);
  tau *= 0.35 + 1.3 * ruido(mundo.xz * 0.35 - uVento * uT * 0.25) * mix(1.0, 0.4 + 1.2 * bm, uBancos); // os fiapos
  cobre = (1.0 - exp(-tau)) * 0.95;
  return mix(uNevoa, uNevoaLua, 0.55) * 1.6 + lamp * 0.45;
}
// o ar como conta afim (11/dez): ar(cor) = cor · k + c. lamp: a luz das lâmpadas no ponto (para a manta do chão)
void arAfimL(vec3 mundo, vec3 lamp, out vec3 k, out vec3 c) {
  vec3 v = mundo - cameraPosition; float d = length(v);
  float bm = bancos(mundo.xz);
  float g1; vec3 manta = nevoaDoChao(mundo, d, lamp, bm, g1);
  float h = max(0.5 * (mundo.y + cameraPosition.y), 0.0);
  float nb = 0.5 * (bm + bancos(0.5 * (mundo.xz + cameraPosition.xz)));
  float kb = mix(1.0, 0.25 + 1.5 * nb, uBancos);
  vec3 r = v / max(d, 1e-3);
  float f = 1.0 - exp(-max(d - limpo(cameraPosition, r, d), 0.0) * (uDensidade * mix(1.0, 0.6 + 0.8 * nb, uBancos) + uRasteira.x * exp(-h / uRasteira.y) * kb));
  vec3 nevoa = mix(uNevoa, uNevoaLua, pow(max(dot(r, uLua), 0.0), 4.0) * 0.85);
  float g2 = f * 0.985;
  k = vec3((1.0 - g1) * (1.0 - g2));
  c = manta * g1 * (1.0 - g2) + nevoa * g2 + halo(cameraPosition, r, d);
}
// quem não tem a luz das lâmpadas à mão (os planos de névoa, nos vértices): conta aqui, na altura da manta
void arAfim(vec3 mundo, out vec3 k, out vec3 c) { arAfimL(mundo, lampadas(vec3(mundo.x, min(mundo.y, uChao.y), mundo.z), vec3(0.0, 1.0, 0.0)), k, c); }
vec3 ar(vec3 cor, vec3 mundo) { vec3 k, c; arAfim(mundo, k, c); return cor * k + c; } // o que brilha sozinho (brilho)
// a luz dos lampiões e da lamparina num ponto (cinco, feitas na conta: nenhuma é luz do three.js)
vec3 lampadas(vec3 mundo, vec3 n) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec3 l = uLampada[i].xyz - mundo; float dl = length(l), d = dl / uLampada[i].w;
    s += uCorLampada[i] * (1.0 - smoothstep(0.55, 1.0, d)) / (1.0 + 9.0 * d * d) * (0.3 + 0.7 * max(dot(n, l / max(dl, 1e-3)), 0.0));
  }
  return s;
}
// a luz que uma coisa recebe (o quanto multiplica a cor-base): o luar (já com a sombra), o céu (de cima mais, de lado
// menos), o contorno e os lampiões
// (sem as lâmpadas: quem chama soma, e passa a mesma conta para a manta do chão)
vec3 luzDoCeu(vec3 mundo, vec3 n, float sombra) {
  float luar = sombra * max(dot(n, uLua), 0.0);
  vec3 c = uCorLua * luar + uCorCeu * (0.4 + 0.6 * (n.y * 0.5 + 0.5));
  vec3 olho = normalize(cameraPosition - mundo);
  return c + uContorno * pow(1.0 - abs(dot(n, olho)), 3.0) * (0.25 + 0.75 * sombra) * max(dot(n, uLua) + 0.4, 0.0);
}
// a cor de uma coisa: a luz (as cinco lâmpadas contadas uma vez só) e o ar
vec3 pintar(vec3 base, vec3 mundo, vec3 n, float sombra) {
  vec3 lamp = lampadas(mundo, n), k, c;
  arAfimL(mundo, lamp, k, c);
  return base * (luzDoCeu(mundo, n, sombra) + lamp) * k + c;
}
`

/** A textura que se repete dentro da célula do atlas (14/dez, o celular: a igreja era 9 mil triângulos de peças e 20 mil
 *  de cortes de 1 m, para cada pedaço caber numa célula). A face grande do Blender (tools/blender/estilo.py, repete) traz
 *  no UV a célula e o ponto em metros, num número só: (coluna + 1) × 100 + 50 + metros. O UV comum fica entre 0 e 1.
 *  celulaUv devolve o UV de verdade, dentro da célula; amostra lê a cor com o tamanho de pixel do plano contínuo (o
 *  fract pula na emenda, e o mipmap pegaria o nível mais borrado ali: a linha na junta). A amostra é só do pixel. */
export const GLSL_CELULA_UV = /* glsl */ `#ifndef CELULA_UV
#define CELULA_UV
vec2 celulaUv(vec2 uv) {
  if (uv.x < 50.0) return uv;
  vec2 c = floor(uv / 100.0) - 1.0;
  return (c + 0.5 / 32.0 + fract(uv) * (31.0 / 32.0)) / 8.0; // meio texel para dentro: não pega a vizinha
}
#endif
`
export const GLSL_ATLAS = GLSL_CELULA_UV + /* glsl */ `vec4 amostra(sampler2D t, vec2 uv) {
  if (uv.x < 50.0) return texture2D(t, uv);
  vec2 g = uv * (31.0 / 256.0);
  return textureGrad(t, celulaUv(uv), dFdx(g), dFdy(g));
}
`

/** Um material pintado: o Lambert é só a base (a sombra vem de sombraLua); `cor` é o GLSL que dá a cor-base, com
 *  vMundo (o ponto no mundo), n (a normal no mundo) e vUvM (o UV do modelo) à mão, e termina em `vec3 base = ...;`. */
export function pintado(ar: Ar, o: { chave: string; cor: string; pars?: string; extra?: Record<string, THREE.IUniform>; arNoVertice?: boolean; mexe?: string; depois?: string }) {
  const m = new THREE.MeshLambertMaterial()
  // depois (12/dez): o GLSL que ainda muda a cor pronta (outgoingLight), com base à mão: os olhos acesos do corvo
  // arNoVertice (o chão, 11/dez): a névoa, o halo e a manta contados nos vértices, não em cada pixel. Só para malha fina
  // (o chão tem um vértice por metro; os modelos do Blender, faces de até 1 m: 12/dez; a névoa é macia): o pixel fica com a textura e as lâmpadas
  // mexe (12/dez): uma conta que move os vértices (as flores que balançam), antes de virar mundo; vê uT, uVento e pars
  const vert = (o.arNoVertice ? GLSL_AR + 'varying vec3 vArK, vArC;\n' : o.mexe ? 'uniform float uT; uniform vec2 uVento;\n' : '') + (o.mexe ? o.pars ?? '' : '')
  const naPonta = o.arNoVertice ? '\n  arAfim(vMundo, vArK, vArC);' : ''
  const fim = o.arNoVertice
    ? 'outgoingLight = base * (luzDoCeu(vMundo, n, sombraDoPixel(vMundo, n)) + lampadas(vMundo, n)) * vArK + vArC;'
    : 'outgoingLight = pintar(base, vMundo, n, sombraDoPixel(vMundo, n));'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ar.u, o.extra)
    s.vertexShader = vert + 'varying vec3 vMundo; varying vec3 vNm; varying vec2 vUvM;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.mexe ?? ''))
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vNm = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz);')
      .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 pm = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  pm = instanceMatrix * pm;
  #endif
  vMundo = (modelMatrix * pm).xyz; vUvM = uv;${naPonta}`)
    s.fragmentShader = GLSL_AR + (o.arNoVertice ? 'varying vec3 vArK, vArC;\n' : '') + 'varying vec3 vMundo; varying vec3 vNm; varying vec2 vUvM;\n' + (o.pars ?? '') + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = directionalLights[0].direction;')
      .replace('#include <opaque_fragment>', `vec3 n = normalize(vNm);\n  ${o.cor}\n  ${fim}\n  ${o.depois ?? ''}\n  #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => o.chave
  return m
}

/** O que brilha sozinho (os blocos "luz_": as janelas da capela, as velas): sem luz nenhuma, mas dentro do ar. Sem isto
 *  ele aparecia aceso através da névoa, como se estivesse na frente dela (11/dez). atlas (o dos objetos do Blender,
 *  14/dez): a chama das velas, um plano pintado, tem o vazio recortado (o 4º canal) e troca entre dois quadros
 *  (CELULA_CHAMA e a vizinha da direita), cada vela no seu tempo (as voltas inteiras do u, gravadas pelo Blender:
 *  o "salto" de cada vela); os dois lados. */
export const CELULA_CHAMA = 50 // tools/blender/cemiterio.py, a estampa 'chama' (coluna 2, linha 6)
export function brilho(ar: Ar, mapa: THREE.Texture | null, forca: number, atlas = false) {
  const m = new THREE.MeshBasicMaterial({ map: mapa, color: new THREE.Color(forca, forca, forca) })
  const cor = atlas ? /* glsl */ `vec2 uvc = vMapUv;
  float salto = floor(uvc.x);
  if (uvc.x < 50.0 && abs(floor(uvc.y * 8.0) * 8.0 + floor(fract(uvc.x) * 8.0) - ${CELULA_CHAMA}.0) < 0.5
      && mod(floor(uT * (5.0 + salto) + salto * 0.37), 2.0) > 0.5) uvc.x += 0.125;
  vec4 tx = amostra(map, uvc);
  if (tx.a < 0.5) discard;
  diffuseColor *= tx;` : 'diffuseColor *= amostra(map, vMapUv); // a face grande repete a textura (GLSL_ATLAS)'
  if (atlas) m.side = THREE.DoubleSide
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ar.u)
    s.vertexShader = 'varying vec3 vMundo;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 pm = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  pm = instanceMatrix * pm;
  #endif
  vMundo = (modelMatrix * pm).xyz;`)
    s.fragmentShader = GLSL_AR + GLSL_ATLAS + 'varying vec3 vMundo;\n' + s.fragmentShader
      .replace('#include <map_fragment>', cor)
      .replace('#include <opaque_fragment>', 'outgoingLight = ar(outgoingLight, vMundo);\n  #include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => 'proto-brilho' + (atlas ? '-atlas' : '')
  return m
}

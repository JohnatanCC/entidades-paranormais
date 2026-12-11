import * as THREE from 'three'
import type { Ar } from './ar'

// A sombra da lua pintada (13/dez): a lua e o cemitério não se mexem, então a sombra é tirada UMA vez, ao abrir, vista
// da lua, e guardada numa textura de profundidade. Cada material só lê um pixel dela (ar.ts, sombraLua): nenhuma sombra
// refeita por quadro, como a luz pintada do small-magic. Lida sem suavizar, ela tem a borda em degraus, como os pixels
// das texturas. O que anda (o Matheus, os corvos) não entra: eles levam a sombra redonda embaixo.

/** O raio coberto (m, em volta do meio): a cerca está a 37 m, os pinheiros logo depois; fora disso tudo fica no luar. */
const RAIO = 58
/** O lado da textura: 1024 no Baixo, 2048 nos outros (2 bytes por pixel: 2 MB e 8 MB). */
export const LADO_SOMBRA = { baixo: 1024, outros: 2048 }

const VERT = /* glsl */ `#include <common>
void main() {
  #include <begin_vertex>
  #include <project_vertex>
}`
// a profundidade (0 perto da lua, 1 longe) em 16 bits, nos canais vermelho e verde
const FRAG = /* glsl */ `void main() {
  float h = floor(gl_FragCoord.z * 65535.0);
  gl_FragColor = vec4(floor(h / 256.0) / 255.0, mod(h, 256.0) / 255.0, 0.0, 1.0);
}`

export interface Sombra { textura: THREE.DataTexture; descartar(): void }

/** Tira a sombra de `grupo` vista da lua (`dir`: para onde ela está) e liga a textura no ar. */
export function assarSombra(gl: THREE.WebGLRenderer, ar: Ar, grupo: THREE.Object3D, dir: THREE.Vector3, lado: number): Sombra {
  // a câmera da lua: de lado, ela cobre o disco do cemitério; de pé, o disco deitado (encurtado pelo ângulo) e a altura
  // do que é alto (a torre da igreja)
  const caixa = new THREE.Box3().setFromObject(grupo)
  const alto = Math.min(caixa.max.y, 40), seno = dir.y, cosseno = Math.sqrt(1 - seno * seno)
  const cam = new THREE.OrthographicCamera(-RAIO, RAIO, RAIO * seno + alto * cosseno, -RAIO * seno - 2, 1, 400)
  cam.position.copy(dir).multiplyScalar(200)
  cam.up.set(0, 1, 0)
  cam.lookAt(0, 0, 0)
  cam.updateMatrixWorld(); cam.updateProjectionMatrix()

  const alvo = new THREE.WebGLRenderTarget(lado, lado, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true })
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })
  const cena = new THREE.Scene()
  cena.overrideMaterial = mat
  const pai = grupo.parent
  cena.add(grupo)
  const antes = { alvo: gl.getRenderTarget(), cor: gl.getClearColor(new THREE.Color()), alfa: gl.getClearAlpha() }
  gl.setRenderTarget(alvo)
  gl.setClearColor(0xffffff, 1) // o vazio é o mais longe: no luar
  gl.clear()
  gl.render(cena, cam)
  // lê de volta e guarda só os dois canais (a metade da memória); o alvo, com a profundidade dele, vai embora
  const rgba = new Uint8Array(lado * lado * 4)
  gl.readRenderTargetPixels(alvo, 0, 0, lado, lado, rgba)
  gl.setRenderTarget(antes.alvo); gl.setClearColor(antes.cor, antes.alfa)
  cena.remove(grupo)
  if (pai) pai.add(grupo)
  alvo.dispose(); mat.dispose()

  const rg = new Uint8Array(lado * lado * 2)
  for (let i = 0, j = 0; i < rg.length; i += 2, j += 4) { rg[i] = rgba[j]; rg[i + 1] = rgba[j + 1] }
  const textura = new THREE.DataTexture(rg, lado, lado, THREE.RGFormat, THREE.UnsignedByteType)
  textura.minFilter = textura.magFilter = THREE.NearestFilter
  textura.needsUpdate = true

  // do mundo para a textura: x e y de 0 a 1, z a profundidade de 0 a 1 (o que o gl_FragCoord.z gravou)
  const m = new THREE.Matrix4().makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5))
    .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
  ar.u.tSombra.value = textura
  ;(ar.u.uSombraM.value as THREE.Matrix4).copy(m)
  ar.u.uSombraProf.value = cam.far - cam.near
  return { textura, descartar: () => textura.dispose() }
}

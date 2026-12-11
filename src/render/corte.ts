// O corte das paredes do editor, como no The Sims: paredes altas, recortadas (as que ficam entre a câmera e o ponto
// que ela olha abaixam) ou baixas (todas as do andar escolhido abaixam). É feito no desenho (o pedaço de cima da
// parede não é pintado), então a malha não precisa ser refeita quando a câmera gira.
// A câmera do editor atualiza o alvo e a direção a cada quadro; as ferramentas usam pontoCortado() para o mouse
// atravessar o que não aparece.
import * as THREE from 'three'
import type { Material } from 'three'
import { LEVEL_H } from '../maps/types'
import { anotar } from './remendos'

export type ModoParedes = 'altas' | 'recortadas' | 'baixas'
const MODOS: Record<ModoParedes, number> = { altas: 0, recortadas: 1, baixas: 2 }

export const ALTURA_CORTE = 0.45 // a altura (m) que sobra da parede cortada

export const CORTE = {
  modo: { value: 0 },
  alvo: { value: new THREE.Vector2() }, // o ponto que a câmera olha (x, z)
  dir: { value: new THREE.Vector2(0, 1) }, // do alvo para a câmera, no chão (normalizado)
  base: { value: 0 }, // o chão do andar escolhido
  altura: { value: ALTURA_CORTE },
}

// O corte só entra no desenho quando está ligado (o define CORTE nos materiais de parede): o discard, mesmo sem nunca
// rodar, faz a placa de vídeo pintar as paredes escondidas atrás das outras (ela não pode descartar o pixel antes de
// pintar). No jogo e no Testar as paredes ficam altas e o desenho sai sem ele (11/dez). Ligar e desligar troca o
// programa das paredes (o three guarda os dois: só a primeira troca compila).
const paredes = new Set<Material>()
export function setModoParedes(m: ModoParedes) {
  const antes = CORTE.modo.value > 0
  CORTE.modo.value = MODOS[m]
  if (antes !== CORTE.modo.value > 0) for (const p of paredes) ligarDefine(p)
}
function ligarDefine(p: Material) {
  const d = { ...p.defines }
  if (CORTE.modo.value > 0) d.CORTE = ''; else delete d.CORTE
  p.defines = d; p.needsUpdate = true
}

/** O mesmo teste do desenho, em JavaScript: este ponto da parede está cortado (não aparece)? */
export function pontoCortado(x: number, y: number, z: number): boolean {
  const modo = CORTE.modo.value
  if (modo === 0) return false
  const h = y - CORTE.base.value
  if (h <= CORTE.altura.value || h >= LEVEL_H + 0.05) return false
  if (modo === 2) return true
  return (x - CORTE.alvo.value.x) * CORTE.dir.value.x + (z - CORTE.alvo.value.y) * CORTE.dir.value.y > 0
}

/** Liga o corte num material de parede. */
export function aplicarCorte<M extends Material>(mat: M): M {
  const prev = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r)
    s.uniforms.uCorteModo = CORTE.modo
    s.uniforms.uCorteAlvo = CORTE.alvo
    s.uniforms.uCorteDir = CORTE.dir
    s.uniforms.uCorteBase = CORTE.base
    s.uniforms.uCorteAltura = CORTE.altura
    s.vertexShader = 'varying vec3 vMundoCorte;\n' + s.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvMundoCorte = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = 'uniform float uCorteModo; uniform vec2 uCorteAlvo; uniform vec2 uCorteDir; uniform float uCorteBase; uniform float uCorteAltura;\nvarying vec3 vMundoCorte;\n' +
      s.fragmentShader.replace('void main() {', `void main() {
  #ifdef CORTE
  if (uCorteModo > 0.5) {
    float hc = vMundoCorte.y - uCorteBase;
    if (hc > uCorteAltura && hc < ${LEVEL_H.toFixed(2)} + 0.05 && (uCorteModo > 1.5 || dot(vMundoCorte.xz - uCorteAlvo, uCorteDir) > 0.0)) discard;
  }
  #endif`)
  }
  mat.customProgramCacheKey = () => 'corte'
  paredes.add(mat); mat.addEventListener('dispose', () => paredes.delete(mat))
  if (CORTE.modo.value > 0) ligarDefine(mat)
  return anotar(mat, aplicarCorte as (m: Material) => unknown)
}

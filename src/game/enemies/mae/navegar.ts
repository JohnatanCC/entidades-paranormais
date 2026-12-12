// A Mãe andando pela casa (docs/mae-perseguidora.md): vai até um ponto pela grade de passos (world/grade.ts), e não em
// linha reta. Refaz o caminho quando o destino muda de lugar (e de tempos em tempos: uma porta fechou no meio); mira no
// ponto mais adiante que dá para ir reto (corta caminho sem raspar nas quinas); numa porta fechada, para, vira para ela
// e abre devagar (portas.ts: a colisão só libera com a folha na metade); no vão, abaixa para passar (ela é maior que a
// porta: animarMae, `porta`). Não fecha as portas atrás de si.
import * as THREE from 'three'
import { empurrar, type Mundo } from '../../world/colisao'
import { caminho, celulaPerto, type Grade } from '../../world/grade'
import { abrirPorta, maisPerto, type PortasVivas } from '../../world/portas'
import type { Opening } from '../../../maps/types'
import { andarNoMundo, girarPara } from '../luta'
import { NAVEGA } from './numeros'

/** Para onde ela vai e como está indo: o destino, o caminho (os pontos da grade), o ponto da vez, quando refaz e se
 *  está andando sem sair do lugar. */
export interface Rota { destino: THREE.Vector3; fim: number; nos: number[]; i: number; refaz: number; preso: number; antes: THREE.Vector3; vel: number }
export const novaRota = (): Rota => ({ destino: new THREE.Vector3(), fim: -1, nos: [], i: 0, refaz: 0, preso: 0, antes: new THREE.Vector3(), vel: 0 })

/** Anda para a frente sem trancos (o que deixava o andar travado: parar, girar no lugar e arrancar de uma vez): a
 *  velocidade acelera e freia aos poucos, e numa curva ela não para, só anda mais devagar enquanto vira (parada só
 *  quando o alvo está quase atrás). Quem chama já girou a raiz; `resto` é o quanto ainda falta virar (rad). */
export function andarSuave(r: THREE.Object3D, rota: Rota, m: Mundo, J: Jeito, resto: number, dt: number, ate = Infinity) {
  const curva = Math.max(0, 1 - Math.abs(resto) / (J.freia * NAVEGA.curva))
  rota.vel += (J.vel * curva - rota.vel) * (1 - Math.exp(-(J.vel * curva > rota.vel ? NAVEGA.acelera : NAVEGA.freia) * dt))
  andarNoMundo(r, Math.min(rota.vel * dt, Math.max(0, ate)), m, J.raio, J.y)
}

/** O que muda de uma para outra: a velocidade (m/s), o giro (rad/s), de lado mais que `freia` (rad) vira antes de andar,
 *  o raio contra as paredes, a altura dos pés, quanto tempo a porta leva para abrir e quem avisar quando ela abre uma
 *  (a dois: o outro vê). */
export interface Jeito { vel: number; vira: number; freia: number; raio: number; y: number; portaAbre: number; abriu?: (o: Opening) => void }

export type ComoAnda = 'andando' | 'porta' | 'chegou' | 'sem-caminho'

const _p = { x: 0, z: 0 }
/** O trecho reto de onde ela está até (x, z) está livre (paredes, móveis, portas fechadas)? */
function retoLivre(m: Mundo, de: THREE.Vector3, x: number, z: number, y: number, r: number) {
  const d = Math.hypot(x - de.x, z - de.z), passos = Math.max(1, Math.ceil(d / 0.35))
  for (let k = 1; k <= passos; k++) {
    const px = de.x + ((x - de.x) * k) / passos, pz = de.z + ((z - de.z) * k) / passos
    _p.x = px; _p.z = pz
    empurrar(m, _p, y, r)
    if (Math.abs(_p.x - px) + Math.abs(_p.z - pz) > 0.03) return false
  }
  return true
}

/** Anda um quadro até `rota.destino` pela grade. Devolve como está indo e o quanto está passando pela porta (0..1). */
export function navegar(r: THREE.Object3D, rota: Rota, g: Grade, m: Mundo, portas: PortasVivas, J: Jeito, dt: number): { como: ComoAnda; porta: number } {
  const P = r.position, N = g.nos, D = rota.destino
  // chegou: perto do ponto da grade do destino, na altura dele (o destino fora da grade vale o ponto mais perto)
  const fim = celulaPerto(g, D.x, D.y, D.z)
  if (fim < 0) return { como: 'sem-caminho', porta: 0 }
  if (Math.hypot(N[fim].x - P.x, N[fim].z - P.z) < NAVEGA.chegou && Math.abs(N[fim].h - J.y) < 0.6) { rota.vel = 0; return { como: 'chegou', porta: 0 } }
  // o caminho: de novo quando o destino mudou de ponto, quando o tempo acabou ou quando ela ficou presa
  rota.refaz -= dt
  if (fim !== rota.fim || rota.refaz <= 0 || !rota.nos.length) {
    rota.fim = fim; rota.refaz = NAVEGA.refaz
    rota.nos = caminho(g, m, celulaPerto(g, P.x, J.y, P.z), fim) ?? []
    rota.i = Math.min(1, rota.nos.length - 1)
    // o ponto em que ela está pode ter ficado para trás: se ela já está mais perto do seguinte, começa nele (não volta)
    const n1 = N[rota.nos[1]], n2 = N[rota.nos[2]]
    if (n1 && n2 && Math.hypot(n2.x - P.x, n2.z - P.z) < Math.hypot(n2.x - n1.x, n2.z - n1.z)) rota.i = 2
  }
  if (!rota.nos.length) return { como: 'sem-caminho', porta: 0 }
  const nos = rota.nos
  while (rota.i < nos.length - 1 && Math.hypot(N[nos[rota.i]].x - P.x, N[nos[rota.i]].z - P.z) < NAVEGA.passou) rota.i++

  // a porta do caminho, logo à frente (ou a que ela está atravessando): perto dela, abaixa; fechada, para e abre
  let porta = 0
  for (let k = Math.max(0, rota.i - 2); k < Math.min(nos.length, rota.i + 4); k++) {
    const id = N[nos[k]].porta, o = id ? g.portas.get(id) : undefined
    if (!o) continue
    const d = maisPerto(o, P.x, P.z).d
    porta = Math.max(porta, 1 - d / NAVEGA.abaixa)
    if (k >= rota.i && !m.abertas.has(o.id) && d < NAVEGA.porta) {
      const resto = girarPara(r, N[nos[k]].x, N[nos[k]].z, J.vira, dt)
      if (Math.abs(resto) < J.freia && !portas.get(o.id)?.aberta && abrirPorta(portas, o, P.x, P.z, J.portaAbre)) J.abriu?.(o)
      rota.preso = 0; rota.antes.copy(P); rota.vel = 0
      return { como: 'porta', porta: Math.max(0, porta) }
    }
  }

  // mira no ponto mais adiante que dá para ir reto (sem pular a porta fechada: o trecho reto bate nela)
  let alvo = nos[rota.i]
  for (let k = Math.min(nos.length - 1, rota.i + NAVEGA.adiante); k > rota.i; k--) {
    const n = N[nos[k]]
    if (Math.abs(n.h - J.y) < 0.8 && retoLivre(m, P, n.x, n.z, J.y, J.raio)) { alvo = nos[k]; break }
  }
  andarSuave(r, rota, m, J, girarPara(r, N[alvo].x, N[alvo].z, J.vira, dt), dt)

  // andando sem sair do lugar (um vaso grande no meio, outro fantasma): refaz o caminho
  if (Math.hypot(P.x - rota.antes.x, P.z - rota.antes.z) > 0.25) { rota.antes.copy(P); rota.preso = 0 }
  else if ((rota.preso += dt) > NAVEGA.preso) { rota.preso = 0; rota.refaz = 0 }
  return { como: 'andando', porta: Math.max(0, porta) }
}

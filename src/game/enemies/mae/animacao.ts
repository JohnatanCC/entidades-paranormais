// Os movimentos da Mãe (do laboratório v130), por cima das molas da pose (pose.ts):
//   parada: curvada, balançando de um lado para o outro, a cabeça tombada procurando, a boca entreaberta tremendo e as
//     garras abertas meio caídas; de vez em quando a cabeça ESTALA de lado, de repente (sem suavizar), e volta;
//   andando: os braços descem e balançam soltos (o cotovelo e a mão atrasados), os ombros giram contra o quadril, a
//     cabeça balança; arrancando ela inclina para trás, freando para a frente, virando o peito e a cabeça vão na frente;
//     as pernas dão passos curtos por baixo da saia e empurram o pano na frente e atrás delas (e a saia arrasta: as molas);
//   passando pela porta (porta: 0..1): ela é maior que a porta (2,26 m contra 2,1): o quadril desce, o tronco curva para
//     a frente, a cabeça levanta para continuar olhando e a mão direita sobe e segura o batente.
//   os ataques (golpes.ts): golpear(m, nome) começa um; enquanto dura, ele manda na pose e diz quanto ela avança.
// Quem move e gira o root é quem a controla (a inteligência, depois; o Ver modelos agora): aqui o andar é medido pelo
// deslocamento do root, e animarMae devolve o quanto o golpe quer que ela avance e a altura do corpo (a investida sai de
// baixo do chão). O rosto em rosto.ts; as ondas do grito e a fase 4 (preta, soltando partículas) em efeitos.ts; a voz
// em sons.ts. Os números em numeros.ts (MOV, GOLPE, ESTADO, EFEITOS, SOM).
import * as THREE from 'three'
import { animarMolas } from '../../corpo/molas'
import type { Mae } from './modelo'
import { EFEITOS, ESTADO, GOLPE, LUTO, MOV } from './numeros'
import { animarRostoMae, type ExpressaoMae } from './rosto'
import { ondaDoGrito, passoEfeitos } from './efeitos'
import { passoSonsMae } from './sons'
import { doFilho, esticado, novoGolpe, quadroDoGolpe, type NomeGolpe, type SaidaGolpe } from './golpes'
import { estufar, type Luto } from './luto'
import { aplicarPose, misturar, pose0, seguirPose, type Pose } from './pose'

/** porta: quanto ela está passando pela porta (0..1); perto: a distância até o alvo à frente dela (os golpes param ao
 *  chegar); luto: onde saem os efeitos do Luto (as ondas, os respingos, o chão estufando); fase4: a última barra (ela
 *  fica preta, soltando partículas brancas, os olhos maiores); caca: ela está caçando (o rosto da caça; respira
 *  rasgado e guincha em vez de chorar baixo); expressao: força uma (o Ver modelos); alvo = onde as mãos do filho vão no
 *  engolir (o peito do agente, no mundo) */
const _alvo = new THREE.Vector3(), _ombro = new THREE.Vector3(), BAIXO = new THREE.Vector3(0, -1, 0), FRENTE = new THREE.Vector3(0, 0, 1), _q2 = new THREE.Quaternion()
export interface EstadoMae { alvo?: THREE.Vector3; porta?: number; perto?: number; luto?: Luto; fase4?: boolean; caca?: boolean; expressao?: ExpressaoMae }

const EXPRESSAO_DO_ESTADO: Partial<Record<string, ExpressaoMae>> = { exausta: 'exausta', cambaleio: 'dor', enfraquecida: 'choro', capturada: 'terror' }
/** A expressão de cada movimento: vazia procurando; caça quando viu você; fúria no ataque; e a de cada estado. */
function expressaoDe(m: Mae, caca: boolean): ExpressaoMae {
  const g = m.anim.golpe
  if (!g) return caca ? 'caca' : 'vazia'
  const n = g.nome
  if (n.startsWith('garra') || n === 'investida' || n === 'carga' || n === 'finta') return 'furia'
  if (n === 'agarrar' || n === 'puxar' || n === 'engolir') return 'grito' // a boca rasgada de orelha a orelha o golpe inteiro
  if (n === 'aproximar' || n === 'mergulhar' || n === 'aviso' || n === 'levanta') return 'caca'
  // surgir: vazia enquanto sobe de cabeça baixa; o guincho arregalado; depois, a caça
  if (n === 'surgir') { const u = g.t - LUTO.surgir.espera; return u < 2.95 ? 'vazia' : u < 3.8 ? 'grito' : 'caca' }
  // atordoada: o grito do golpe, a dor de joelhos e, quando a cabeça estala de volta, a caça de novo
  if (n === 'atordoada') return g.t < 0.35 ? 'grito' : g.t > g.dur - ESTADO.atordoada.estala ? 'caca' : 'dor'
  // grito: a caça enquanto puxa o ar; o rosto escurece no grito
  if (n === 'grito') return g.t < ESTADO.grito.puxa ? 'caca' : 'grito'
  return EXPRESSAO_DO_ESTADO[n] ?? 'vazia'
}

const _onde = new THREE.Vector3(), _maos = [new THREE.Vector3(), new THREE.Vector3()], _olhos = [new THREE.Vector3(), new THREE.Vector3()]

/** Começa um ataque (o que estava acontecendo acaba). */
export function golpear(m: Mae, nome: NomeGolpe) { return (m.anim.golpe = novoGolpe(nome)) }

const cl = (x: number, m: number) => Math.max(-m, Math.min(m, x))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const damp = (cur: number, alvo: number, k: number, dt: number) => cur + (alvo - cur) * (1 - Math.exp(-k * dt))
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _f = new THREE.Vector3()

/** A parada (a guarda do laboratório): curvada, balança, procura com a cabeça tombada. */
function parada(t: number, P: Pose) {
  const br = Math.sin(t * 2.2), sw = Math.sin(t * 0.9)
  P.hy = -0.05 + br * 0.008; P.lean = 0.5 + br * 0.025; P.lz = sw * 0.06; P.hz = -sw * 0.03
  P.nx = 0.06; P.nz = 0.3 + Math.sin(t * 0.6) * 0.12; P.jaw = 0.1 + Math.max(0, Math.sin(t * 3.1)) * 0.06
  P.a.forEach((A, k) => Object.assign(A, {
    x: -P.lean - 0.32 + Math.sin(t * 1.7 + k) * 0.05, z: 0.36, tw: 0.35, el: -0.55, wr: 0.45,
    curl: 0.4 + Math.max(0, Math.sin(t * 7 + k * 2)) * 0.25, sp: 0.85,
  }))
}

/** Um quadro da Mãe. Devolve o que o golpe pede: avanca (m/s para a frente dela) e y (a altura do corpo). */
export function animarMae(m: Mae, e: EstadoMae, dt: number): { avanca: number; y: number } {
  dt = Math.min(dt, 0.05)
  const A = m.anim, porta = e.porta ?? 0
  A.t += dt
  // ---------- o movimento do root (para a frente, de lado, girando), medido no mundo ----------
  m.root.updateWorldMatrix(true, false)
  m.root.getWorldPosition(_p); m.root.getWorldQuaternion(_q)
  const yaw = Math.atan2(_f.set(0, 0, 1).applyQuaternion(_q).x, _f.z)
  let vf = 0, vs = 0, giro = 0
  if (A.ultimo && dt > 0) {
    const vx = (_p.x - A.ultimo.x) / dt, vz = (_p.z - A.ultimo.z) / dt
    let dy = yaw - A.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI
    if (Math.hypot(vx, vz) < 16) { vf = vx * Math.sin(yaw) + vz * Math.cos(yaw); vs = vx * Math.cos(yaw) - vz * Math.sin(yaw); giro = dy / dt }
  }
  ;(A.ultimo ??= new THREE.Vector3()).copy(_p); A.yaw = yaw
  const af = dt > 0 ? (vf - A.vel.x) / dt : 0, as = dt > 0 ? (vs - A.vel.z) / dt : 0
  A.vel.set(damp(A.vel.x, vf, 10, dt), 0, damp(A.vel.z, vs, 10, dt))
  A.giro = damp(A.giro, giro, 8, dt)
  const spd = Math.hypot(vf, vs)
  A.andar = damp(A.andar, Math.min(1, spd / 0.8), 6, dt)
  // a passada alonga com a velocidade (a caça): menos passos por metro, cada um maior (o tamanho, lg, vai na raiz: dobrar
  // a velocidade não dobra o passo)
  A.passada = damp(A.passada, Math.max(1, Math.min(MOV.andar.longa, spd / MOV.andar.base)), 4, dt)
  const lg = Math.sqrt(A.passada), corre = (A.passada - 1) / (MOV.andar.longa - 1)
  A.passo += Math.min(spd, 5) * dt * MOV.andar.passo / lg

  // ---------- a pose-alvo: a parada, o andar por cima, a porta por cima ----------
  const T = pose0()
  parada(A.t, T)
  const base = misturar(T, T, 0), golpe = A.golpe // a parada (a investida volta para ela no fim)
  // a inércia: arrancando ela inclina para trás, freando para a frente; virando, o peito e a cabeça vão na frente
  T.lean += cl(-af * 0.011, 0.22); T.lz += cl(as * 0.009 - A.giro * vf * 0.012, 0.18)
  T.ly += cl(A.giro * 0.07, 0.35); T.ny += cl(A.giro * 0.05, 0.3); T.hry += cl(-A.giro * 0.025, 0.12)
  const wk = A.andar, g = A.passo
  if (wk > 0.01 && !golpe) { // (num golpe, quem manda nos braços é ele)
    T.a.forEach((B, k) => {
      const sw = Math.sin(g + k * Math.PI), lag = Math.sin(g + k * Math.PI - 0.9)
      // os braços descem e ficam pendurados (compensando a inclinação), balançando baixo, o cotovelo e a mão atrasados
      B.x = lerp(B.x, -T.lean + 0.06, 0.88 * wk) + sw * 0.2 * wk * lg; B.z = lerp(B.z, 0.15, 0.8 * wk) + 0.04 * wk * (0.5 + 0.5 * sw)
      B.el = lerp(B.el, -0.22, 0.6 * wk) - 0.3 * wk * Math.max(0, lag); B.wr = lerp(B.wr, 0.15, 0.5 * wk) + 0.28 * wk * lag
      B.curl = lerp(B.curl, 0.4, 0.5 * wk) + 0.1 * wk * (0.5 + 0.5 * lag); B.tw = lerp(B.tw, 0, 0.8 * wk)
    })
    T.ly += Math.sin(g) * 0.13 * wk * lg; T.hry -= Math.sin(g) * 0.09 * wk * lg; T.hy -= 0.035 * wk * lg * Math.abs(Math.cos(g))
    T.lean += MOV.andar.curva * corre * wk; T.nx -= MOV.andar.curva * 0.7 * corre * wk // caçando, curva para a frente e a cabeça levanta para olhar
    T.nz += Math.sin(g) * 0.07 * wk; T.lz += Math.sin(g) * 0.04 * wk
    // a corrida frenética (10/dez, a pedido: caçando ela não anda): acima do andar, o corpo se joga para a frente, os
    // braços vão esticados para o agente e unham o ar um de cada vez, o tronco torce a cada passada, a cabeça treme
    // esticada para a frente com a boca aberta
    const C = MOV.corrida, fr = wk * Math.max(0, Math.min(1, (corre - C.de) / (1 - C.de))), f2 = fr * fr * (3 - 2 * fr)
    if (f2 > 0.001) {
      T.a.forEach((B, k) => {
        const sw = Math.sin(g + k * Math.PI), unha = Math.max(0, Math.sin(g * 2 + k * 2.1))
        B.x = lerp(B.x, -T.lean - C.braco + sw * C.bate, f2); B.z = lerp(B.z, 0.3 + 0.12 * sw, f2)
        B.el = lerp(B.el, -0.75 + 0.5 * unha, f2); B.wr = lerp(B.wr, 0.55 - 0.7 * unha, f2); B.curl = lerp(B.curl, 0.08 + 0.5 * unha, f2); B.sp = lerp(B.sp, 1, f2)
      })
      T.lean += C.curva * f2; T.nx -= C.cabeca * f2; T.ly += Math.sin(g) * C.torce * f2; T.hy -= C.quica * f2 * Math.abs(Math.cos(g))
      T.nz += (Math.sin(A.t * 31) * 0.6 + Math.sin(A.t * 19.3)) * C.treme * f2; T.ny += Math.sin(A.t * 23.7) * C.treme * f2
      T.jaw = Math.max(T.jaw, (0.5 + 0.12 * Math.sin(A.t * 27)) * f2)
    }
  }
  // caçando, os braços ficam sempre para a frente, para agarrar (10/dez, a pedido): parada, virando ou chegando
  // (correndo, quem manda é a corrida, que já os estica)
  if (e.caca && !golpe) {
    const G = MOV.agarra, c0 = MOV.corrida, f = G.forca * (1 - wk * Math.max(0, Math.min(1, (corre - c0.de) / (1 - c0.de))))
    T.a.forEach((B, k) => {
      const tr = Math.sin(A.t * 2.3 + k * 1.9), unha = Math.max(0, Math.sin(A.t * 3.1 + k * 2.4))
      B.x = lerp(B.x, -T.lean - G.braco + tr * 0.07, f); B.z = lerp(B.z, 0.22, f); B.el = lerp(B.el, -0.4 + tr * 0.12, f)
      B.wr = lerp(B.wr, 0.35 - 0.4 * unha, f); B.curl = lerp(B.curl, 0.1 + 0.4 * unha, f); B.sp = lerp(B.sp, 1, f)
    })
  }
  // passando pela porta: abaixa, curva, a cabeça levanta para olhar e a mão direita segura o batente
  // o golpe: a pose dele por cima e o quanto ela avança
  let saida: SaidaGolpe = { avanca: 0, y: 0 }
  if (golpe) {
    golpe.t += dt
    const maos = () => m.bracos.map((b, i) => b.hd.getWorldPosition(_maos[i]))
    const olhos = () => [-1, 1].map((s, i) => m.cabeca.localToWorld(_olhos[i].set(s * 0.045, 0.15, 0.12)))
    saida = quadroDoGolpe(golpe, T, base, e.perto ?? 9, dt, { luto: e.luto, onde: _onde.copy(_p).setY(0), maos, olhos, onda: () => ondaDoGrito(m) })
    if (golpe.t >= golpe.dur) A.golpe = null
  }
  if (porta > 0.001 && !golpe) {
    const P = MOV.porta, k = porta
    T.hy -= P.abaixa * k; T.lean += P.curva * k; T.nx -= P.olha * k; T.nz *= 1 - k; T.jaw *= 1 - 0.5 * k
    const D = T.a[0]
    D.x = lerp(D.x, -2.5, k); D.z = lerp(D.z, 0.2, k); D.el = lerp(D.el, -0.35, k); D.wr = lerp(D.wr, 0.3, k); D.curl = lerp(D.curl, 0.7, k); D.tw = lerp(D.tw, 0, k)
  }
  const ajoelha = saida.ajoelha ?? 0 // de joelhos: o quadril desce até as canelas deitarem no chão
  if (ajoelha > 0) T.hy = T.hy + (ESTADO.joelhos.quadril - T.hy) * ajoelha
  const rate = golpe ? golpe.rate : porta > 0.3 ? MOV.porta.rate : wk > 0.3 ? MOV.andar.rate : MOV.parada.rate
  seguirPose(m.pose, T, rate, dt)

  // ---------- o estalo da cabeça (parada): vira de lado de repente e volta ----------
  const E = MOV.estalo
  if (A.estaloT > 0) A.estaloT -= dt
  else if (wk < 0.3 && porta < 0.3 && !golpe && Math.random() < dt * E.chance) A.estaloT = E.dura
  A.estalo = A.estaloT > 0 ? E.giro : damp(A.estalo, 0, E.volta, dt)
  aplicarPose(m, m.pose, A.estalo)
  // o agarrão: os braços miram um ponto à frente dela, na altura das pernas de quem está lá, e o antebraço estica até
  // ele (a mão desfaz a escala para não esticar junto). A pose só chega perto: em 15 m, um grau de erro vira metros
  const est = golpe ? esticado(golpe) : 0
  if (est > 0.02) {
    const G = GOLPE.agarrar, yaw = m.root.rotation.y, longe = G.ombro + est
    m.root.updateMatrixWorld(true)
    for (const b of m.bracos) {
      _alvo.set(m.root.position.x + Math.sin(yaw) * longe + Math.cos(yaw) * b.s * G.abre, m.root.position.y + G.altura, m.root.position.z + Math.cos(yaw) * longe - Math.sin(yaw) * b.s * G.abre)
      const d = _alvo.sub(b.up.getWorldPosition(_ombro)), dist = d.length()
      b.up.quaternion.setFromUnitVectors(BAIXO, d.normalize().applyQuaternion(b.up.parent!.getWorldQuaternion(_q).invert()))
      b.fo.rotation.set(0, 0, 0); b.hd.rotation.set(0, 0, 0)
      const k = Math.max(1, (dist - b.fo.position.length() - G.mao) / m.base.antebraco)
      b.fo.scale.y = k; b.hd.scale.y = 1 / k
    }
  } else for (const b of m.bracos) { b.fo.scale.y = 1; b.hd.scale.y = 1 }
  A.preta = damp(A.preta, e.fase4 ? 1 : 0, 3 / EFEITOS.fase4.escurece, dt)
  animarRostoMae(m, e.expressao ?? expressaoDe(m, !!e.caca), A.estaloT > 0, dt, A.preta)

  // as mãos do filho (o engolir): saem da boca, miram o agente e esticam até ele; fora disso, escondidas lá dentro
  const F = doFilho(golpe), f = m.rosto.filho
  if (F.sai > 0.001 && e.alvo) {
    m.mandibula.rotation.x = Math.max(m.mandibula.rotation.x, 0.85) // a boca escancarada
    m.root.updateMatrixWorld(true)
    const E = GOLPE.engolir
    f.forEach((b, i) => {
      // cada mão num ombro dele (um pouco para o lado dela)
      const yaw = m.root.rotation.y, lado = (i === 0 ? -1 : 1) * E.ombros
      const d = _alvo.copy(e.alvo!).add(_ombro.set(Math.cos(yaw) * lado, 0, -Math.sin(yaw) * lado)).sub(b.getWorldPosition(_ombro)), dist = d.length()
      b.quaternion.setFromUnitVectors(FRENTE, d.normalize().applyQuaternion(b.parent!.getWorldQuaternion(_q2).invert()))
      const k = Math.max(0.05, (dist * F.sai - E.mao) / E.braco), s = Math.min(1, F.sai * 3) // saindo, ainda pequenas
      b.scale.set(s, s, k); m.rosto.filhoMao[i].scale.set(1, 1, 1 / k)
    })
  } else for (const b of f) b.scale.setScalar(0.001)

  // ---------- as pernas: dobram para os pés ficarem no chão quando o quadril desce; andando, passos curtos ----------
  const L1 = m.base.coxa, L2 = m.base.canela, h = Math.max(0.3, Math.min(L1 + L2 - 1e-4, L1 + L2 + m.pose.cur.hy))
  const a1 = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + h * h - L2 * L2) / (2 * L1 * h))))
  const dobra = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - h * h) / (2 * L1 * L2))))
  // passo: só o passo do andar (< 0 = a perna à frente); é ele que empurra a saia, não a dobra de abaixar nem a de ajoelhar
  const passo = [0, 0]
  m.pernas.forEach((P, i) => {
    const ph = g + (P.s > 0 ? Math.PI : 0), anda = -MOV.andar.pernas * wk * lg * Math.sin(ph)
    const th = -a1 + anda, kn = dobra + MOV.andar.joelho * wk * lg * Math.max(0, Math.cos(ph))
    // de joelhos: a coxa quase em pé, a canela deitada para trás, o pé esticado (em vez de agachar com os pés no chão)
    const j = ajoelha, thJ = th + (-0.12 - th) * j, knJ = kn + (1.62 - kn) * j
    P.coxa.rotation.set(thJ, 0, 0); P.canela.rotation.set(knJ, 0, 0); P.pe.rotation.set(-(thJ + knJ) * (1 - j) + 1.3 * j, 0, 0)
    passo[i] = anda * (1 - j)
  })
  // ---------- a saia e o cabelo, com o que o corpo fez ----------
  // abaixando, a saia encolhe a partir da cintura (a barra amontoa no chão em vez de afundar) e abre um pouco
  const sk = Math.max(0.3, Math.min(1, (m.base.cintura + m.pose.cur.hy) / m.base.cintura)), abre = 1 + (1 - sk) * 0.55
  for (const g of m.saiaRaiz) g.scale.set(abre, sk, abre)
  animarMolas(m.saia, m.root, dt)
  // as pernas empurram o pano para onde vão, do lado de cada uma: o painel da frente vai para a frente com a coxa que
  // avança (e a parte de baixo, com o joelho e o pé, mais um pouco); o de trás vai para trás com a perna que fica atrás
  for (const s of m.saia.molas) {
    const ponta = s.g.name.endsWith('_ponta'), painel = ponta ? s.g.parent! : s.g
    const ax = painel.position.x, az = painel.position.z, r = Math.hypot(ax, az) || 1
    let empurra = 0
    m.pernas.forEach((P, i) => {
      const doLado = 0.5 + 0.5 * Math.max(-1, Math.min(1, (ax / r) * P.s * 3))
      empurra += (az > 0 ? Math.min(0, passo[i]) : Math.max(0, passo[i])) * Math.abs(az / r) * doLado
    })
    s.g.rotation.x += empurra * (ponta ? MOV.andar.saiaPonta : MOV.andar.saia)
  }
  animarMolas(m.cabelo, m.root, dt)
  passoEfeitos(m, A.preta, dt) // as ondas do grito, a fase 4
  passoSonsMae(m, !!e.caca, dt) // a voz dela
  // o aviso acabou (ou foi cortado): o chão volta; embaixo do Luto, ela não desenha
  if (e.luto?.domo.visible && A.golpe?.nome !== 'aviso') estufar(e.luto, 0, 0, 0, 0)
  m.root.visible = saida.y > -2.35
  return saida
}

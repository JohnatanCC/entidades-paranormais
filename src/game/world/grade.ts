// A grade de passos (10/dez, docs/mae-perseguidora.md): o mapa dividido em pontos a cada 0,5 m, montada uma vez a partir
// da colisão do jogo, para quem anda pela casa (a Mãe, primeiro). Responde a duas perguntas:
//   - o caminho de um ponto a outro (A*), pelas portas e pelas escadas, desviando das paredes e dos móveis;
//   - até onde um som chega andando pela casa (não em linha reta): cada porta fechada no caminho corta pela metade, e a
//     vibração (o agente correndo) para na porta fechada.
// Os pontos ficam nas coordenadas múltiplas de 0,5 (o meio de cada vão de porta de 1 m é um ponto: com a grade deslocada,
// a porta estreita não teria ponto livre). Cada andar tem os pontos de chão (o térreo inteiro; em cima, onde há piso) e
// os de escada (a altura da rampa): dois vizinhos se ligam se a altura cabe num passo, então a escada liga os andares
// sozinha. O ponto no vão de uma porta guarda o id dela: conta como livre mesmo fechada (quem anda abre), a não ser a
// trancada e a parede rachada, que só valem abertas. As regiões são os cômodos: os pedaços que as portas separam.
import { LEVEL_H, type Chunk, type Opening } from '../../maps/types'
import { alturaNaEscada, andarDe, empurrar, temChao, type Caixa, type Mundo } from './colisao'
import { noVao } from './portas'

export const GRADE = {
  celula: 0.5, // m entre um ponto e outro
  folga: 0.05, // a grade testa com o raio menos isso (o andar de verdade escorrega pelo resto)
  liga: 0.6, // a maior diferença de altura entre dois vizinhos (m): a escada liga, o andar de cima não
  custoPorta: 1.5, // m a mais no caminho por uma porta fechada (abrir leva tempo)
  ladrilho: 4, // m do ladrilho onde as caixas ficam guardadas (o teste de cada ponto só olha as de perto)
}

export interface No { x: number; z: number; h: number; level: number; porta: string | null; regiao: number }
export interface Grade {
  nos: No[]
  viz: number[][] // os vizinhos ligados de cada ponto
  regioes: number[][] // os pontos de cada cômodo (sem os de porta)
  indice: Map<string, number[]> // "andar|ix|iz" -> os pontos daquela célula (o de chão e o de escada)
  portas: Map<string, Opening>
}

const chave = (L: number, ix: number, iz: number) => `${L}|${ix}|${iz}`

/** A porta que só vale aberta (trancada ou a parede rachada): fechada, ninguém passa. */
const soAberta = (o: Opening) => o.estado === 'trancada' || o.door === 'rachada'

/** Dá para passar pelo ponto agora (a trancada e a rachada, só abertas)? */
export function passa(g: Grade, m: Mundo, i: number) {
  const p = g.nos[i].porta
  if (!p) return true
  const o = g.portas.get(p)
  return !o || !soAberta(o) || m.abertas.has(p)
}

export function montarGrade(m: Mundo, chunks: Chunk[], raio: number): Grade {
  const C = GRADE.celula, r = raio - GRADE.folga
  const nos: No[] = [], indice = new Map<string, number[]>(), portas = new Map(m.portas.map((o) => [o.id, o] as [string, Opening]))
  if (!chunks.length) return { nos, viz: [], regioes: [], indice, portas }
  const x0 = Math.min(...chunks.map((c) => c.cx)) * 16, x1 = (Math.max(...chunks.map((c) => c.cx)) + 1) * 16
  const z0 = Math.min(...chunks.map((c) => c.cz)) * 16, z1 = (Math.max(...chunks.map((c) => c.cz)) + 1) * 16

  // as caixas em ladrilhos (cada teste só olha as de perto); as portas contam abertas (quem anda abre)
  const T = GRADE.ladrilho, ladrilhos = new Map<string, Caixa[]>()
  for (const o of m.caixas) {
    const e = Math.hypot(o.hx, o.hz) + r
    for (let tx = Math.floor((o.x - e) / T); tx <= Math.floor((o.x + e) / T); tx++)
      for (let tz = Math.floor((o.z - e) / T); tz <= Math.floor((o.z + e) / T); tz++) {
        const k = `${tx}|${tz}`; let l = ladrilhos.get(k); if (!l) ladrilhos.set(k, (l = [])); l.push(o)
      }
  }
  const perto: Mundo = { ...m, caixas: [], abertas: new Set(m.portas.map((o) => o.id)), bloqueios: [] }
  const _p = { x: 0, z: 0 }
  const livre = (x: number, z: number, h: number) => {
    perto.caixas = ladrilhos.get(`${Math.floor(x / T)}|${Math.floor(z / T)}`) ?? []
    _p.x = x; _p.z = z
    empurrar(perto, _p, h, r)
    return Math.abs(_p.x - x) + Math.abs(_p.z - z) < 0.02 && temChao(m, x, z, h)
  }
  const portaEm = (L: number, x: number, z: number) => m.portas.find((o) => o.level === L && noVao(o, x, z))?.id ?? null
  const por = (L: number, ix: number, iz: number, no: No) => {
    const k = chave(L, ix, iz); let l = indice.get(k); if (!l) indice.set(k, (l = [])); l.push(nos.length); nos.push(no)
  }

  for (let L = 0; L < m.levels; L++) {
    const esc = m.escadas.filter((s) => s.level === L)
    for (let ix = Math.ceil(x0 / C); ix <= Math.floor(x1 / C); ix++) for (let iz = Math.ceil(z0 / C); iz <= Math.floor(z1 / C); iz++) {
      const x = ix * C, z = iz * C
      // a escada: o ponto na rampa (embaixo dela não há chão para quem anda)
      let naEscada = false
      for (const s of esc) {
        const h = alturaNaEscada(s, x, z)
        if (h === null) continue
        naEscada = true
        if (livre(x, z, h)) por(L, ix, iz, { x, z, h, level: L, porta: null, regiao: -1 })
      }
      if (naEscada) continue
      const h = L * LEVEL_H
      if (L > 0 && !m.pisos.has(`${L}_${Math.floor(x)}_${Math.floor(z)}`)) continue
      if (livre(x, z, h)) por(L, ix, iz, { x, z, h, level: L, porta: portaEm(L, x, z), regiao: -1 })
    }
  }

  // os vizinhos: 8 direções, no mesmo andar ou no de cima (a escada sobe), com a altura num passo; a diagonal só com os
  // dois lados livres (não corta quina)
  const viz: number[][] = nos.map(() => [])
  const achar = (L: number, ix: number, iz: number, h: number) => {
    for (const LL of [L, L + 1, L - 1]) for (const j of indice.get(chave(LL, ix, iz)) ?? []) if (Math.abs(nos[j].h - h) <= GRADE.liga) return j
    return -1
  }
  nos.forEach((n, i) => {
    const ix = Math.round(n.x / C), iz = Math.round(n.z / C)
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue
      const j = achar(n.level, ix + dx, iz + dz, n.h)
      if (j < 0) continue
      if (dx && dz && (achar(n.level, ix + dx, iz, n.h) < 0 || achar(n.level, ix, iz + dz, n.h) < 0)) continue
      viz[i].push(j)
    }
  })

  // as regiões (os cômodos): os pedaços ligados sem passar por porta
  const regioes: number[][] = []
  nos.forEach((n, i) => {
    if (n.regiao >= 0 || n.porta) return
    const R = regioes.length, lista = [i], fila = [i]
    n.regiao = R
    while (fila.length) for (const j of viz[fila.pop()!]) if (nos[j].regiao < 0 && !nos[j].porta) { nos[j].regiao = R; lista.push(j); fila.push(j) }
    regioes.push(lista)
  })
  return { nos, viz, regioes, indice, portas }
}

/** O ponto da grade mais perto de (x, y, z): o da célula, no andar dos pés; senão, em anéis até 3 m; senão, o mais
 *  perto de todos. −1 só com a grade vazia. */
export function celulaPerto(g: Grade, x: number, y: number, z: number): number {
  const C = GRADE.celula, L = andarDe(y), ix = Math.round(x / C), iz = Math.round(z / C)
  const d2 = (j: number) => { const n = g.nos[j]; return (n.x - x) ** 2 + (n.z - z) ** 2 + ((n.h - y) * 2) ** 2 }
  let melhor = -1, dm = Infinity
  for (let anel = 0; anel <= 3 / C; anel++) {
    for (let a = -anel; a <= anel; a++) for (let b = -anel; b <= anel; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== anel) continue
      for (const LL of [L, L - 1]) for (const j of g.indice.get(chave(LL, ix + a, iz + b)) ?? []) { const d = d2(j); if (d < dm) { dm = d; melhor = j } }
    }
    if (melhor >= 0) return melhor
  }
  g.nos.forEach((_, j) => { const d = d2(j); if (d < dm) { dm = d; melhor = j } })
  return melhor
}

// ---------- a fila de prioridade (um heap simples: o A* e o som) ----------
class Fila {
  private i: number[] = []; private p: number[] = []
  get vazia() { return this.i.length === 0 }
  por(i: number, p: number) {
    const I = this.i, P = this.p; let k = I.length; I.push(i); P.push(p)
    while (k > 0) { const pai = (k - 1) >> 1; if (P[pai] <= P[k]) break; [I[pai], I[k]] = [I[k], I[pai]]; [P[pai], P[k]] = [P[k], P[pai]]; k = pai }
  }
  tirar() {
    const I = this.i, P = this.p, topo = I[0], ui = I.pop()!, up = P.pop()!
    if (I.length) {
      I[0] = ui; P[0] = up; let k = 0
      for (;;) {
        const a = 2 * k + 1, b = a + 1; let m = k
        if (a < I.length && P[a] < P[m]) m = a
        if (b < I.length && P[b] < P[m]) m = b
        if (m === k) break
        [I[m], I[k]] = [I[k], I[m]]; [P[m], P[k]] = [P[k], P[m]]; k = m
      }
    }
    return topo
  }
}

const dist = (a: No, b: No) => Math.hypot(a.x - b.x, a.z - b.z, a.h - b.h)

/** O caminho (A*) de um ponto a outro: a lista dos pontos, do primeiro ao último; null = não há (porta trancada no
 *  meio, outro pedaço do mapa). A porta fechada custa um pouco mais (abrir leva tempo). */
export function caminho(g: Grade, m: Mundo, de: number, para: number): number[] | null {
  if (de < 0 || para < 0) return null
  if (de === para) return [de]
  const N = g.nos, custo = new Map<number, number>([[de, 0]]), veio = new Map<number, number>(), fila = new Fila()
  fila.por(de, dist(N[de], N[para]))
  while (!fila.vazia) {
    const i = fila.tirar()
    if (i === para) {
      const lista = [i]; let k = i
      while (veio.has(k)) { k = veio.get(k)!; lista.push(k) }
      return lista.reverse()
    }
    const ci = custo.get(i)!
    for (const j of g.viz[i]) {
      if (!passa(g, m, j)) continue
      const p = N[j].porta, c = ci + dist(N[i], N[j]) + (p && !m.abertas.has(p) && N[i].porta !== p ? GRADE.custoPorta : 0)
      if (c < (custo.get(j) ?? Infinity)) { custo.set(j, c); veio.set(j, i); fila.por(j, c + dist(N[j], N[para])) }
    }
  }
  return null
}

/** Até onde um som que nasce no ponto `de` chega andando pela casa: cada ponto alcançado e o alcance que sobrou nele
 *  (m). Cada porta fechada no caminho corta o que sobra pela metade (abafa); a vibração para nela. */
export function espalharSom(g: Grade, m: Mundo, de: number, alcance: number, vibracao: boolean, abafa = 0.5): Map<number, number> {
  const sobra = new Map<number, number>()
  if (de < 0) return sobra
  const N = g.nos, fila = new Fila() // a fila tira o menor: guarda o que sobra com sinal trocado
  sobra.set(de, alcance); fila.por(de, -alcance)
  while (!fila.vazia) {
    const i = fila.tirar(), s = sobra.get(i)!
    for (const j of g.viz[i]) {
      const p = N[j].porta, entra = !!p && !m.abertas.has(p) && N[i].porta !== p // entrando numa porta fechada
      if (entra && vibracao) continue
      const r = (entra ? s * abafa : s) - dist(N[i], N[j])
      if (r > 0 && r > (sobra.get(j) ?? 0)) { sobra.set(j, r); fila.por(j, -r) }
    }
  }
  return sobra
}

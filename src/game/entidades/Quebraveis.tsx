// Os quebráveis (a aba Entidades do criador de mapas: maps/entidades.ts, 10/dez): o vaso de porcelana e o caixote de
// madeira, grandes no chão e pequenos em cima dos móveis (o editor põe o pequeno no tampo do móvel embaixo). Têm
// rachaduras leves de ectoplasma que pulsam devagar (o chamariz, mais fraco que o do entulho e o da parede).
// Levam tiro de qualquer arma, como um inimigo (cada acerto solta energia: o Testar faz isso em todo alvo); os grandes
// seguram o agente e os inimigos (um bloqueio do mundo), os pequenos não. Zerados, estouram em cacos ou lascas e, na
// sorte, soltam um item (os cartuchos ou o kit: game/itens; o do pequeno fica no tampo e sai com E) e, raramente, um
// espectral básico. A dois, o host manda: decide a quebra e o que sai e avisa (quebra); o tiro do convidado chega como
// pedido (quebraAcerto); o item vai pela mensagem dele (itens).
// Leve: um molde de cada tipo, as cópias dividem a geometria e a gosma (um material só por tipo, que pulsa para todas);
// cada uma tem só a cópia do material com a luz assada do lugar dela. Os números em numeros.ts (QUEBRAVEL).
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { estalos, pancada, racha, tom, type Som } from '../../audio/sintese'
import { KIND_ENTIDADE } from '../../maps/entidades'
import { limitarLampadas, novaLuzVertice, type Assador } from '../../maps/luzAssada'
import { LEVEL_H, type Chunk } from '../../maps/types'
import { iluminarObjeto, materiaisDoObjeto } from '../../render/assada'
import { arquivoModelo, montarBB, type MontadoBB } from '../../render/bbmodel'
import { estourar, novoEstouro, passoEstouro } from '../enemies/estouro'
import { somEm, type Tocar } from '../enemies/sons'
import type { Conexao } from '../rede/conexao'
import type { AgenteNaFase } from '../Testar'
import { escalaInimigos } from '../tempo'
import type { Alvejavel } from '../weapons/bala'
import { andarDe, type Bloqueio } from '../world/colisao'
import { QUEBRAVEL } from './numeros'

const TIPOS = ['vaso', 'vaso-pequeno', 'caixote', 'caixote-pequeno'] as const
type Tipo = (typeof TIPOS)[number]
const pequeno = (t: Tipo) => t.endsWith('-pequeno')
const deVaso = (t: Tipo) => t.startsWith('vaso')

interface Quebravel { tipo: Tipo; p: THREE.Vector3; raiz: THREE.Group; vida: number; quebrado: boolean; treme: number; alvo: Alvejavel; bloqueio: Bloqueio | null; solta: () => void }

// os pedaços que voam: a porcelana (o branco, o vinho, o ouro) ou a madeira (as tábuas, o ferro); e a gosma
const CACOS = ['#ece6da', '#ece6da', '#9a2a4a', '#d4a640', '#7cd8fa'].map((c) => new THREE.Color(c))
const LASCAS = ['#8a6440', '#6e4e30', '#3b2617', '#3d3a36', '#7cd8fa'].map((c) => new THREE.Color(c))

/** A porcelana estilhaça: o estalo agudo, os cacos tilintando. */
const quebraVaso: Tocar = (s: Som, t, d) => {
  racha(s, t, 0.16, d)
  estalos(s, { t, n: 18, i0: 0.012, i1: 0.05, f: 4200, q: 8, gain: 0.13, forma: (u) => 1 - u * 0.85, dest: d })
  for (let k = 0; k < 4; k++) tom(s, { t: t + 0.04 + k * 0.07, f: 2600 + Math.random() * 1800, dur: 0.12, a: 0.003, r: 0.1, gain: 0.03, dest: d })
  return 0.9
}
/** A madeira racha: o baque oco e as lascas. */
const quebraCaixote: Tocar = (s: Som, t, d) => {
  pancada(s, t, 110, 0.38, d); racha(s, t, 0.22, d)
  estalos(s, { t: t + 0.03, n: 12, i0: 0.02, i1: 0.06, f: 900, q: 3, gain: 0.13, forma: (u) => 1 - u * 0.8, dest: d })
  return 0.9
}

export function Quebraveis({ chunks, fase, rede, assa }: { chunks: Chunk[]; fase: AgenteNaFase; rede?: Conexao; assa: Assador }) {
  const scene = useThree((s) => s.scene)
  const moldes = useMemo(() => Object.fromEntries(TIPOS.map((t) => [t, montarBB(arquivoModelo(`entidades/${t}`))])) as Record<Tipo, MontadoBB>, [])
  const E = useMemo(() => novoEstouro(), [])
  const grupo = useMemo(() => new THREE.Group(), [])
  const relogio = useMemo(() => ({ t: 0 }), [])
  const convidado = rede?.papel === 'convidado'

  const lista = useMemo(() => {
    const luz = novaLuzVertice()
    return chunks.flatMap((c) => c.points)
      .filter((p) => p.kind === KIND_ENTIDADE && (TIPOS as readonly string[]).includes(String(p.params?.tipo)))
      .map((pt, i): Quebravel => {
        const tipo = pt.params!.tipo as Tipo, p = new THREE.Vector3(...pt.pos) // (o pequeno já vem com a altura do tampo)
        const raiz = moldes[tipo].raiz.clone(true); raiz.position.copy(p); raiz.rotation.y = ((Number(pt.params?.vira) || 0) * Math.PI) / 180
        const solta = materiaisDoObjeto(raiz)
        const [hx, hy, hz] = QUEBRAVEL.caixa[tipo]
        const q: [number, number, number] = [p.x, p.y + hy, p.z]; assa(q, null, q, andarDe(p.y), luz); limitarLampadas(luz); iluminarObjeto(raiz, luz)
        return {
          tipo, p, raiz, vida: QUEBRAVEL.vida[pequeno(tipo) ? 'pequeno' : 'grande'], quebrado: false, treme: -1, solta,
          alvo: { c: new THREE.Vector3(p.x, p.y + hy, p.z), m: new THREE.Vector3(hx, hy, hz), acerta: (dano) => ferir(i, dano) },
          bloqueio: pequeno(tipo) ? null : { x: p.x, z: p.z, r: QUEBRAVEL.raio[deVaso(tipo) ? 'vaso' : 'caixote'], ativo: true },
        }
      })
  }, [chunks, moldes])

  /** Um tiro no quebrável i: treme; o host (ou sozinho) tira a vida e quebra; o convidado pede ao host. Devolve se quebrou. */
  function ferir(i: number, dano: number): boolean {
    const q = lista[i]
    if (!q || q.quebrado) return false
    q.treme = 0
    if (convidado) { rede!.enviar({ t: 'quebraAcerto', i, dano: Math.round(dano) }); return false }
    if ((q.vida -= dano) > 0) return false
    quebrar(i)
    rede?.enviar({ t: 'quebra', i })
    return true
  }

  /** Quebra o i: some, estoura em pedaços; quem manda sorteia o item e o espectral. */
  function quebrar(i: number) {
    const q = lista[i]
    if (!q || q.quebrado) return
    q.quebrado = true; if (q.bloqueio) q.bloqueio.ativo = false
    grupo.remove(q.raiz)
    const k = fase.alvos.indexOf(q.alvo); if (k >= 0) fase.alvos.splice(k, 1)
    const p = pequeno(q.tipo), vaso = deVaso(q.tipo)
    estourar(E, q.alvo.c, p ? 0.25 : 0.55, q.p.y, { cubos: QUEBRAVEL.estouro[p ? 'pequeno' : 'grande'], cores: vaso ? CACOS : LASCAS, mancha: false, tamanho: p ? 0.7 : 1.3 })
    somEm(q.p, vaso ? quebraVaso : quebraCaixote, p ? 1.5 : 2.5)
    if (convidado) return
    fase.itens?.sorte(QUEBRAVEL.item, q.alvo.c, q.p.y) // o item cai onde ele estava (no tampo, o pequeno)
    if (Math.random() < QUEBRAVEL.inimigo) fase.espectrais?.invocar(Math.random() < 0.5 ? 'asa' : 'sombra', new THREE.Vector3(q.p.x, andarDe(q.p.y) * LEVEL_H, q.p.z), false) // (o espectral nasce no chão do andar)
  }

  // na cena: os quebráveis e os pedaços; os alvos e os bloqueios no mundo
  useEffect(() => {
    scene.add(grupo, E.grupo)
    for (const q of lista) { grupo.add(q.raiz); fase.alvos.push(q.alvo); if (q.bloqueio) fase.mundo.bloqueios.push(q.bloqueio) }
    return () => {
      scene.remove(grupo, E.grupo)
      for (const q of lista) {
        grupo.remove(q.raiz); q.solta()
        const k = fase.alvos.indexOf(q.alvo); if (k >= 0) fase.alvos.splice(k, 1)
        const b = q.bloqueio ? fase.mundo.bloqueios.indexOf(q.bloqueio) : -1; if (b >= 0) fase.mundo.bloqueios.splice(b, 1)
      }
    }
  }, [lista, fase])

  // a dois: o host avisa a quebra; o tiro do convidado chega ao host
  useEffect(() => {
    if (!rede) return
    const a = rede.ouvir('quebra', (m) => quebrar(m.i))
    const b = convidado ? () => {} : rede.ouvir('quebraAcerto', (m) => { ferir(m.i, m.dano) })
    return () => { a(); b() }
  }, [rede, lista])

  useFrame((_, dtBruto) => {
    const dt = Math.min(dtBruto, 0.05) * escalaInimigos()
    // as rachaduras pulsam devagar (todas juntas: o material é um só por tipo)
    relogio.t += dt
    const U = QUEBRAVEL.pulso, onda = 0.5 + 0.5 * Math.sin(relogio.t * U.ritmo), k = U.min + (U.max - U.min) * onda * onda
    for (const t of TIPOS) (moldes[t].luz as THREE.MeshBasicMaterial).color.setScalar(k)
    // o tranco do tiro: balança e volta
    for (const q of lista) {
      if (q.treme < 0) continue
      q.treme += dt
      const u = q.treme / QUEBRAVEL.treme
      if (u >= 1) { q.treme = -1; q.raiz.scale.setScalar(1); continue }
      const a = Math.sin(u * Math.PI * 3) * (1 - u) * 0.08
      q.raiz.scale.set(1 + a, 1 - a, 1 + a)
    }
    passoEstouro(E, dt)
  })
  return null
}

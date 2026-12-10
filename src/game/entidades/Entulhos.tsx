// O entulho com ectoplasma (a aba Entidades do criador de mapas: maps/entidades.ts, 'entulho'): um monte de tijolo,
// pedra e madeira da altura de uma porta, numa base de 1 m, misturado com a gosma azul que pulsa (o chamariz: o jogador
// vê que ele quebra, sem ícone).
// Segura o agente e os inimigos (um bloqueio do mundo) e leva tiro de qualquer arma, como um inimigo: cada acerto solta
// energia espectral (o Testar faz isso em todo alvo). Com a vida zerada, estoura em pedaços, deixa uma poça de
// ectoplasma por alguns segundos (poca.ts) e, na sorte, solta um espectral fraco (a Sombra ou a Asa, pelo fase.espectrais).
// A dois, o host manda: decide a quebra e o sorteio e avisa (entulho); o tiro do convidado chega como pedido (entulhoAcerto).
// Os números em numeros.ts (ENTULHO). Leve: um molde montado uma vez, as cópias dividem a geometria e a gosma (um
// material só, que pulsa para todas); cada uma tem só a cópia do material com a luz assada do lugar dela.
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { KIND_ENTIDADE } from '../../maps/entidades'
import { limitarLampadas, novaLuzVertice, type Assador } from '../../maps/luzAssada'
import type { Chunk } from '../../maps/types'
import { iluminarObjeto, materiaisDoObjeto } from '../../render/assada'
import { arquivoModelo, montarBB } from '../../render/bbmodel'
import { estalos, pancada, racha, type Som } from '../../audio/sintese'
import { estourar, novoEstouro, passoEstouro } from '../enemies/estouro'
import { respingo, somEm, type Tocar } from '../enemies/sons'
import { TREMOR } from '../player/numeros'
import { tremerDe } from '../player/tremor'
import type { Conexao } from '../rede/conexao'
import type { AgenteNaFase } from '../Testar'
import { escalaInimigos } from '../tempo'
import type { Alvejavel } from '../weapons/bala'
import { andarDe, type Bloqueio } from '../world/colisao'
import { ENTULHO } from './numeros'
import { abrirPoca, novasPocas, passoPocas } from './poca'

interface Entulho { p: THREE.Vector3; raiz: THREE.Group; vida: number; quebrado: boolean; treme: number; alvo: Alvejavel; bloqueio: Bloqueio; solta: () => void }

// os pedaços que voam: tijolo, pedra, madeira e a gosma
const PEDACOS = ['#7a4636', '#6d6a64', '#8c8478', '#5b3d26', '#30a6da', '#7cd8fa'].map((c) => new THREE.Color(c))

/** Quebrou: o tijolo racha, as pedras rolam e a gosma espirra. */
const quebraEntulho: Tocar = (s: Som, t, d) => {
  racha(s, t, 0.28, d); pancada(s, t, 85, 0.4, d)
  estalos(s, { t: t + 0.04, n: 16, i0: 0.025, i1: 0.07, f: 1500, q: 4, gain: 0.14, forma: (u) => 1 - u * 0.8, dest: d })
  respingo(s, t + 0.03, d, 1.3)
  return 1.2
}

export function Entulhos({ chunks, fase, rede, assa }: { chunks: Chunk[]; fase: AgenteNaFase; rede?: Conexao; assa: Assador }) {
  const scene = useThree((s) => s.scene)
  const molde = useMemo(() => montarBB(arquivoModelo('entidades/entulho')), [])
  const E = useMemo(() => novoEstouro(), []), P = useMemo(() => novasPocas(), [])
  const grupo = useMemo(() => new THREE.Group(), [])
  const relogio = useMemo(() => ({ t: 0 }), [])
  const convidado = rede?.papel === 'convidado'

  const lista = useMemo(() => {
    const luz = novaLuzVertice()
    return chunks.flatMap((c) => c.points).filter((p) => p.kind === KIND_ENTIDADE && p.params?.tipo === 'entulho').map((pt, i): Entulho => {
      const p = new THREE.Vector3(...pt.pos)
      const raiz = molde.raiz.clone(true); raiz.position.copy(p); raiz.rotation.y = ((Number(pt.params?.vira) || 0) * Math.PI) / 180
      const solta = materiaisDoObjeto(raiz) // a cópia do material com a luz deste lugar (a gosma continua dividida)
      const q: [number, number, number] = [p.x, p.y + 0.5, p.z]; assa(q, null, q, andarDe(p.y), luz); limitarLampadas(luz); iluminarObjeto(raiz, luz)
      const [hx, hy, hz] = ENTULHO.caixa
      const e: Entulho = {
        p, raiz, vida: ENTULHO.vida, quebrado: false, treme: -1, solta,
        alvo: { c: new THREE.Vector3(p.x, p.y + hy, p.z), m: new THREE.Vector3(hx, hy, hz), acerta: (dano) => ferir(i, dano) },
        bloqueio: { x: p.x, z: p.z, r: ENTULHO.raio, ativo: true },
      }
      return e
    })
  }, [chunks, molde])

  /** Um tiro no entulho i: treme; o host (ou sozinho) tira a vida e quebra; o convidado pede ao host. Devolve se quebrou. */
  function ferir(i: number, dano: number): boolean {
    const e = lista[i]
    if (!e || e.quebrado) return false
    e.treme = 0
    if (convidado) { rede!.enviar({ t: 'entulhoAcerto', i, dano: Math.round(dano) }); return false }
    e.vida -= dano
    if (e.vida > 0) return false
    const m = Math.random() < ENTULHO.chance ? (Math.random() < ENTULHO.asa ? 'a' : 's') : ''
    quebrar(i, m)
    rede?.enviar({ t: 'entulho', i, m })
    return true
  }

  /** Quebra o entulho i: some, estoura em pedaços, a poça fica; m = o espectral que sai ('' nenhum; só quem manda invoca). */
  function quebrar(i: number, m: '' | 's' | 'a') {
    const e = lista[i]
    if (!e || e.quebrado) return
    e.quebrado = true; e.bloqueio.ativo = false
    grupo.remove(e.raiz)
    const k = fase.alvos.indexOf(e.alvo); if (k >= 0) fase.alvos.splice(k, 1)
    estourar(E, e.alvo.c, 0.9, e.p.y, { cubos: ENTULHO.estouro, cores: PEDACOS, mancha: false, tamanho: 1.8 })
    abrirPoca(P, e.p)
    somEm(e.p, quebraEntulho, 3)
    tremerDe(e.p, TREMOR.leve, 0.25)
    if (m && !convidado) fase.espectrais?.invocar(m === 'a' ? 'asa' : 'sombra', e.p.clone(), false)
  }

  // na cena: os entulhos, os pedaços e as poças; os alvos e os bloqueios no mundo
  useEffect(() => {
    scene.add(grupo, E.grupo, P.grupo)
    for (const e of lista) { grupo.add(e.raiz); fase.alvos.push(e.alvo); fase.mundo.bloqueios.push(e.bloqueio) }
    return () => {
      scene.remove(grupo, E.grupo, P.grupo)
      for (const e of lista) {
        grupo.remove(e.raiz); e.solta()
        const k = fase.alvos.indexOf(e.alvo); if (k >= 0) fase.alvos.splice(k, 1)
        const b = fase.mundo.bloqueios.indexOf(e.bloqueio); if (b >= 0) fase.mundo.bloqueios.splice(b, 1)
      }
    }
  }, [lista, fase])

  // a dois: o host avisa a quebra; o tiro do convidado chega ao host
  useEffect(() => {
    if (!rede) return
    const a = rede.ouvir('entulho', (m) => quebrar(m.i, m.m))
    const b = convidado ? () => {} : rede.ouvir('entulhoAcerto', (m) => { ferir(m.i, m.dano) })
    return () => { a(); b() }
  }, [rede, lista])

  useFrame((_, dtBruto) => {
    const dt = Math.min(dtBruto, 0.05) * escalaInimigos()
    // a gosma pulsa (todas juntas: o material é um só)
    relogio.t += dt
    const U = ENTULHO.pulso, k = U.min + (U.max - U.min) * (0.5 + 0.5 * Math.sin(relogio.t * U.ritmo))
    ;(molde.luz as THREE.MeshBasicMaterial).color.setScalar(k)
    // o tranco do tiro: amassa e volta
    for (const e of lista) {
      if (e.treme < 0) continue
      e.treme += dt
      const u = e.treme / ENTULHO.treme
      if (u >= 1) { e.treme = -1; e.raiz.scale.setScalar(1); continue }
      const a = Math.sin(u * Math.PI * 3) * (1 - u) * 0.07
      e.raiz.scale.set(1 + a, 1 - a, 1 + a)
    }
    passoEstouro(E, dt); passoPocas(P, dt)
  })
  return null
}

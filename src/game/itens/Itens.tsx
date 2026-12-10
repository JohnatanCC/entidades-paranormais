// Os itens que caem no chão (10/dez, no estilo do Resident Evil): a caixinha de cartuchos de Demantino (a reserva da
// escopeta) e o kit médico. Caem dos inimigos (Espectrais.tsx: os básicos às vezes, os fantasmas sempre) e, depois, das
// caixas e dos vasos que quebram. O item cai num pulinho, gira devagar e acende (as pontas azuis das balas, a cruz
// vermelha), para ser visto no escuro. No chão, o agente pega passando por cima; no alto (em cima de uma mesa), com E
// (o Testar mostra "E · pegar" e chama pegar). Cheio (a reserva ou os kits), não pega: fica lá.
// A dois: o host decide o que cai e avisa (item); quem pegar primeiro leva e avisa o outro (itemPega): cada um tem a
// sua munição e os seus kits.
// Leve: um molde de cada, as cópias dividem a geometria e o material (com uma luz fixa: o item é visto até no escuro);
// no máximo ITENS.max no chão. Os números em numeros.ts (ITENS, SOLTA).
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { estalos, som, tom, type Som } from '../../audio/sintese'
import { novaLuzVertice } from '../../maps/luzAssada'
import { iluminarObjeto } from '../../render/assada'
import { arquivoModelo, montarBB, type MontadoBB } from '../../render/bbmodel'
import type { Conexao } from '../rede/conexao'
import type { AgenteNaFase } from '../Testar'
import { ITENS, SOLTA } from './numeros'

export type TipoItem = 'c' | 'k' // os cartuchos de Demantino, o kit médico
const NOME: Record<TipoItem, string> = { c: 'os cartuchos de Demantino', k: 'o kit médico' }

/** O que os outros fazem com os itens (fase.itens): soltar um (só quem manda: sozinho, ou o host), na sorte, e o E. */
export interface ControleItens {
  /** solta o item k em p (de onde ele cai) até o chão em `chao` */
  soltar: (k: TipoItem, p: THREE.Vector3, chao: number) => void
  /** com a chance dada cai um item (cartuchos ou kit, SOLTA.cartuchos) */
  sorte: (chance: number, p: THREE.Vector3, chao: number) => void
  /** o item no alto ao alcance do E (o mais perto), ou null */
  noAlcance: (x: number, y: number, z: number) => { id: string; dica: string } | null
  /** o E: pega o item id (se couber) */
  pegar: (id: string) => void
}

interface Item { id: string; k: TipoItem; de: THREE.Vector3; p: THREE.Vector3; t: number; fase: number; raiz: THREE.Object3D }

const _v = new THREE.Vector3()

/** Pegou: os cartuchos batem um no outro; o kit, o fecho e um sininho. */
function somDePegar(k: TipoItem) {
  const S: Som | null = som(); if (!S) return
  const t = S.ctx.currentTime + 0.01, d = S.saida
  if (k === 'c') {
    estalos(S, { t, n: 4, i0: 0.03, i1: 0.05, f: 3200, q: 6, gain: 0.12, forma: (u) => 1 - u * 0.5, dest: d })
    tom(S, { t: t + 0.12, f: 1500, f2: 1400, dur: 0.18, a: 0.004, r: 0.15, gain: 0.04, dest: d })
  } else {
    estalos(S, { t, n: 2, i0: 0.05, i1: 0.06, f: 1800, q: 5, gain: 0.12, forma: () => 1, dest: d })
    tom(S, { t: t + 0.1, f: 1320, dur: 0.25, a: 0.005, r: 0.2, gain: 0.04, dest: d }); tom(S, { t: t + 0.18, f: 1760, dur: 0.3, a: 0.005, r: 0.25, gain: 0.035, dest: d })
  }
}

export function Itens({ fase, rede }: { fase: AgenteNaFase; rede?: Conexao }) {
  const scene = useThree((s) => s.scene)
  const convidado = rede?.papel === 'convidado'
  // um molde de cada; a luz fixa no material dividido (o item aparece no escuro, como no Resident Evil)
  const moldes = useMemo(() => {
    const luz = novaLuzVertice(); luz.resto = [ITENS.luz, ITENS.luz * 0.96, ITENS.luz * 0.9]
    const m: Record<TipoItem, MontadoBB> = { c: montarBB(arquivoModelo('itens/cartuchos')), k: montarBB(arquivoModelo('itens/kit')) }
    for (const x of Object.values(m)) iluminarObjeto(x.raiz, luz)
    return m
  }, [])
  const grupo = useMemo(() => { const g = new THREE.Group(); g.name = 'itens'; return g }, [])
  const vivos = useMemo<Item[]>(() => [], [])
  const ids = useMemo(() => ({ n: 0, t: 0 }), [])

  function tirar(i: number) { grupo.remove(vivos[i].raiz); vivos.splice(i, 1) }
  /** Entra um item (aqui, ou pela mensagem do host). */
  function entra(id: string, k: TipoItem, de: THREE.Vector3, chao: number) {
    if (vivos.length >= ITENS.max) tirar(0) // cheio: o mais velho some
    const raiz = moldes[k].raiz.clone(true)
    raiz.position.copy(de); grupo.add(raiz)
    vivos.push({ id, k, de: de.clone(), p: new THREE.Vector3(de.x, chao, de.z), t: 0, fase: Math.random() * 6.28, raiz })
  }
  /** Tenta dar o item i ao agente; cheio, fica. e = foi o E (avisa por que não). */
  function dar(i: number, e: boolean): boolean {
    const it = vivos[i]
    const ok = fase.receber(it.k === 'c' ? 'cartuchos' : 'kit', it.k === 'c' ? ITENS.cartuchos.vale : ITENS.kit.vale)
    if (!ok) { if (e) fase.avisar(it.k === 'c' ? 'A reserva de cartuchos está cheia.' : 'Os kits estão no máximo.'); return false }
    fase.avisar(it.k === 'c' ? `+${ITENS.cartuchos.vale} cartuchos de Demantino` : '+1 kit médico')
    somDePegar(it.k)
    rede?.enviar({ t: 'itemPega', id: it.id })
    tirar(i)
    return true
  }

  // o controle para os outros (os inimigos soltam; o Testar pergunta pelo E)
  useEffect(() => {
    const C: ControleItens = {
      soltar: (k, p, chao) => {
        if (convidado) return
        const id = `i${++ids.n}`
        entra(id, k, p, chao)
        rede?.enviar({ t: 'item', id, k, p: [p.x, p.y, p.z], c: chao })
      },
      sorte: (chance, p, chao) => { if (Math.random() < chance) C.soltar(Math.random() < SOLTA.cartuchos ? 'c' : 'k', p, chao) },
      noAlcance: (x, y, z) => {
        let melhor: Item | null = null, dm: number = ITENS.alcance
        for (const it of vivos) {
          if (it.t < ITENS.cai || it.p.y - y <= ITENS.alto) continue // ainda caindo, ou no chão (passando por cima)
          const d = Math.hypot(it.p.x - x, it.p.z - z); if (d < dm) { dm = d; melhor = it }
        }
        return melhor ? { id: melhor.id, dica: `E · pegar ${NOME[melhor.k]}` } : null
      },
      pegar: (id) => { const i = vivos.findIndex((x) => x.id === id); if (i >= 0) dar(i, true) },
    }
    fase.itens = C
    scene.add(grupo)
    return () => { if (fase.itens === C) fase.itens = null; scene.remove(grupo); for (let i = vivos.length - 1; i >= 0; i--) tirar(i) }
  }, [fase, rede])

  // a dois: o host avisa o que caiu; quem pegou avisa o outro
  useEffect(() => {
    if (!rede) return
    const a = convidado ? rede.ouvir('item', (m) => entra(m.id, m.k, _v.set(...m.p).clone(), m.c)) : () => {}
    const b = rede.ouvir('itemPega', (m) => { const i = vivos.findIndex((x) => x.id === m.id); if (i >= 0) tirar(i) })
    return () => { a(); b() }
  }, [rede])

  useFrame((_, dtBruto) => {
    const dt = Math.min(dtBruto, 0.05)
    ids.t += dt
    // o que acende pulsa (todos juntos: o material é um só por tipo)
    const B = ITENS.brilho, k = B.min + (B.max - B.min) * (0.5 + 0.5 * Math.sin(ids.t * B.ritmo))
    for (const m of Object.values(moldes)) (m.luz as THREE.MeshBasicMaterial).color.setScalar(k)
    if (!vivos.length) return
    const ag = fase.agente.root.position, pode = fase.pode()
    for (let i = vivos.length - 1; i >= 0; i--) {
      const it = vivos[i]
      it.t += dt
      // cai num pulinho até o chão; depois gira devagar e boia um tiquinho
      const u = Math.min(1, it.t / ITENS.cai)
      if (u < 1) it.raiz.position.set(it.de.x, it.de.y + (it.p.y - it.de.y) * u * u + Math.sin(u * Math.PI) * 0.25, it.de.z)
      else it.raiz.position.set(it.p.x, it.p.y + ITENS.boia * (1 + Math.sin(it.t * 2.4 + it.fase)), it.p.z)
      it.raiz.rotation.y = it.fase + it.t * ITENS.gira
      // no chão: passando por cima, pega
      if (u < 1 || !pode || it.p.y - ag.y > ITENS.alto || Math.abs(it.p.y - ag.y) > 1.2) continue
      if (Math.hypot(it.p.x - ag.x, it.p.z - ag.z) < ITENS.pega) dar(i, false)
    }
  })
  return null
}

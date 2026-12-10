// A parede rachada (uma porta do tipo 'rachada' no mapa, pela ferramenta de aberturas): o vão de 1 m tampado por placas
// de reboco, com a teia de fendas azuis saindo do ponto de impacto e pulsando (o desenho e o pulso em editor/Aberturas.tsx). Segura como uma
// porta fechada e leva tiro de qualquer arma, como um inimigo: cada acerto solta energia espectral (o Testar faz isso em
// todo alvo). Com a vida zerada ela quebra: fica "aberta" para sempre (a colisão some, a tampa some e ficam as bordas
// rachadas), os pedaços voam e a tela treme. A dois, o host manda: quebra e avisa pela mensagem da porta (porta, aberta);
// o tiro do convidado chega como pedido (rachaAcerto). Os dois veem a quebra quando a porta viva abre.
// Os números em numeros.ts (RACHADA).
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LEVEL_H, type Chunk } from '../../maps/types'
import { estalos, pancada, racha, type Som } from '../../audio/sintese'
import { estourar, novoEstouro, passoEstouro } from '../enemies/estouro'
import { somEm, type Tocar } from '../enemies/sons'
import { TREMOR } from '../player/numeros'
import { tremerDe } from '../player/tremor'
import type { Conexao } from '../rede/conexao'
import type { AgenteNaFase } from '../Testar'
import { escalaInimigos } from '../tempo'
import type { Alvejavel } from '../weapons/bala'
import type { PortasVivas } from '../world/portas'
import { RACHADA } from './numeros'

interface Rachada { id: string; vida: number; quebrada: boolean; alvo: Alvejavel; chao: number }

// os pedaços que voam: o reboco, o tijolo, o miolo escuro e o brilho das fendas
const PEDACOS = ['#b5aa94', '#9a8f7a', '#7a4636', '#4c2c22', '#30a6da', '#7cd8fa'].map((c) => new THREE.Color(c))

/** Quebrou: a parede racha, o reboco cai e os tijolos rolam. */
const quebraParede: Tocar = (s: Som, t, d) => {
  racha(s, t, 0.32, d); pancada(s, t, 70, 0.5, d)
  estalos(s, { t: t + 0.05, n: 22, i0: 0.02, i1: 0.08, f: 1200, q: 4, gain: 0.15, forma: (u) => 1 - u * 0.8, dest: d })
  return 1.4
}

export function Rachadas({ chunks, fase, rede, portas }: { chunks: Chunk[]; fase: AgenteNaFase; rede?: Conexao; portas: PortasVivas }) {
  const scene = useThree((s) => s.scene)
  const E = useMemo(() => novoEstouro(), [])
  const convidado = rede?.papel === 'convidado'

  const lista = useMemo(() => chunks.flatMap((c) => c.openings).filter((o) => o.door === 'rachada').map((o): Rachada => {
    const [hx, hy, hz] = RACHADA.caixa, y0 = o.level * LEVEL_H
    const c = o.axis === 'x' ? new THREE.Vector3(o.x + o.width / 2, y0 + hy, o.z) : new THREE.Vector3(o.x, y0 + hy, o.z + o.width / 2)
    const m = o.axis === 'x' ? new THREE.Vector3(hx * o.width, hy, hz) : new THREE.Vector3(hz, hy, hx * o.width)
    return { id: o.id, vida: RACHADA.vida, quebrada: false, chao: y0, alvo: { c, m, acerta: (dano) => ferir(o.id, dano) } }
  }), [chunks])

  /** Um tiro na parede: o host (ou sozinho) tira a vida e quebra; o convidado pede ao host. Devolve se quebrou. */
  function ferir(id: string, dano: number): boolean {
    const r = lista.find((x) => x.id === id), viva = portas.get(id)
    if (!r || !viva || viva.aberta) return false
    if (convidado) { rede!.enviar({ t: 'rachaAcerto', id, dano: Math.round(dano) }); return false }
    r.vida -= dano
    if (r.vida > 0) return false
    viva.aberta = true; fase.mundo.abertas.add(id)
    rede?.enviar({ t: 'porta', id, aberta: true, lado: viva.lado })
    return true
  }

  // na cena: os pedaços; os alvos de quem ainda está inteira
  useEffect(() => {
    scene.add(E.grupo)
    for (const r of lista) if (!portas.get(r.id)?.aberta) fase.alvos.push(r.alvo)
    return () => {
      scene.remove(E.grupo)
      for (const r of lista) { const k = fase.alvos.indexOf(r.alvo); if (k >= 0) fase.alvos.splice(k, 1) }
    }
  }, [lista, fase, portas])

  // a dois: o tiro do convidado chega ao host
  useEffect(() => {
    if (!rede || convidado) return
    return rede.ouvir('rachaAcerto', (m) => { ferir(m.id, m.dano) })
  }, [rede, lista])

  useFrame((_, dtBruto) => {
    const dt = Math.min(dtBruto, 0.05) * escalaInimigos()
    // quebrou (aqui ou lá, pela mensagem da porta): sai dos alvos, os pedaços voam e a tela treme
    for (const r of lista) {
      if (r.quebrada || !portas.get(r.id)?.aberta) continue
      r.quebrada = true
      const k = fase.alvos.indexOf(r.alvo); if (k >= 0) fase.alvos.splice(k, 1)
      estourar(E, r.alvo.c, 0.8, r.chao, { cubos: RACHADA.estouro, cores: PEDACOS, mancha: false, tamanho: 1.8 })
      somEm(r.alvo.c, quebraParede, 3)
      tremerDe(r.alvo.c, TREMOR.medio, 0.3)
    }
    passoEstouro(E, dt)
  })
  return null
}

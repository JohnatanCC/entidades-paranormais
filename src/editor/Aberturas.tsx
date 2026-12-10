// As portas e janelas por cima das paredes (o vão e o batente por dentro da espessura saem em wallMesh.ts). O desenho vem
// do Blockbench (modelos/aberturas/<tipo>.bbmodel, render/objetos3d.ts), igual aos objetos:
//   porta: as guarnições dos dois lados e as folhas (as pastas folha_1 e folha_2 do modelo), fechadas ou abertas para o
//          lado escolhido; trancada ganha um cadeado vermelho (só no editor, para você ver); no Testar, as folhas seguem
//          o estado vivo das portas (game/world/portas.ts): abrem e fecham girando; a do elevador é pantográfica: a
//          folha dobra para o começo do vão (encolhe em u), como uma sanfona; a parede rachada: as fendas azuis pulsam
//          (o chamariz de que quebra) e, quebrada no jogo ("aberta", game/entidades/Rachadas.tsx), a tampa some e
//          ficam as bordas;
//   janela: as guarnições, o parapeito, o vidro e os caixilhos, e o luar 2D (Luar.tsx), calculado aqui pelas medidas do tipo.
// Cada abertura é desenhada no seu próprio referencial: u ao longo da parede, y para cima, z atravessando.
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { PortaViva, PortasVivas } from '../game/world/portas'
import { assadorDe, novaLuzVertice, type Assador } from '../maps/luzAssada'
import { LEVEL_H, type Chunk, type Opening } from '../maps/types'
import { iluminarObjeto, materiaisDoObjeto } from '../render/assada'
import { aplicarCorte } from '../render/corte'
import { abertura3d } from '../render/objetos3d'
import { buraco } from './wallMesh'
import { tipoDaJanela } from './FerramentaAberturas'
import { Luar } from './Luar'
import { RACHADA } from '../game/entidades/numeros'

const ABERTA = 1.4 // quanto a folha aberta gira (rad, ~80°)
const DOBRA = 0.84 // a porta do elevador aberta: quanto a sanfona encolhe (sobra 16% da largura, junto da coluna)
const cadeado = aplicarCorte(new THREE.MeshBasicMaterial({ color: '#c2453a' }))

export function Aberturas({ chunks, maxLevel, portas }: { chunks: Chunk[]; maxLevel: number; portas?: PortasVivas }) {
  const lista = useMemo(() => chunks.flatMap((c) => c.openings).filter((o) => o.level <= maxLevel), [chunks, maxLevel])
  const assa = useMemo(() => assadorDe(chunks), [chunks])
  return <group>{lista.map((o) => <Abertura key={o.id} o={o} viva={portas?.get(o.id)} assa={assa} />)}</group>
}

/** O referencial da abertura: origem no começo do vão, no chão do andar; u = +x local. sb = o sinal de z local do lado b. */
export function referencial(o: Opening) {
  return { pos: [o.x, o.level * LEVEL_H, o.z] as [number, number, number], rotY: o.axis === 'x' ? 0 : -Math.PI / 2, sb: o.axis === 'x' ? 1 : -1 }
}

/** O modelo de cada abertura (o vão não tem: é só o buraco). */
const tipoDe = (o: Opening) => (o.kind === 'janela' ? tipoDaJanela(o.window) : o.door === 'vao' ? null : `porta-${o.door ?? 'comum'}`)
/** As divisões da janela (onde o luar se parte): as mesmas do modelo. */
const verticaisDe = (o: Opening) => (o.window === 'grande' ? [o.width * 0.25, o.width * 0.5, o.width * 0.75] : [o.width / 2])

function Abertura({ o, viva, assa }: { o: Opening; viva?: PortaViva; assa: Assador }) {
  const { pos, rotY, sb } = referencial(o)
  const tipo = tipoDe(o)
  // abertura3d na lista: salvar o .bbmodel recarrega o módulo e a cópia é feita de novo
  const obj = useMemo(() => (tipo ? abertura3d(tipo) : null), [tipo, abertura3d])
  const folhas = useMemo(() => (obj ? [obj.getObjectByName('folha_1'), obj.getObjectByName('folha_2')] : []), [obj])
  // a parede rachada: a tampa (some quebrada) e o brilho das fendas (um material só para todas: pulsam juntas)
  const rachada = useMemo(() => {
    if (!obj || o.door !== 'rachada') return null
    const luz: THREE.MeshBasicMaterial[] = []
    obj.traverse((x) => { if (x.name === '#luz') luz.push((x as THREE.Mesh).material as THREE.MeshBasicMaterial) })
    return { tampa: obj.getObjectByName('tampa') ?? null, luz }
  }, [obj, o.door])
  // a luz assada do lugar: a média das amostras dos dois lados da parede (a porta é uma peça só para os dois cômodos)
  useEffect(() => {
    if (!obj) return
    const descartar = materiaisDoObjeto(obj), soma = novaLuzVertice(), lado = novaLuzVertice(), m = o.width / 2
    for (const s of [-0.4, 0.4]) {
      const p: [number, number, number] = o.axis === 'x' ? [o.x + m, o.level * LEVEL_H + 1.2, o.z + s] : [o.x + s, o.level * LEVEL_H + 1.2, o.z + m]
      assa(p, null, p, o.level, lado)
      for (const k of ['a', 'b', 'resto', 'janela'] as const) for (let i = 0; i < 3; i++) soma[k][i] += lado[k][i] / 2
    }
    iluminarObjeto(obj, soma)
    return descartar
  }, [obj, assa, o.x, o.z, o.axis, o.level, o.width])

  // gira as folhas: a 1 sai da dobradiça em u = 0 para +u, a 2 de u = W para −u; abre para o lado escolhido (z local)
  const girar = (ang: number, lado: 'a' | 'b') => {
    if (o.door === 'elevador') { const f = folhas[0]; if (f) f.scale.x = 1 - DOBRA * (ang / ABERTA); return }
    const z = lado === 'b' ? sb : -sb
    folhas.forEach((f, i) => { if (f) f.rotation.y = -(i === 0 ? 1 : -1) * z * ang })
  }
  useEffect(() => { if (!viva) girar((o.estado ?? 'fechada') === 'aberta' ? ABERTA : 0, o.lado ?? 'b') }, [folhas, o.estado, o.lado, viva])
  useFrame(() => {
    if (rachada) {
      // pulsa: quase apagada, acende forte e apaga de novo (ao quadrado: o forte é um instante, não o tempo todo)
      const U = RACHADA.pulso, onda = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * U.ritmo), k = U.min + (U.max - U.min) * onda * onda
      for (const m of rachada.luz) m.color.setScalar(k)
      if (rachada.tampa) rachada.tampa.visible = !viva?.aberta
      return
    }
    if (!viva) return
    const e = viva.ang * viva.ang * (3 - 2 * viva.ang) // suave no começo e no fim do giro
    girar(ABERTA * e, viva.lado)
  })

  // as divisões guardadas: uma lista nova a cada desenho faria o luar refazer a geometria
  const verticais = useMemo(() => verticaisDe(o), [o.window, o.width])
  const [h0, h1] = buraco(o), W = o.width
  const nFolhas = o.door === 'dupla' || o.door === 'grande' ? 2 : 1, lw = W / nFolhas - 0.02
  return (
    <group position={pos} rotation-y={rotY}>
      {obj && <primitive object={obj} />}
      {/* trancada: o cadeado nas maçanetas (só no editor; a porta trancada fica fechada) */}
      {o.kind === 'porta' && o.estado === 'trancada' && !viva && Array.from({ length: nFolhas }, (_, i) => [-1, 1].map((z) => (
        <mesh key={`${i}${z}`} position={[i === 0 ? 0.01 + lw - 0.09 : W - 0.01 - lw + 0.09, 0.92, z * 0.05]} material={cadeado}><boxGeometry args={[0.07, 0.09, 0.03]} /></mesh>
      )))}
      {o.kind === 'janela' && o.light2d !== false && <Luar W={W} h0={h0} h1={h1} zIn={(o.lado ?? 'b') === 'b' ? sb : -sb} verticais={verticais} andares={o.luarAndares ?? 1} />}
    </group>
  )
}

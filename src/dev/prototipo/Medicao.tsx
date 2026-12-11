// A medição do protótipo (11/dez): para comparar no celular o que cada camada da névoa custa, sempre do mesmo jeito.
// Passa por duas vistas fixas (o portão olhando a capela; o meio das covas olhando a praça) e, em cada uma, por sete
// combinações das camadas; mede uns segundos de cada (depois de um aquecimento) e devolve a média e o pior quadro
// (o 1% mais lento). No fim devolve as camadas escolhidas no painel.
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { aplicarNevoa, type Ar, type Camadas, type Nevoa } from './ar'

const VISTAS = [
  { nome: 'portão', de: [0.6, 1.7, 41], para: [0, 2, -30] },
  { nome: 'covas', de: [21, 1.7, 19], para: [0, 1.2, -2] },
] as const
const VARIANTES: { nome: string; c: Camadas }[] = [
  { nome: 'tudo', c: { bancos: true, halo: true, planos: true, chao: true, grama: true } },
  { nome: 'sem planos', c: { bancos: true, halo: true, planos: false, chao: true, grama: true } },
  { nome: 'sem halo', c: { bancos: true, halo: false, planos: true, chao: true, grama: true } },
  { nome: 'sem bancos', c: { bancos: false, halo: true, planos: true, chao: true, grama: true } },
  { nome: 'sem chão', c: { bancos: true, halo: true, planos: true, chao: false, grama: true } },
  { nome: 'sem grama', c: { bancos: true, halo: true, planos: true, chao: true, grama: false } },
  { nome: 'nenhuma', c: { bancos: false, halo: false, planos: false, chao: false, grama: false } },
]
const AQUECE = 0.8, MEDE = 3 // s

export interface Resultado { vista: string; variante: string; media: number; pior: number }

export function Medicao({ ar, nevoa, camadas, onPasso, onFim }: {
  ar: Ar; nevoa: Nevoa; camadas: Camadas; onPasso: (texto: string) => void; onFim: (r: Resultado[], info: string) => void
}) {
  const cam = useThree((s) => s.camera), gl = useThree((s) => s.gl), scene = useThree((s) => s.scene)
  // calls e tri: o maior quadro visto, lido logo depois de cada desenho (o medidor, game/Desempenho.tsx, zera a contagem
  // no começo do quadro)
  const est = useRef({ i: -1, t: 0, dts: [] as number[], res: [] as Resultado[], calls: 0, tri: 0 })
  const fim = useRef(false)
  const total = VISTAS.length * VARIANTES.length
  // ao sair (no fim ou cancelado), as camadas do painel voltam
  useEffect(() => () => aplicarNevoa(ar, nevoa, camadas), [ar, nevoa, camadas])
  useEffect(() => {
    const antes = scene.onAfterRender
    scene.onAfterRender = () => { const e = est.current; e.calls = Math.max(e.calls, gl.info.render.calls); e.tri = Math.max(e.tri, gl.info.render.triangles) }
    return () => { scene.onAfterRender = antes }
  }, [gl, scene])

  useFrame((_s, dt) => {
    const e = est.current
    if (fim.current) return
    if (e.i < 0 || e.t >= AQUECE + MEDE) {
      if (e.i >= 0) { // fecha o passo: a média e o 1% mais lento
        const v = VISTAS[Math.floor(e.i / VARIANTES.length)], va = VARIANTES[e.i % VARIANTES.length]
        const ord = [...e.dts].sort((a, b) => b - a), pior = ord[Math.floor(ord.length * 0.01)] ?? ord[0]
        e.res.push({ vista: v.nome, variante: va.nome, media: e.dts.length / e.dts.reduce((s, x) => s + x, 0), pior: 1 / pior })
      }
      e.i++; e.t = 0; e.dts = []
      if (e.i >= total) {
        fim.current = true
        const c = gl.domElement, info = `${c.width}×${c.height} px · até ${e.calls} chamadas · ${Math.round(e.tri / 1000)} mil triângulos`
        onFim(e.res, info); return
      }
      const v = VISTAS[Math.floor(e.i / VARIANTES.length)], va = VARIANTES[e.i % VARIANTES.length]
      cam.position.set(v.de[0], v.de[1], v.de[2]); cam.lookAt(v.para[0], v.para[1], v.para[2])
      aplicarNevoa(ar, nevoa, va.c)
      onPasso(`Medindo ${e.i + 1}/${total}: ${v.nome}, ${va.nome}`)
    }
    e.t += dt
    if (e.t > AQUECE) e.dts.push(dt)
  })
  return null
}

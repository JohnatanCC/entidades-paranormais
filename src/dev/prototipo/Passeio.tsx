// O Matheus no protótipo (11/dez): o mesmo Testar do criador de mapas (todas as mecânicas: as armas, a lamparina, a
// Proteluz, a vida, os kits, a câmera, a primeira pessoa e as teclas de teste), num mapa vazio, sem a luz do jogo.
// O que muda é só o que o protótipo prova:
// - a colisão: as caixas do cemitério (uma por cópia de modelo) entram no mundo do Testar quando ele monta;
// - a luz: tudo o que o Testar põe na cena com material do three (o corpo, as armas, a Lara do L) troca pelo material
//   pintado (ar.ts), para ter o mesmo luar, contorno, lampiões e névoa do resto. O que brilha (MeshBasic) fica;
// - a lamparina é a quinta lâmpada do ar: acende o cemitério e a névoa em volta dele (erguida, mais forte e mais longe).
// - o relevo: o chão do Testar segue a altura do cemitério (mundo.terreno, world/colisao.ts); a grama abre onde ele pisa.
// - as Gralhas (13/dez, para testar o combate): as do jogo (entidades/Entidades.tsx), pousadas em volta da praça, num
//   bloco de mapa só com os pontos delas; cada uma acorda quando vê o Matheus.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Testar, type AgenteNaFase } from '../../game/Testar'
import type { EstadoHud } from '../../game/hud/Hud'
import type { PortasVivas } from '../../game/world/portas'
import type { Caixa } from '../../game/world/colisao'
import type { Chunk } from '../../maps/types'
import { KIND_ENTIDADE } from '../../maps/entidades'
import { AR, pintado, type Ar } from './ar'
import type { Corvos } from './corvos'

const INICIO: [number, number, number] = [0.6, 0, 33] // logo depois do portão
// as Gralhas: o ângulo em volta da praça (graus, 0 = o lado do portão) e a distância do centro (m); pousam no chão
const GRALHAS: [number, number][] = [[25, 20], [-30, 21], [65, 20], [-70, 20], [105, 21], [-110, 20], [150, 21], [-155, 20]]
function blocoDasGralhas(terreno: (x: number, z: number) => number): Record<string, Chunk> {
  const points = GRALHAS.map(([g, r], i) => {
    const a = (g * Math.PI) / 180, x = Math.sin(a) * r, z = Math.cos(a) * r
    return { id: 'gralha-' + i, kind: KIND_ENTIDADE, level: 0, pos: [x, terreno(x, z), z] as [number, number, number], params: { tipo: 'gralha', vira: g + 180 } }
  })
  return { '0_0': { cx: 0, cz: 0, walls: [], floors: [], openings: [], stairs: [], props: [], decals: [], points } }
}
// na cintura e erguida: o alcance da luz, a força e a bolha de ar limpo (o raio em m e o quanto limpa)
const LAMPARINA = { alcance: [5, 10], forca: [0.5, 1.15], bolha: [2.5, 8], limpa: [0.35, 0.9] }

/** O que a tela do protótipo mostra por cima da cena (as mesmas peças do teste do criador de mapas). */
export interface Tela {
  onTravado: (t: boolean) => void; onDica: (t: string | null) => void; onMira: (m: boolean) => void
  onEscuro: (e: number) => void; onHud: (e: EstadoHud) => void; onSair: () => void
}

export function Passeio({ ar, caixas, terreno, pular, tela, corvos, gralhas: comGralhas = true }: { ar: Ar; caixas: Caixa[]; terreno: (x: number, z: number) => number; pular: THREE.Object3D[]; tela: Tela; corvos: Corvos | null; gralhas?: boolean }) {
  const scene = useThree((s) => s.scene)
  const portas = useMemo<PortasVivas>(() => new Map(), [])
  const gralhas = useMemo(() => (comGralhas ? blocoDasGralhas(terreno) : {}), [terreno, comGralhas])
  const fase = useRef<AgenteNaFase | null>(null)
  // os corvos (corvos.ts) entram nos alvos: a bala passa por eles, mas avisa (o tiro mata, o tiro perto assusta)
  const aoMontar = useMemo(() => (c: AgenteNaFase) => { c.mundo.caixas.push(...caixas); c.mundo.terreno = terreno; if (corvos) c.alvos.push(...corvos.alvos); fase.current = c }, [caixas, terreno, corvos])

  // os materiais trocados: o de antes → o pintado (quem dividia um material divide o pintado)
  const trocas = useMemo(() => new Map<THREE.Material, THREE.Material>(), [])
  useEffect(() => () => corvos?.ouvir(null, false), [corvos])
  useEffect(() => () => {
    trocas.forEach((m) => m.dispose()); trocas.clear()
    ar.lampadas[ar.lampadas.length - 1].set(0, -999, 0, 1) // a lamparina apaga
    ;(ar.u.uLimpa.value as THREE.Vector2).set(0, 0)
    ;(ar.u.uAgente.value as THREE.Vector3).set(0, -999, 0)
  }, [ar, trocas])

  const proxima = useRef(0), bala = useRef<THREE.Object3D | null>(null), balaAntes = useRef(false)
  useFrame((s) => {
    // a cada meio segundo, o que entrou na cena (a arma trocada, a Lara) ganha o material pintado
    if (s.clock.elapsedTime >= proxima.current) {
      proxima.current = s.clock.elapsedTime + 0.5
      const fora = new Set(pular)
      for (const filho of scene.children) if (!fora.has(filho)) filho.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return
        const m = o.material as THREE.Material
        if (!(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial) || m.userData.pintado) return
        let novo = trocas.get(m)
        if (!novo) {
          novo = m.map
            ? pintado(ar, { chave: 'proto-jogo', extra: { tMapa: { value: m.map } }, pars: 'uniform sampler2D tMapa;\n', cor: 'vec3 base = texture2D(tMapa, vUvM).rgb;' })
            : pintado(ar, { chave: 'proto-jogo-cor', extra: { uCorBase: { value: m.color.clone() } }, pars: 'uniform vec3 uCorBase;\n', cor: 'vec3 base = uCorBase;' })
          novo.userData.pintado = true; novo.transparent = m.transparent; novo.opacity = m.opacity; novo.side = m.side
          trocas.set(m, novo)
        }
        o.material = novo
      })
    }
    // os corvos: onde ele está e se atirou agora (a bala nasceu: o grupo das balas acabou de aparecer)
    const balas = (bala.current ??= scene.getObjectByName('balas') ?? null)?.children[0]
    const voando = !!balas?.visible
    if (corvos && fase.current) corvos.ouvir(fase.current.agente.root.position, voando && !balaAntes.current)
    balaAntes.current = voando
    // a lamparina: a quinta lâmpada, onde ela está e o quanto está erguida
    const L = fase.current?.lamparina, i = ar.lampadas.length - 1
    if (!L) return
    const k = L.ergue, t = s.clock.elapsedTime, chama = 0.92 + 0.05 * Math.sin(t * 11) + 0.03 * Math.sin(t * 29)
    const lerp = (de: readonly number[]) => de[0] + (de[1] - de[0]) * k, forca = lerp(LAMPARINA.forca) * chama
    ar.lampadas[i].set(L.pos.x, L.pos.y, L.pos.z, lerp(LAMPARINA.alcance))
    ;(ar.u.uAgente.value as THREE.Vector3).copy(L.pos) // a lamparina vai na cintura: serve de onde ele pisa
    ar.cores[i].set(AR.lamparina.r * forca, AR.lamparina.g * forca, AR.lamparina.b * forca)
    ;(ar.u.uLimpa.value as THREE.Vector2).set(lerp(LAMPARINA.bolha), lerp(LAMPARINA.limpa))
  })

  return <Testar chunks={gralhas} levels={1} ambiente="exterior" areas={[]} inicio={INICIO} yaw={Math.PI} portas={portas} semLuz
    onTravado={tela.onTravado} onDica={tela.onDica} onMira={tela.onMira} onEscuro={tela.onEscuro} onHud={tela.onHud} onSair={tela.onSair} aoMontar={aoMontar} />
}

// O Testar do criador de mapas: o agente andando no mapa aberto, com a câmera por cima do ombro, colisão, escadas e
// as lâmpadas acesas, a luz do lugar (a ambientação de cada área do mapa: game/luz) e a arma na mão (começa com a pistola,
// nunca de mão vazia; o Q alterna a principal e a secundária, a roda de armas escolhe): mira e atira (o coice e o clarão),
// a escopeta gasta as 4 balas e recarrega, a pistola esquenta e trava (weapons/municao.ts), a bala voa e acerta
// (weapons/bala.ts); a vida, os kits e a arma vão para o HUD (game/hud: onHud, a cada quadro). Fica dentro do <Canvas>.
//   clique trava o mouse · WASD anda · Shift corre · Espaço esquiva · E abre e fecha porta · Q a principal e a secundária · a rodinha do mouse: a roda de armas · R recarrega · X defende · V ombro ou primeira pessoa · mouse olha
//   botão direito mira · botão esquerdo atira · C ergue e baixa a lamparina · Esc volta ao editor (numa fase: o menu
//   de pausa, screens/Jogo)
//   (a lamparina fica acesa na cintura, sempre: player/lamparina.ts)
//   para ver o modelo (só no Testar, não é controle do jogo): 1–6 expressões, 7–9 poses da mão, 0 volta ao automático,
//   K cai (a queda: a tela escurece e ele volta no começo do teste, que por enquanto é o checkpoint), J toma 25 de dano
//   de uma direção sorteada (30% ou menos, machucado; zerou, cai) · F usa um kit (+60; zerado, nasce um a cada 1:30)
//   M toca o momento "a Mãe chegando" (a luz muda por alguns segundos e volta)
//   L põe (ou tira) o boneco da Lara 2,5 m à frente: um segundo jogador parado, para testar o foco das entidades
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { LEVEL_H, type AreaAmbiente, type Chunk, type Opening } from '../maps/types'
import { getSettings, setSettings, useSettings } from '../settings/settings'
import { Acoes, ehToque } from './input/acoes'
import { ganchos } from '../dev/ganchos'
import { novaSombraDeChao } from './corpo/sombraDeChao'
import { Iluminacao } from './luz/Iluminacao'
import { momento } from './luz/luz'
import { DURA_ALCANCE } from './player/alcancar'
import { Boneco } from './entidades/Boneco'
import type { Conexao } from './rede/conexao'
import { r2, v3 } from './rede/mensagens'
import { RITMO } from './rede/numeros'
import { Remoto } from './rede/Remoto'
import { Entidades } from './entidades/Entidades'
import { Entulhos } from './entidades/Entulhos'
import { Rachadas } from './entidades/Rachadas'
import { Quebraveis } from './entidades/Quebraveis'
import { Itens, type ControleItens } from './itens/Itens'
import { Espectrais, type ControleEspectrais } from './entidades/Espectrais'
import { EspectraisCopia } from './entidades/EspectraisCopia'
import type { Jogador } from './entidades/foco'
import { animarAgente } from './player/animacao'
import { ARMAS_DO_COMECO, NA_RODA, pegarArma, type Arma } from './player/arma'
import { descartarLamparina, montarLamparina } from './player/lamparina'
import { arremessar, montarProteluz, soltarLuz, soltarOnda } from './player/proteluz'
import { novoJogador, passoJogador } from './player/controle'
import type { PoseMao } from './player/maos'
import { montarAgente, type Agente, type ModeloAgente } from './player/modelo'
import type { Expressao } from './player/rosto'
import { AGENTE, CAMERA, DEVORADO, ENGOLIDO, KITS, LEVANTAR, LUTA, PRIMEIRA, PROTELUZ, QUEDA, TREMOR } from './player/numeros'
import { escalaAgente, esquivaPerfeita, passoTempo, pausar, zerarTempo } from './tempo'
import { tranco } from './player/dano'
import { curar, ganharKit, machucado, novaVida, passoVida, tomarDano, usarKit, voltarVida } from './player/vida'
import { HUD_FICA, novoEstadoHud, type EstadoHud } from './hud/Hud'
import { ouvirAgente, somDaLuz, somDaProteluz, somDaRoda, somDoKit } from './player/sons'
import { ouvinte } from '../audio/espaco'
import { aplicarTremor, tremerDe } from './player/tremor'
import { absorveOrbe, somDaBala, somDaExplosao, somDaGranada, somDoQuique } from './weapons/sons'
import { som } from '../audio/sintese'
import { passoGolpes } from '../render/golpe'
import { gatilho } from './weapons/tiro'
import { atirar, novasBalas, passoBalas, pontoMirado, type Alvejavel } from './weapons/bala'
import { forcaDaCarga, lancarLuz, novasLuzes, passoLuzes } from './weapons/luz'
import { jogarGranada, novasGranadas, passoGranadas } from './weapons/granada'
import { GRANADA, LUZ, MUNICAO } from './weapons/numeros'
import { novosImpactos, passoImpactos } from './weapons/impacto'
import { grupoDaArma } from './player/arma'
import { cortarRecarga, ganharCartuchos, ganharEspectral, gastar, novaMunicao, passoMunicao, recarregar, temTiro, voltarMunicao } from './weapons/municao'
import { novasOrbes, passoOrbes, soltarOrbe } from './weapons/orbes'
import { alcanceCamera, andarDe, chaoEm, montarMundo, temChao, tetoEm, type Mundo } from './world/colisao'
import { assadorDe, limitarLampadas, novaLuzVertice } from '../maps/luzAssada'
import { iluminarObjeto } from '../render/assada'
import { animarPortas, dicaDaPorta, macanetaDe, noVao, novasPortas, portaPerto, usarPorta, type PortasVivas } from './world/portas'

interface Props {
  chunks: Record<string, Chunk>
  levels: number
  ambiente: string // a ambientação padrão do mapa
  semChao?: boolean // o térreo só tem chão onde há piso (o submundo): a beirada segura o agente
  areas: AreaAmbiente[] // as áreas com outra ambientação
  inicio: [number, number, number] // onde o agente aparece (x, y, z)
  yaw: number // para onde a câmera começa olhando
  portas: PortasVivas // o estado vivo das portas (este componente preenche; a vista do mapa desenha a partir dele)
  onTravado: (travado: boolean) => void // o mouse travou (jogando) ou soltou
  onDica: (texto: string | null) => void // a linha de ação na tela ("E · abrir a porta", "Trancada.")
  onMira: (mirando: boolean) => void // mirando: a tela mostra o ponto da mira
  onEscuro: (escuro: number) => void // o quanto a tela escurece (0..1): a queda, tudo; engolido, um pouco
  onHud: (e: EstadoHud) => void // a cada quadro: a vida, o fôlego, os kits e a arma (o HUD só muda o que mudou)
  onSair: () => void
  onPausa?: () => void // numa fase: Esc (ou soltar o mouse) abre o menu de pausa em vez de sair (screens/Jogo)
  pausado?: boolean // o menu de pausa aberto: o agente não ouve o teclado nem o mouse
  aoMontar?: (c: AgenteNaFase) => void // quem conduz a fase (o roteiro da Demo · Intro) recebe o controle do agente
  rede?: Rede // o teste online: a conexão, quem eu sou e quem é o outro (game/rede)
  semLuz?: boolean // sem a luz do jogo (Iluminacao): quem chama pinta a própria (o protótipo visual, dev/prototipo)
}

/** O teste online (docs/teste-online.md): a conexão aberta, o meu modelo e nome, e os do outro jogador. */
export interface Rede { con: Conexao; modelo: ModeloAgente; nome: string; outro: { modelo: ModeloAgente; nome: string } }

/** O que quem conduz a fase (o roteiro) pode fazer com o agente: os inimigos ferem por aqui. */
export interface AgenteNaFase {
  agente: Agente; mundo: Mundo
  /** de pé e fora da barriga do Devora (os inimigos só atacam quem pode levar o golpe) */
  pode: () => boolean
  /** um golpe vindo de `de` (no mundo): tira a vida, o tranco vem do lado certo; na cambalhota (o trecho invulnerável)
   *  e nos 0,9 s depois de um golpe não pega. sempre = pega de qualquer jeito, sem tranco (dentro do Devora, 20/s) */
  ferir: (dano: number, de: THREE.Vector3, sempre?: boolean) => boolean
  /** engolido: some, não se mexe e a tela escurece, até ser cuspido */
  engolir: () => void
  /** cuspido em `onde` (no chão), jogado para longe de `de` */
  cuspir: (onde: THREE.Vector3, de: THREE.Vector3) => void
  /** mais lento: `quanto` (0..1), sumindo em `dura` s (a gosma) */
  lentidao: (quanto: number, dura: number) => void
  /** agarrado (a Mãe): cai sentado e é arrastado pelas pernas até `ate` (um ponto vivo, no mundo) a `vel` m/s; não anda
   *  nem esquiva, mas mira e atira; null = solto */
  puxar: (ate: THREE.Vector3 | null, vel?: number) => void
  /** devorado pela Mãe: a cena de ser engolido, em terceira pessoa (boca e de: vivos, no mundo); no fim, cai */
  devorar: (boca: THREE.Vector3, de: THREE.Vector3) => void
  /** ganhou kits médicos (a onda limpa) */
  darKit: (n: number) => void
  /** pegou um item do chão (game/itens): os cartuchos na reserva ou o kit; false = cheio (o item fica lá) */
  receber: (k: 'cartuchos' | 'kit', n: number) => boolean
  /** uma linha curta na tela ("+4 cartuchos", "A reserva está cheia.") */
  avisar: (texto: string) => void
  /** ganhou vida (capturou um fantasma), até a cheia */
  curar: (n: number) => void
  /** onde ele volta depois de cair (o começo da arena) */
  pontoDeVolta: (x: number, z: number, yaw: number) => void
  /** chamado quando ele volta depois de cair (o roteiro recomeça a onda) */
  aoVoltar: (() => void) | null
  /** o que pode levar tiro agora (o roteiro põe os demônios aqui, a cada quadro): as balas acertam e chamam quem foi */
  alvos: Alvejavel[]
  /** a lamparina: o quanto está erguida (0..1), de onde sai a luz e para onde vai o feixe (no mundo) */
  lamparina: { ergue: number; pos: THREE.Vector3; dir: THREE.Vector3 }
  /** quem as entidades podem atacar (entidades/foco.ts): o agente primeiro; no Testar, também o boneco da Lara (L) */
  jogadores: Jogador[]
  /** alguma entidade está no vão desta porta (a Mãe passando): o E não fecha em cima dela (entidades/Entidades.tsx põe) */
  ocupaPorta: ((o: Opening) => boolean) | null
  /** os espectrais (entidades/Espectrais.tsx): um roteiro invoca por aqui, sem caixa no mapa (as hordas); null no online */
  espectrais: ControleEspectrais | null
  /** os itens no chão (itens/Itens.tsx): os inimigos soltam por aqui; o E pega os do alto */
  itens: ControleItens | null
}

// as teclas de ver o modelo: 1–6 forçam uma expressão, 7–9 uma pose das mãos, 0 solta as duas
const VER_EXP: Expressao[] = ['neutra', 'esforco', 'medo', 'dor', 'raiva', 'surpresa']
const VER_MAO: PoseMao[] = ['punho', 'aberta', 'apontar']

const amortece = (de: number, para: number, k: number, dt: number) => de + (para - de) * (1 - Math.exp(-k * dt))

export function Testar({ chunks, levels, ambiente, semChao, areas, inicio, yaw, portas, onTravado, onDica, onMira, onEscuro, onHud, onSair, aoMontar, rede, onPausa, pausado = false, semLuz = false }: Props) {
  const { camera, gl, scene } = useThree()
  const { sensibilidade } = useSettings()
  // o mundo (colisão) e as portas como o mapa diz que começam
  const mundo = useMemo(() => {
    const m = montarMundo(Object.values(chunks), levels, semChao)
    portas.clear(); novasPortas(m).forEach((v, k) => portas.set(k, v))
    return m
  }, [chunks, levels, portas, semChao])
  // o agente já com a pistola na mão
  const agente = useMemo(() => { const a = montarAgente(rede?.modelo); pegarArma(a, ARMAS_DO_COMECO[0]); montarLamparina(a); montarProteluz(a); return a }, []), luzAgente = useMemo(() => novaLuzVertice(), []), sombra = useMemo(() => novaSombraDeChao(luzAgente), [luzAgente])

  // a luz assada de onde o agente está (as lâmpadas sem sombra e as janelas), tirada de novo a cada poucos quadros
  const listaDeBlocos = useMemo(() => Object.values(chunks), [chunks])
  const assa = useMemo(() => assadorDe(listaDeBlocos), [listaDeBlocos]), quadro = useRef(0)
  const acoes = useMemo(() => new Acoes(), [])
  const balas = useMemo(() => novasBalas(), []), impactos = useMemo(() => novosImpactos(), []) // a bala e o que ela deixa onde bate
  const luzes = useMemo(() => novasLuzes(), []), granadas = useMemo(() => novasGranadas(), []) // a Proteluz: a bola de luz e a explosão; a granada de luz
  const orbes = useMemo(() => novasOrbes(), []) // a energia espectral que cada acerto solta (a munição da besta)
  const est = useRef({
    j: novoJogador(inicio[0], chaoEm(mundo, inicio[0], inicio[2], inicio[1] + 0.3) ?? inicio[1], inicio[2], yaw),
    camYaw: yaw, pitch: -0.12, k: 1, pivX: inicio[0], pivZ: inicio[2], pivY: inicio[1], altura: CAMERA.altura, travou: false,
    msg: '', msgT: 0, dica: null as string | null, levanta: 0, levantado: false, voltarJa: false, juntos: 0, dicaDois: null as string | null, mira: 0, mirando: false, escuro: 0, cair: false, golpe: false,
    volta: { x: inicio[0], y: inicio[1], z: inicio[2], yaw }, // onde ele volta depois de cair (o roteiro muda: o começo da arena)
    cine: null as { t: number; boca: THREE.Vector3; de: THREE.Vector3; x0: number; y0: number; z0: number; lado: number } | null, // devorado pela Mãe: a cena
    cineK: 0, // 0..1: o quanto a câmera está na da cena
    puxa: null as { ate: THREE.Vector3; vel: number } | null, // agarrado pela Mãe: para onde é arrastado
    lento: { quanto: 0, t: 0, dura: 1 }, // a gosma: o quanto e quanto falta para sumir
    abrir: { t: -1, ponto: new THREE.Vector3() }, // a mão indo à maçaneta (t < 0: não está)
    envio: 0, // s desde a última pose mandada (o teste online)
    perfeitaRecarga: 0, // s até a próxima esquiva perfeita valer
    secundaria: ARMAS_DO_COMECO[1] as Arma, // a arma do Q (a principal é a da mão)
    magia: false, principal: ARMAS_DO_COMECO[0] as Arma, // a Proteluz empunhada (troca temporária) e a principal guardada enquanto isso
    jogar: -1, recargaGranada: 0, // a granada de luz: s até sair da mão (−1 = não está jogando); s até poder jogar outra
    carga: -1, lancar: -1, // o tiro carregado: s segurando (−1 = não está); a força do que sai neste quadro (−1 = nada)
    guarda: -1, quebrada: 0, // a Proteluz: s desde que ergueu a guarda (−1 = não está); s até poder erguer de novo (a guarda caiu)
    hudT: HUD_FICA, viu: { vida: -1, kits: -1, arma: null as string | null, perfeita: 0, parry: 0 }, // s que o HUD ainda fica na tela; o que ele mostrava no quadro anterior
    fora: 1, // 0..1: o quanto a câmera está fora do corpo (0 = nos olhos; 1 = no ombro)
  })
  const sairRef = useRef(onSair); sairRef.current = onSair
  // Esc: o menu de pausa (numa fase) ou sair (o Testar do editor); com o menu aberto, quem cuida do Esc é o menu
  const pausaRef = useRef({ onPausa, pausado }); pausaRef.current = { onPausa, pausado }
  const esc = useCallback(() => { const P = pausaRef.current; if (P.pausado) return; if (P.onPausa) P.onPausa(); else sairRef.current() }, [])
  const travRef = useRef(onTravado); travRef.current = onTravado
  const dicaRef = useRef(onDica); dicaRef.current = onDica
  const miraRef = useRef(onMira); miraRef.current = onMira
  const escuroRef = useRef(onEscuro); escuroRef.current = onEscuro
  const hudRef = useRef(onHud); hudRef.current = onHud
  const hud = useMemo(() => novoEstadoHud(), [])
  const vida = useMemo(() => novaVida(), []), municao = useMemo(() => novaMunicao(), [])
  // o controle do agente para o roteiro da fase (os inimigos ferem, o Devora engole e cospe, a gosma deixa lento)
  const naFase = useMemo<AgenteNaFase>(() => {
    const escurecer = (k: number) => { const s = est.current; if (s.escuro !== k) { s.escuro = k; escuroRef.current(k) } }
    // o parry perfeito: a onda de luz sai do agente; quem manda nos espectrais (sozinho, ou o host) empurra e atordoa;
    // a dois, o outro vê a onda (e o host, se fui eu o convidado, empurra)
    const parry = (de: THREE.Vector3) => {
      soltarOnda(agente); somDaProteluz('perfeito'); pausar(LUTA.pausa.decisivo); hud.parry++
      const p = agente.root.position
      if (rede?.con.papel !== 'convidado') f.espectrais?.onda(p, de)
      rede?.con.enviar({ t: 'onda', p: v3(p), q: v3(de) })
    }
    const preso = (sim: boolean) => { const s = est.current; s.j.preso = sim; agente.root.visible = !sim; sombra.visible = !sim; escurecer(sim ? ENGOLIDO.escuro : 0) }
    const f: AgenteNaFase = {
      agente, mundo, aoVoltar: null, ocupaPorta: null, alvos: [], jogadores: [], espectrais: null, itens: null, lamparina: { ergue: 0, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1) },
      pode: () => est.current.j.caido < 0 && !est.current.j.preso,
      ferir: (dano, de, sempre = false) => {
        const s = est.current, j = s.j, E = AGENTE.esquiva.invul
        if (j.caido >= 0 || vida.atual <= 0) return false
        if (!sempre && j.esquiva >= E[0] && j.esquiva <= E[1]) { // a cambalhota escapa
          // no último instante (o golpe pegou o começo da cambalhota): a esquiva perfeita (game/tempo.ts)
          if (j.esquiva <= LUTA.perfeita.janela && s.perfeitaRecarga <= 0) { s.perfeitaRecarga = LUTA.perfeita.recarga; esquivaPerfeita(); hud.perfeita++ }
          return false
        }
        // a Proteluz (o X): só o golpe da frente; no último instante, o parry perfeito; senão, menos dano e o fôlego
        if (!sempre && s.guarda >= 0) {
          const g = Math.atan2(de.x - j.x, de.z - j.z) - j.yaw
          if (Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) < PROTELUZ.frente) {
            if (s.guarda <= PROTELUZ.janela) { parry(de); return false }
            if (j.folego >= PROTELUZ.custo) { j.folego -= PROTELUZ.custo; j.folegoParado = 0; dano *= 1 - PROTELUZ.reduz; somDaProteluz('bloqueio') }
            else { s.guarda = -1; s.quebrada = PROTELUZ.quebra; somDaProteluz('quebrou') } // sem fôlego: a guarda cai
          }
        }
        if (sempre) vida.atual = Math.max(0, vida.atual - dano)
        else if (tomarDano(vida, dano)) { // o tranco vem de onde o golpe veio (no espaço dele: 0 = de frente, π/2 = da esquerda)
          const dx = de.x - j.x, dz = de.z - j.z, sy = Math.sin(j.yaw), cy = Math.cos(j.yaw)
          tranco(agente, Math.atan2(dx * cy - dz * sy, dx * sy + dz * cy))
          pausar(LUTA.pausa.golpe) // o golpe pesa
        } else return false
        if (vida.atual <= 0) s.cair = true
        return true
      },
      engolir: () => preso(true),
      cuspir: (onde, de) => {
        const s = est.current, j = s.j
        if (j.caido >= 0) return // caiu lá dentro: cai onde está
        // sem chão onde ele cuspiu (a beirada da ilha): volta no começo da arena, nunca fora do mapa
        const ok = temChao(mundo, onde.x, onde.z, onde.y), x = ok ? onde.x : s.volta.x, z = ok ? onde.z : s.volta.z
        j.x = x; j.z = z; j.y = chaoEm(mundo, x, z, (ok ? onde.y : s.volta.y) + 0.3) ?? onde.y; j.vx = j.vz = 0
        // cuspido: sai rolando para longe da boca (a cambalhota, invulnerável no começo) e o corpo sente o tranco
        const dx = j.x - de.x, dz = j.z - de.z, l = Math.hypot(dx, dz) || 1
        j.esquiva = 0; j.esquivaDir = [dx / l, dz / l]; j.esquivaRecarga = AGENTE.esquiva.recarga; j.yaw = Math.atan2(dx, dz)
        preso(false); tranco(agente, Math.PI)
      },
      darKit: (n) => ganharKit(vida, n),
      receber: (k, n) => {
        if (k === 'kit') { if (vida.kits >= KITS.max) return false; ganharKit(vida, n); return true }
        return ganharCartuchos(municao, n) > 0
      },
      avisar: (texto) => { const s = est.current; s.msg = texto; s.msgT = 2 },
      curar: (n) => curar(vida, n),
      devorar: (boca, de) => {
        const s = est.current, j = s.j
        if (j.caido >= 0 || s.cine) return
        s.puxa = null; j.puxado = true; j.preso = true
        s.cine = { t: 0, boca, de, x0: j.x, y0: j.y, z0: j.z, lado: 0 }
      },
      puxar: (ate, vel = 0) => { const s = est.current; s.puxa = ate ? { ate, vel } : null; s.j.puxado = !!ate && s.j.caido < 0 },
      lentidao: (quanto, dura) => { const L = est.current.lento; if (quanto >= L.quanto * (L.t / L.dura)) Object.assign(L, { quanto, t: dura, dura }) },
      pontoDeVolta: (x, z, yaw) => { est.current.volta = { x, y: chaoEm(mundo, x, z, 0.3) ?? 0, z, yaw } },
    }
    f.jogadores.push({ nome: rede?.nome ?? 'Matheus', p: agente.root.position, pode: f.pode, ferir: (dano, de, sempre) => f.ferir(dano, de, sempre), puxar: (ate, vel) => f.puxar(ate, vel), devorar: (boca, de) => f.devorar(boca, de), avisar: (t) => f.avisar(t), lamparina: f.lamparina })
    return f
  }, [agente, mundo, sombra, vida, municao, hud, rede])
  const montou = useRef(aoMontar); montou.current = aoMontar
  useEffect(() => { montou.current?.(naFase) }, [naFase])
  // o teste online: as portas que o outro abriu ou fechou, e o que pegou em mim (o host decide: game/entidades)
  useEffect(() => {
    if (!rede) return
    const de = new THREE.Vector3()
    const paraPorta = rede.con.ouvir('porta', (m) => {
      const viva = portas.get(m.id), o = mundo.portas.find((p) => p.id === m.id)
      if (!viva || !o) return
      // ele fechou comigo parado no vão: aqui ela não fecha, e volta a abrir para ele também (não prende ninguém)
      const j = est.current.j
      if (!m.aberta && o.level === andarDe(j.y) && noVao(o, j.x, j.z)) { rede.con.enviar({ t: 'porta', id: m.id, aberta: true, lado: viva.lado }); return }
      viva.aberta = m.aberta; viva.lado = m.lado
      if (m.aberta) mundo.abertas.add(m.id); else mundo.abertas.delete(m.id)
    })
    const paraFerido = rede.con.ouvir('ferido', (m) => { naFase.ferir(m.dano, de.set(...m.de)) })
    // a dois: o agarrão do Manto te segura; o outro te levantou; os dois caíram (o host manda voltar)
    const paraLento = rede.con.ouvir('lento', (m) => naFase.lentidao(m.q, m.dura))
    const paraLevanta = rede.con.ouvir('levanta', () => { if (est.current.j.caido >= 0) est.current.levantado = true })
    const paraVoltar = rede.con.ouvir('voltar', () => { if (est.current.j.caido >= 0) est.current.voltarJa = true }) // (chegou tarde, já em pé: ignora)
    return () => { paraPorta(); paraFerido(); paraLento(); paraLevanta(); paraVoltar() }
  }, [rede, portas, mundo, naFase])
  const ver = useRef<{ exp?: Expressao; mao?: PoseMao }>({})
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.code === 'KeyK') { est.current.cair = true; return } // testar a queda
      if (e.code === 'KeyJ') { est.current.golpe = true; return } // testar um golpe
      if (e.code === 'KeyM') { momento('mae-chegando'); return } // testar um momento de luz
      if (e.code === 'KeyV' && !e.repeat) { // a vista: ombro ou primeira pessoa (fica salva nas configurações)
        const vista = getSettings().vista === 'ombro' ? 'primeira' : 'ombro'
        setSettings({ vista }); est.current.msg = vista === 'ombro' ? 'Vista: ombro' : 'Vista: primeira pessoa'; est.current.msgT = 2
        return
      }
      const n = /^Digit(\d)$/.exec(e.code)?.[1]
      if (n === undefined) return
      const d = Number(n)
      if (d === 0) ver.current = {}
      else if (d <= 6) ver.current.exp = VER_EXP[d - 1]
      else ver.current.mao = VER_MAO[d - 7]
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  // as provas (só no npm run dev): provas.ir(x, z, yaw) leva o agente a um ponto, para fotos sempre do mesmo lugar
  useEffect(() => {
    if (!import.meta.env.DEV) return
    ganchos.ir = (x, z, yaw, pitch = -0.12, andar = 0) => {
      const s = est.current
      s.j = novoJogador(x, chaoEm(mundo, x, z, andar * LEVEL_H + 0.3) ?? andar * LEVEL_H, z, yaw)
      s.camYaw = yaw; s.pitch = pitch; s.pivX = x; s.pivZ = z; s.pivY = s.j.y; s.k = 1
    }
    ganchos.cena = scene; ganchos.gl = gl; ganchos.fase = naFase
    return () => { delete ganchos.ir; delete ganchos.cena; delete ganchos.gl; delete ganchos.fase }
  }, [mundo, scene, gl, naFase])

  // o menu de pausa aberto: a entrada desliga (no online o mundo continua, e o agente fica parado); fechou, liga de novo
  // (vem antes do efeito de baixo: saindo com o menu aberto, este religa e o de baixo desliga por último)
  useEffect(() => {
    if (!pausado) return
    acoes.desligar()
    return () => acoes.ligar(gl.domElement)
  }, [pausado, acoes, gl])

  // o agente na cena, a entrada ligada, o mouse travado com um clique; Esc (ou soltar o mouse) volta ao editor ou, numa
  // fase, abre o menu de pausa
  useEffect(() => {
    const el = gl.domElement
    scene.add(agente.root, sombra, balas.grupo, impactos.grupo, orbes.grupo, luzes.grupo, granadas.malha)
    acoes.ligar(el)
    // no toque não há cursor para travar: joga-se direto, com os controles na tela (input/ControlesToque.tsx)
    const toque = ehToque()
    if (toque) { est.current.travou = true; travRef.current(true) }
    const clique = () => { if (!toque && document.pointerLockElement !== el) { try { const r = el.requestPointerLock() as unknown as Promise<void> | undefined; r?.catch?.(() => {}) } catch { /* sem trava: segue sem olhar com o mouse */ } } }
    const trava = () => {
      const travado = document.pointerLockElement === el
      if (travado) est.current.travou = true
      else if (est.current.travou) esc() // soltou o mouse (Esc): o menu de pausa, ou o fim do teste
      travRef.current(travado)
    }
    // Esc: o menu ou sair; qualquer outra tecla tira o aviso do meio da tela (mesmo sem o mouse travado)
    const tecla = (e: KeyboardEvent) => { if (pausaRef.current.pausado) return; if (e.code === 'Escape') esc(); else travRef.current(true) }
    el.addEventListener('click', clique)
    document.addEventListener('pointerlockchange', trava)
    window.addEventListener('keydown', tecla)
    clique() // tenta travar já (o clique no botão Testar conta como gesto do usuário)
    return () => {
      scene.remove(agente.root, sombra, balas.grupo, impactos.grupo, orbes.grupo, luzes.grupo, granadas.malha)
      descartarLamparina(agente) // a luz dela apaga no editor
      acoes.desligar()
      el.removeEventListener('click', clique)
      document.removeEventListener('pointerlockchange', trava)
      window.removeEventListener('keydown', tecla)
      if (document.pointerLockElement === el) document.exitPointerLock()
      const c = camera as THREE.PerspectiveCamera
      c.fov = 50; c.updateProjectionMatrix() // o campo de visão do editor
      zerarTempo() // nenhuma pausa ou câmera lenta sobra para a próxima fase
    }
  }, [gl, scene, agente, sombra, acoes, camera, balas, impactos, orbes, luzes, granadas, esc])

  const cam = camera as THREE.PerspectiveCamera
  const v = useMemo(() => ({ f: new THREE.Vector3(), r: new THREE.Vector3(), de: new THREE.Vector3(), para: new THREE.Vector3(), alvo: new THREE.Vector3(), vel: new THREE.Vector3(), mao: new THREE.Vector3() }), [])

  useFrame((_, dtBruto) => {
    // o relógio da luta (game/tempo.ts): na pausa do impacto o agente também quase para; na câmera lenta, não
    passoTempo(Math.min(dtBruto, 0.05), !rede)
    const dt = Math.min(dtBruto, 0.05) * escalaAgente(), s = est.current, j = s.j
    s.perfeitaRecarga -= dt
    // olhar
    const [dx, dy] = acoes.olhar(), sens = CAMERA.sens * sensibilidade
    s.camYaw -= dx * sens
    s.pitch = Math.min(CAMERA.pitchMax, Math.max(CAMERA.pitchMin, s.pitch - dy * sens))
    // mirar (o botão direito; atirar sem mirar também levanta a arma) e andar
    // a queda (K, para testar): caído, nada responde; a tela escurece e ele volta em pé no começo (o checkpoint, por enquanto)
    // um golpe (J): de uma direção sorteada; zerou a vida, cai. F: um kit
    passoVida(vida, dt)
    if (s.golpe && j.caido < 0 && tomarDano(vida, 25)) { tranco(agente, Math.random() * Math.PI * 2); pausar(LUTA.pausa.golpe); if (vida.atual <= 0) s.cair = true }
    s.golpe = false
    if (acoes.kit() && j.caido < 0 && usarKit(vida)) somDoKit()
    if (s.cair && j.caido < 0) { j.caido = 0; if (j.preso) { j.preso = false; agente.root.visible = sombra.visible = true } } // cai onde está (até dentro do Devora)
    s.cair = false
    // a gosma: o quanto ele está lento agora (some aos poucos)
    const L = s.lento
    L.t = Math.max(0, L.t - dt); j.lento = L.quanto * (L.t / L.dura)
    const caido = j.caido >= 0
    // a dois: o outro jogador (caído, e quanto falta para levantá-lo)
    const outro = rede ? naFase.jogadores.find((x) => x.p !== agente.root.position) : undefined
    s.dicaDois = null
    if (caido) {
      j.caido += dt
      if (rede) { // a dois: fica no chão até o outro levantar; os dois caídos, o host manda os dois voltarem
        if (j.caido >= QUEDA.escurece && s.escuro !== LEVANTAR.escuro) { s.escuro = LEVANTAR.escuro; escuroRef.current(LEVANTAR.escuro) }
        s.dicaDois = `Caído · ${rede.outro.nome} pode te levantar (segurando E perto de você)`
        if (s.levantado) { // levantou: em pé no lugar, com parte da vida
          s.levantado = false; j.caido = -1; s.escuro = 0; escuroRef.current(0); agente.root.visible = sombra.visible = true
          voltarVida(vida); vida.atual = Math.round(AGENTE.vida * LEVANTAR.vida); vida.invul = LEVANTAR.invul
          return
        }
        const juntos = !!outro?.caido?.()
        s.juntos = juntos ? s.juntos + dt : 0
        if (rede.con.papel === 'host' && s.juntos >= LEVANTAR.juntos) { rede.con.enviar({ t: 'voltar' }); s.voltarJa = true }
      }
      if ((!rede && j.caido >= QUEDA.escurece) && s.escuro < 1) { s.escuro = 1; escuroRef.current(1) }
      if ((!rede && j.caido >= QUEDA.volta) || s.voltarJa) {
        s.voltarJa = false; s.juntos = 0
        const V = s.volta // o ponto de volta (o começo do teste; numa fase, o começo da arena)
        s.j = novoJogador(V.x, chaoEm(mundo, V.x, V.z, V.y + 0.3) ?? V.y, V.z, V.yaw)
        s.camYaw = V.yaw; s.pitch = -0.12; s.pivX = V.x; s.pivZ = V.z; s.pivY = s.j.y
        s.escuro = 0; escuroRef.current(0); s.lento.t = 0; agente.root.visible = sombra.visible = true // (devorado, ele sumiu)
        voltarVida(vida); voltarMunicao(municao) // volta com a vida e a munição cheias (e os kits e os cartuchos do começo)
        naFase.aoVoltar?.()
        return // o próximo quadro começa em pé, no lugar novo
      }
    }
    // a dois: perto do outro caído, segurar E o levanta
    if (rede && !caido && outro?.caido?.() && Math.hypot(outro.p.x - j.x, outro.p.z - j.z) < LEVANTAR.perto && Math.abs(outro.p.y - j.y) < 1) {
      if (acoes.segurarInteragir()) {
        s.levanta += dt
        s.dicaDois = `Levantando ${rede.outro.nome}… ${Math.min(100, Math.round((s.levanta / LEVANTAR.tempo) * 100))}%`
        if (s.levanta >= LEVANTAR.tempo) { rede.con.enviar({ t: 'levanta' }); s.levanta = 0 }
      } else { s.levanta = 0; s.dicaDois = `Segure E · levantar ${rede.outro.nome}` }
    } else s.levanta = 0
    // a Proteluz (o X segurado; empunhada, também o botão direito): a guarda (não na cambalhota; caída sem fôlego, só volta
    // depois de um tempo)
    s.quebrada -= dt
    const defende = (acoes.defender() || (s.magia && acoes.mirar())) && !caido && !j.preso && j.esquiva < 0 && s.quebrada <= 0
    s.guarda = defende ? (s.guarda < 0 ? 0 : s.guarda + dt) : -1
    const quer = !caido && !j.preso && !defende && (acoes.mirar() || acoes.atirar()) && !!agente.arma
    const clicou = acoes.clicou(), recarrega = acoes.recarregar()
    // o tiro carregado (a Proteluz na mão, o esquerdo segurado): a luz junta na mão; soltou depois do mínimo, sai a bola
    // (no fim do quadro, da mão já posta); na carga cheia, sai sozinha (e, segurando ainda, começa a carregar a próxima).
    // Gasta ao sair; sem energia não começa. Defender, esquivar e cair cortam
    const podeCarregar = s.magia && !caido && !j.preso && !defende && j.esquiva < 0
    if (podeCarregar && acoes.atirar()) {
      if (s.carga < 0) {
        if (municao.espectral >= LUZ.custo) { s.carga = 0; somDaLuz('carga') }
        else if (clicou) { s.msg = 'Sem energia espectral.'; s.msgT = 1.8 }
      } else {
        const antes = s.carga; s.carga += dt
        if (antes < LUZ.minimo && s.carga >= LUZ.minimo) somDaLuz('pronta')
        if (s.carga >= LUZ.maximo) { s.lancar = 1; s.carga = -1 } // cheia: sai sozinha (segurando, a próxima começa no quadro seguinte)
      }
    } else if (s.carga >= 0) { s.lancar = podeCarregar ? forcaDaCarga(s.carga) : -1; s.carga = -1 }
    const carregando = s.carga >= 0, naMira = quer || carregando // carregando, a mira aparece e a câmera fecha
    j.mira = naMira || defende // defendendo, anda devagar e vira para onde a câmera olha, como mirando
    passoJogador(j, acoes, s.camYaw, mundo, dt)
    const primeira = ehToque() || getSettings().vista === 'primeira' // no toque, sempre nos olhos (13/dez, por enquanto)
    if (primeira && j.esquiva < 0 && !caido) j.yaw = s.camYaw // em primeira pessoa o corpo olha para onde a câmera olha
    // agarrado pela Mãe: arrastado pelas pernas até ela, sempre virado para ela (caiu: ela larga)
    if (caido) { s.puxa = null; j.puxado = false }
    // devorado (a Mãe): puxado do chão para a boca dela, virado para ela; entra no escuro, a tela fecha e ele cai
    if (s.cine && !caido) {
      const C = s.cine, D = DEVORADO, kp = Math.max(0, Math.min(1, (C.t += dt, (C.t - D.puxa[0]) / (D.puxa[1] - D.puxa[0])))), k = kp * kp * (3 - 2 * kp)
      j.x = C.x0 + (C.boca.x - C.x0) * k; j.z = C.z0 + (C.boca.z - C.z0) * k; j.y = C.y0 + (C.boca.y - 0.55 - C.y0) * k; j.vx = j.vz = 0
      j.yaw = Math.atan2(C.de.x - j.x, C.de.z - j.z)
      if (C.t >= D.some && agente.root.visible) agente.root.visible = sombra.visible = false
      if (C.t >= D.preto && s.escuro < 1) { s.escuro = 1; escuroRef.current(1) }
      if (C.t >= D.fim) { // acabou: cai (escondido, no escuro) onde estava, e volta no ponto de volta
        j.x = C.x0; j.z = C.z0; j.y = C.y0; s.cine = null; j.preso = j.puxado = false; vida.atual = 0; s.cair = true
      }
    }
    else if (s.puxa) {
      const dx = s.puxa.ate.x - j.x, dz = s.puxa.ate.z - j.z, l = Math.hypot(dx, dz) || 1, anda = Math.min(s.puxa.vel * dt, l)
      j.x += (dx / l) * anda; j.z += (dz / l) * anda; j.y = chaoEm(mundo, j.x, j.z, j.y + 0.3) ?? j.y; j.vx = j.vz = 0
      j.yaw = Math.atan2(dx, dz)
    }
    // as portas: a mais perto na frente (do corpo ou da câmera); E abre, fecha ou diz por que não
    animarPortas(portas, dt, mundo)
    const porta = portaPerto(mundo, j.x, j.y, j.z, [j.yaw, s.camYaw])
    const item = caido || j.preso ? null : naFase.itens?.noAlcance(j.x, j.y, j.z) ?? null // o item no alto (em cima de uma mesa): o E pega antes da porta
    // as armas: a principal (na mão) e a secundária. O Q alterna as duas; a roda de armas (a rodinha do mouse) põe a escolhida na mão e
    // a que estava na mão vira a secundária; a fatia do kit cura (como o F). A Proteluz é uma troca temporária: a mão fica
    // livre para conjurar e o par fica guardado (o Q vira a granada de luz, na próxima etapa); escolher uma arma na roda
    // volta o par de antes
    // (trocar corta a recarga: municao.ts, com a outra arma na mão)
    if (caido) acoes.fecharRoda(false)
    const naRoda = NA_RODA[acoes.escolhaDaRoda()]
    const empunhar = (nova: Arma) => {
      if (s.magia) { s.magia = false; pegarArma(agente, s.principal) } // larga a Proteluz: volta a principal guardada
      if (nova === agente.arma) return; if (agente.arma) s.secundaria = agente.arma; pegarArma(agente, nova)
    }
    const q = !caido && acoes.trocarArma()
    if (q && !s.magia) empunhar(s.secundaria)
    // com a Proteluz na mão, o Q joga a granada de luz (gasta na hora; ela sai da mão no meio do gesto, no fim do quadro)
    s.recargaGranada -= dt
    if (q && s.magia && !j.preso && j.esquiva < 0 && s.jogar < 0 && s.recargaGranada <= 0) {
      if (municao.espectral >= GRANADA.custo) {
        municao.espectral -= GRANADA.custo; s.jogar = GRANADA.solta; s.recargaGranada = GRANADA.recarga; s.carga = -1
        arremessar(agente); somDaLuz('granada')
      } else { s.msg = `Energia espectral insuficiente (a granada precisa de ${GRANADA.custo}).`; s.msgT = 1.8 }
    }
    if (!caido && naRoda === 'proteluz' && !s.magia) { s.magia = true; if (agente.arma) s.principal = agente.arma; pegarArma(agente, null) }
    if (!caido && naRoda === 'kit') { if (usarKit(vida)) somDoKit(); else { s.msg = vida.kits <= 0 ? 'Sem kits.' : 'A vida está cheia.'; s.msgT = 1.8 } }
    else if (!caido && naRoda && naRoda !== 'kit' && naRoda !== 'proteluz') empunhar(naRoda)
    // (a mão esquerda vai à maçaneta: também na trancada, ele tenta)
    const interage = acoes.interagir()
    if (interage && item) naFase.itens?.pegar(item.id)
    else if (interage && porta && !caido) {
      const antes = portas.get(porta.id)?.aberta
      // (a Mãe no vão: não fecha em cima dela)
      const msg = antes && naFase.ocupaPorta?.(porta) ? null : usarPorta(mundo, portas, porta, j.x, j.z); if (msg) { s.msg = msg; s.msgT = 2.5 }
      const viva = portas.get(porta.id) // abriu ou fechou: o outro jogador vê
      if (rede && viva && viva.aberta !== antes) rede.con.enviar({ t: 'porta', id: porta.id, aberta: viva.aberta, lado: viva.lado })
      s.abrir.t = 0; s.abrir.ponto.set(...macanetaDe(porta, j.x, j.z))
    }
    if (s.abrir.t >= 0 && (s.abrir.t += dt) > DURA_ALCANCE) s.abrir.t = -1
    acoes.fimDoQuadro()
    s.msgT -= dt
    const dica = s.msgT > 0 ? s.msg : s.dicaDois ?? item?.dica ?? (porta ? dicaDaPorta(porta, portas) : null)
    if (dica !== s.dica) { s.dica = dica; dicaRef.current(dica) }
    agente.root.position.set(j.x, j.y, j.z)
    sombra.position.set(j.x, j.y + 0.03, j.z) // o círculo escuro nos pés
    if (quadro.current++ % 4 === 0) { const p: [number, number, number] = [j.x, j.y + 1, j.z]; assa(p, null, p, andarDe(j.y), luzAgente); limitarLampadas(luzAgente); iluminarObjeto(agente.root, luzAgente) }
    agente.root.rotation.y = j.yaw
    // a arma aponta para o ponto que a câmera mira (de onde a câmera estava no quadro anterior: ela anda depois)
    v.f.set(Math.sin(s.camYaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.camYaw) * Math.cos(s.pitch))
    pontoMirado(mundo, naFase.alvos, cam.position, v.f, v.alvo, CAMERA.alcanceMira) // o que está embaixo da mira (a bala vai para lá)
    // a velocidade no espaço do agente (x para a esquerda dele, z para a frente): mirando, ele anda de lado e de costas
    const vl = Math.hypot(j.vx, j.vz) > 1e-3 ? j.velocidade / Math.hypot(j.vx, j.vz) : 0
    const mover: [number, number] = [(j.vx * Math.cos(j.yaw) - j.vz * Math.sin(j.yaw)) * vl, (j.vx * Math.sin(j.yaw) + j.vz * Math.cos(j.yaw)) * vl]
    // a munição: R recarrega a escopeta, atirar vazia também; um clique novo com bala corta a recarga (segurando o
    // gatilho, ela continua); esquivar e cair cortam
    const atira = acoes.atirar() && j.esquiva < 0 && !caido && !j.preso && !defende
    if (agente.arma === 'escopeta' && !caido && (recarrega || (atira && municao.balas === 0))) {
      if (!recarregar(municao) && municao.reserva <= 0 && municao.balas < MUNICAO.escopeta.balas && (recarrega || clicou)) { s.msg = 'Sem cartuchos de Demantino.'; s.msgT = 1.8 }
    }
    else if (agente.arma === 'escopeta' && atira && clicou && municao.balas > 0) cortarRecarga(municao)
    passoMunicao(municao, agente.arma, j.esquiva < 0 && !caido, dt)
    const ea = { mover, velocidade: j.velocidade, corrida: j.corrida, esquiva: j.esquiva >= 0 ? Math.min(1, j.esquiva / 0.5) : -1, expressao: ver.current.exp, mao: ver.current.mao, mira: { quer, alvo: v.alvo }, queda: caido ? j.caido : undefined, puxado: j.puxado, ferido: machucado(vida), municao, alcanca: s.abrir.t >= 0 ? s.abrir : undefined, lamparina: !caido && !j.preso && acoes.lamparina(), guarda: defende, conjura: s.magia && !caido && !j.preso, carga: carregando ? Math.min(1, s.carga / LUZ.maximo) : -1, primeira: s.fora < 0.5 }
    animarAgente(agente, ea, dt)
    // o teste online: a minha pose para o outro, 20 vezes por segundo
    if (rede && (s.envio += dt) >= 1 / RITMO.pose) {
      s.envio = Math.min(s.envio - 1 / RITMO.pose, 1 / RITMO.pose) // guarda o resto (a 60 quadros, 20 por segundo certinhos)
      rede.con.enviar({ t: 'pose', p: [r2(j.x), r2(j.y), r2(j.z)], yaw: r2(j.yaw), vel: r2(j.velocidade), cor: r2(j.corrida), esq: r2(ea.esquiva), mov: [r2(mover[0]), r2(mover[1])],
        mira: quer ? 1 : 0, alvo: v3(v.alvo), queda: caido ? r2(j.caido) : -1, fer: ea.ferido ? 1 : 0, arma: agente.arma,
        lamp: ea.lamparina ? 1 : 0, alc: s.abrir.t >= 0 ? [...v3(s.abrir.ponto), r2(s.abrir.t)] : null, def: defende ? 1 : 0, luz: s.magia ? 1 : 0, car: r2(ea.carga) })
    }
    if (agente.arma === 'besta' && atira && clicou && !temTiro(municao, 'besta')) { s.msg = 'Sem munição espectral.'; s.msgT = 1.8 }
    if (gatilho(agente, atira && temTiro(municao, agente.arma), dt)) {
      gastar(municao, agente.arma)
      // a bala sai do cano (onde o clarão está) para o ponto que a câmera mira
      const clarao = grupoDaArma(agente)?.userData.clarao as THREE.Object3D | undefined
      if (clarao && agente.arma) { agente.root.updateMatrixWorld(true); atirar(balas, agente.arma, clarao.getWorldPosition(v.de), v.alvo); rede?.con.enviar({ t: 'tiro', arma: agente.arma, de: v3(v.de), para: v3(v.alvo) }) }
    }
    // o tiro carregado saiu: a bola sai da palma direita para o ponto mirado
    if (s.lancar >= 0 && s.magia && !caido && !j.preso && municao.espectral >= LUZ.custo) { // (largou a Proteluz ou caiu no mesmo quadro: não sai)
      municao.espectral -= LUZ.custo
      agente.root.updateMatrixWorld(true); agente.arms[0].hd.localToWorld(v.de.set(0, -0.07, 0.06))
      lancarLuz(luzes, v.de, v.alvo, s.lancar); soltarLuz(agente); somDaLuz('solta')
      rede?.con.enviar({ t: 'luz', de: v3(v.de), para: v3(v.alvo), k: r2(s.lancar) })
    }
    s.lancar = -1
    // a granada sai da mão (o braço já no meio do arremesso); largou a Proteluz, caiu ou foi engolido no gesto: não sai, e a
    // energia volta
    if (s.jogar >= 0 && (!s.magia || caido || j.preso)) { s.jogar = -1; municao.espectral = Math.min(MUNICAO.espectral.max, municao.espectral + GRANADA.custo) }
    if (s.jogar >= 0 && (s.jogar -= dt) <= 0) {
      s.jogar = -1
      agente.root.updateMatrixWorld(true); agente.arms[0].hd.localToWorld(v.de.set(0, -0.07, 0.06))
      const g = jogarGranada(granadas, v.de, v.alvo)
      rede?.con.enviar({ t: 'granada', de: v3(v.de), v: v3(g.v), id: g.id })
    }
    passoGranadas(granadas, dt, mundo, naFase.alvos, luzes, impactos, somDoQuique, (p, id, pegou, decidiu) => {
      somDaGranada(p); tremerDe(p, TREMOR.medio, 0.35)
      rede?.con.enviar({ t: 'estoura', id, p: v3(p) })
      if (pegou > 0) { hud.acerto++; if (decidiu) hud.decisivo = hud.acerto }
      pausar(decidiu ? LUTA.pausa.decisivo : LUTA.pausa.escopeta)
    })
    passoLuzes(luzes, dt, mundo, naFase.alvos, impactos, (p, acertou, pegou, decidiu) => {
      somDaExplosao(p)
      if (acertou) { soltarOrbe(orbes, p, chaoEm(mundo, p.x, p.z, p.y + 0.3) ?? j.y); rede?.con.enviar({ t: 'luzBate', p: v3(p) }) } // (lá ela não vê o inimigo: explode onde explodiu aqui)
      if (pegou > 0) { hud.acerto++; if (decidiu) hud.decisivo = hud.acerto }
      pausar(decidiu ? LUTA.pausa.decisivo : LUTA.pausa.escopeta) // a explosão pesa
    })
    passoBalas(balas, dt, mundo, naFase.alvos, impactos, (p, arma, alvo, decidiu) => {
      somDaBala(p, arma, alvo, quadro.current)
      if (!alvo) return
      soltarOrbe(orbes, p, chaoEm(mundo, p.x, p.z, p.y + 0.3) ?? j.y) // cada acerto num inimigo solta uma orbe de energia
      // a mira marca o acerto (mais forte se estourou ou deixou fraco); o tiro forte pesa (a pausa no impacto)
      hud.acerto++; if (decidiu) hud.decisivo = hud.acerto
      if (decidiu) pausar(LUTA.pausa.decisivo); else if (arma === 'escopeta') pausar(LUTA.pausa.escopeta)
    })
    // as orbes: perto dele, voam até o peito e viram munição espectral (caído, não pega)
    const absorveu = passoOrbes(orbes, dt, caido ? null : v.de.set(j.x, j.y + 1.1, j.z))
    if (absorveu > 0) { ganharEspectral(municao, absorveu); const S = som(); if (S) absorveOrbe(S, S.ctx.currentTime + 0.01, S.saida) }
    // os sons dele e das armas, no momento da animação (o chão: o submundo é pedra; o resto, por enquanto, madeira)
    ouvirAgente(agente, ea, semChao ? 'pedra' : 'madeira')
    passoImpactos(impactos, dt)
    passoGolpes(dt) // o brilho de quem levou golpe (o agente e os demônios da fase) apaga
    ouvinte(cam) // o ouvido do som 3D é a câmera (sem isto ele fica na origem do mapa e os demônios longe dela somem)
    // a lamparina para quem conduz a fase (o feixe afasta o Mestre: game/entidades)
    const Lp = agente.lamparina
    if (Lp) { naFase.lamparina.ergue = Lp.ergue; naFase.lamparina.pos.copy(Lp.pos); naFase.lamparina.dir.copy(Lp.dir) }
    if (naMira !== s.mirando) { s.mirando = naMira; miraRef.current(naMira) }
    // o HUD: o que ele mostra (ele só mexe na tela no que mudou)
    hud.vida = vida.atual / AGENTE.vida; hud.folego = s.j.folego / AGENTE.folego; hud.folegoTravado = s.j.folegoTravado
    hud.kits = vida.kits; hud.novoKit = vida.novoKit; hud.arma = s.magia ? 'proteluz' : agente.arma; hud.secundaria = s.magia ? 'granada' : s.secundaria
    if (acoes.rodaAberta() && !hud.roda) somDaRoda()
    hud.roda = acoes.rodaAberta(); hud.aponta = acoes.rodaAponta(); hud.ponteiro = acoes.rodaPonteiro()
    hud.calor = municao.calor; hud.travada = municao.travada; hud.balas = municao.balas; hud.reserva = municao.reserva; hud.recarregando = municao.recarga >= 0
    hud.espectral = municao.espectral; hud.carga = ea.carga; hud.mira = naMira
    // explorando, o HUD some: volta ao mirar, atirar, recarregar, cair, machucado, e quando a vida, os kits ou a arma mudam
    const V = s.viu
    if (naMira || defende || hud.roda || caido || municao.recarga >= 0 || machucado(vida) || vida.atual !== V.vida || vida.kits !== V.kits || hud.arma !== V.arma || hud.perfeita !== V.perfeita || hud.parry !== V.parry) s.hudT = HUD_FICA
    else s.hudT -= dt
    V.vida = vida.atual; V.kits = vida.kits; V.arma = hud.arma; V.perfeita = hud.perfeita; V.parry = hud.parry
    hud.calmo = s.hudT <= 0
    hudRef.current(hud)

    // a câmera por cima do ombro direito: o braço encolhe na hora ao bater e estica devagar
    s.altura = amortece(s.altura, j.esquiva >= 0 ? CAMERA.alturaEsquiva : CAMERA.altura, 7, dt)
    s.pivX = amortece(s.pivX, j.x, 16, dt); s.pivZ = amortece(s.pivZ, j.z, 16, dt); s.pivY = amortece(s.pivY, j.y, 12, dt)
    const cp = Math.cos(s.pitch)
    v.f.set(Math.sin(s.camYaw) * cp, Math.sin(s.pitch), Math.cos(s.camYaw) * cp)
    v.r.set(-Math.cos(s.camYaw), 0, Math.sin(s.camYaw))
    // mirando, a câmera chega mais perto, mais de lado e fecha
    s.mira = amortece(s.mira, naMira ? 1 : 0, CAMERA.mira.entra, dt)
    const M = CAMERA.mira, mk = s.mira, B = CAMERA, P = PRIMEIRA, lado = B.lado + (M.lado - B.lado) * mk
    const by = s.pivY + s.altura
    v.de.set(s.pivX, by, s.pivZ).addScaledVector(v.r, lado * 0.45)
    v.para.set(s.pivX, by, s.pivZ).addScaledVector(v.r, lado).addScaledVector(v.f, -(B.atras + (M.atras - B.atras) * mk))
    v.para.y += B.acima + (M.acima - B.acima) * mk
    const k = alcanceCamera(mundo, v.de, v.para)
    s.k = k < s.k ? k : amortece(s.k, k, 3.2, dt)
    cam.position.lerpVectors(v.de, v.para, Math.max(0.1, s.k - 0.03))
    // a primeira pessoa: nos olhos, um pouco à frente do corpo (sem o atraso do pivô: o corpo não sai do lugar na tela). Na
    // cambalhota, caído ou engolido, a câmera sai sozinha para o ombro (o corpo aparece) e volta quando a ação acaba
    const fora = !primeira || j.esquiva >= 0 || caido || j.preso || !!s.cine
    s.fora = amortece(s.fora, fora ? 1 : 0, fora ? P.sai : P.volta, dt)
    if (s.fora < 0.999) cam.position.lerp(v.vel.set(j.x + Math.sin(s.camYaw) * P.frente, s.pivY + P.olhos, j.z + Math.cos(s.camYaw) * P.frente), 1 - s.fora)
    agente.head.scale.setScalar(s.fora < 0.2 ? 0.001 : 1) // de dentro, a cabeça some (não fica na frente da câmera)
    // não atravessa o chão nem o teto do andar
    const teto = tetoEm(mundo, cam.position.x, cam.position.z, j.y)
    cam.position.y = Math.max(j.y + 0.25, teto !== null ? Math.min(cam.position.y, teto - 0.2) : cam.position.y)
    cam.lookAt(cam.position.x + v.f.x, cam.position.y + v.f.y, cam.position.z + v.f.z)
    // devorado: a câmera sai para o lado da linha entre ele e a Mãe, mostrando os dois (o lado com mais espaço, escolhido uma vez)
    s.cineK = amortece(s.cineK, s.cine ? 1 : 0, DEVORADO.entra, dt)
    if (s.cine && s.cineK > 0.001) {
      const C = s.cine, D = DEVORADO, dx = C.de.x - j.x, dz = C.de.z - j.z, l = Math.hypot(dx, dz) || 1
      v.de.set((C.de.x + C.x0) / 2, C.y0 + D.olha, (C.de.z + C.z0) / 2)
      const ponto = (lado: number) => v.para.set(v.de.x + (-dz / l) * D.lado * lado, v.de.y + D.alto, v.de.z + (dx / l) * D.lado * lado)
      if (!C.lado) { const a = alcanceCamera(mundo, v.de, ponto(1)), b = alcanceCamera(mundo, v.de, ponto(-1)); C.lado = a >= b ? 1 : -1 }
      const k = alcanceCamera(mundo, v.de, ponto(C.lado))
      v.para.lerpVectors(v.de, v.para, Math.max(0.25, k - 0.05))
      cam.position.lerp(v.para, s.cineK)
      v.vel.set(cam.position.x + v.f.x, cam.position.y + v.f.y, cam.position.z + v.f.z).lerp(v.de, s.cineK)
      cam.lookAt(v.vel)
    }
    aplicarTremor(cam, dt) // o tremor da tela (o Devora entrando e saindo do chão, a investida...)
    const fovFora = B.fov + (M.fov - B.fov) * mk, fovDentro = P.fov + (P.fovMira - P.fov) * mk
    const fov = fovDentro + (fovFora - fovDentro) * s.fora + CAMERA.fovCorrendo * j.corrida + (DEVORADO.fov - fovFora) * s.cineK
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix() }
  })

  // a luz do jogo: a do lugar onde o agente está (as lâmpadas e o luar das janelas são do mapa); e as entidades que o
  // mapa pôs (a aba Entidades do criador): ganham vida aqui, com o controle do agente
  return <>
    {!semLuz && <Iluminacao ambiente={ambiente} areas={areas} em={agente.root.position} />}
    <Entidades chunks={listaDeBlocos} fase={naFase} rede={rede?.con} portas={portas} />
    <Entulhos chunks={listaDeBlocos} fase={naFase} rede={rede?.con} assa={assa} />
    <Rachadas chunks={listaDeBlocos} fase={naFase} rede={rede?.con} portas={portas} />
    <Quebraveis chunks={listaDeBlocos} fase={naFase} rede={rede?.con} assa={assa} />
    <Itens fase={naFase} rede={rede?.con} />
    {!rede || rede.con.papel === 'host' ? <Espectrais chunks={listaDeBlocos} fase={naFase} rede={rede} /> : <EspectraisCopia fase={naFase} rede={rede} />}
    {rede ? <Remoto con={rede.con} modelo={rede.outro.modelo} nome={rede.outro.nome} fase={naFase} assa={assa} /> : <Boneco fase={naFase} assa={assa} />}
  </>
}

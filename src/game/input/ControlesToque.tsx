// Os controles de toque (13/dez): só nos aparelhos de toque (ehToque, input/acoes.ts). Cada um escreve nas ações ligadas
// agora (acoesAtivas), como a tecla dele faria; o jogo não sabe de onde veio.
//   metade esquerda: o joystick aparece onde o dedo encosta (levado até a borda, corre)
//   metade direita: arrastar gira a câmera
//   os botões (ícones), no alcance do polegar direito: atirar (segurado, mira e atira), esquivar, recarregar, a lamparina, defender
//   (a Proteluz) e a arma (um toque troca a principal pela secundária; segurado, abre a roda e o dedo escolhe)
//   os que só aparecem quando servem: usar (perto de uma porta: a dica do Testar) e o kit (com a vida baixa e kit na bolsa)
//   a pausa, no canto de cima
// O primeiro toque põe a página em tela cheia, deitada (onde o navegador deixa).
import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent as PE, type ReactNode } from 'react'
import { acoesAtivas } from './acoes'
import type { EstadoHud } from '../hud/Hud'
import './toque.css'

// o raio do joystick (px); a partir de quanto dele corre; o ganho do dedo sobre o pixel do mouse (olhar); s segurando o
// botão da arma para abrir a roda; a vida abaixo da qual o kit aparece
const TOQUE = { raio: 56, corre: 0.9, olhar: 1.3, segurar: 0.3, kitVida: 0.6 }

function telaCheia() {
  const d = document.documentElement
  if (document.fullscreenElement || !d.requestFullscreen) return
  d.requestFullscreen().then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {})
}

// o dedo fica com quem ele apertou, mesmo saindo dela (sem um ponteiro de verdade, como num teste, segue sem prender)
function prender(e: PE) { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* sem prender */ } }

// os ícones dos botões (24 × 24, o traço na cor do texto): a mira, a esquiva (a volta com a seta), a recarga (as setas em
// roda), a lamparina, o escudo da defesa, a troca de arma (as setas para os dois lados), a porta (usar), a cruz do kit, a pausa
const ICONES: Record<string, ReactNode> = {
  atirar: <><circle cx="12" cy="12" r="7" /><path d="M12 2v5M12 17v5M2 12h5M17 12h5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>,
  esquivar: <><path d="M5 15a7 7 0 1 1 7 5" /><path d="M5 10v5h5" /></>,
  recarregar: <><path d="M19 12a7 7 0 0 1-12 5M5 12a7 7 0 0 1 12-5" /><path d="M17 3v4h-4M7 21v-4h4" /></>,
  lamparina: <><path d="M9 4h6M12 2v2M7 7h10l-1 12H8L7 7zM6 21h12" /><path d="M12 11c1.5 1.5 1.5 3 0 4.5-1.5-1.5-1.5-3 0-4.5z" fill="currentColor" /></>,
  defender: <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z" />,
  arma: <><path d="M4 8h14M14 4l4 4-4 4" /><path d="M20 16H6M10 12l-4 4 4 4" /></>,
  usar: <><path d="M6 21V3h12v18M3 21h18" /><circle cx="15" cy="12" r="1" fill="currentColor" /></>,
  kit: <><rect x="4" y="6" width="16" height="14" rx="2" /><path d="M9 6V4h6v2M12 10v6M9 13h6" /></>,
  pausa: <path d="M9 6v12M15 6v12" />,
}
const Icone = ({ nome }: { nome: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONES[nome]}</svg>
)

/** Um botão: apertar e soltar (o dedo pode sair dele sem soltar). */
function Botao({ classe, nome, abaixo, solta, move }: { classe: string; nome: string; abaixo: () => void; solta: () => void; move?: (dx: number, dy: number) => void }) {
  const [on, setOn] = useState(false), ult = useRef<[number, number] | null>(null)
  const fim = (e: PE) => { if (!ult.current) return; e.stopPropagation(); ult.current = null; setOn(false); solta() }
  return (
    <div className={`toque-bt ${classe}${on ? ' on' : ''}`} role="button" aria-label={nome}
      onPointerDown={(e) => { e.stopPropagation(); prender(e); ult.current = [e.clientX, e.clientY]; setOn(true); abaixo() }}
      onPointerMove={(e) => { const u = ult.current; if (!u || !move) return; move(e.clientX - u[0], e.clientY - u[1]); ult.current = [e.clientX, e.clientY] }}
      onPointerUp={fim} onPointerCancel={fim}><Icone nome={classe} /></div>
  )
}

/** painel: recebe o estado do HUD (o kit aparece com a vida baixa); usar: há o que usar perto (a dica do Testar). */
export function ControlesToque({ painel, usar }: { painel: MutableRefObject<((e: EstadoHud) => void) | null>; usar: boolean }) {
  const [kit, setKit] = useState(false), kitRef = useRef(false)
  useEffect(() => {
    painel.current = (e) => { const k = e.kits > 0 && e.vida < TOQUE.kitVida; if (k !== kitRef.current) { kitRef.current = k; setKit(k) } }
    return () => { painel.current = null }
  }, [painel])

  // o joystick: onde o dedo encostou e o dedo dele
  const joy = useRef<HTMLDivElement>(null), pino = useRef<HTMLDivElement>(null), dedo = useRef<{ id: number; x: number; y: number } | null>(null)
  const mover = (e: PE) => {
    const d = dedo.current
    if (!d || d.id !== e.pointerId) return
    let dx = e.clientX - d.x, dy = e.clientY - d.y
    const L = Math.hypot(dx, dy)
    if (L > TOQUE.raio) { dx *= TOQUE.raio / L; dy *= TOQUE.raio / L }
    const corre = L >= TOQUE.raio * TOQUE.corre
    pino.current!.style.transform = `translate(${dx}px, ${dy}px)`
    joy.current!.classList.toggle('corre', corre)
    acoesAtivas()?.toqueMover(dx / TOQUE.raio, -dy / TOQUE.raio, corre)
  }
  const soltarJoy = (e: PE) => {
    if (dedo.current?.id !== e.pointerId) return
    dedo.current = null; joy.current!.classList.remove('on', 'corre'); pino.current!.style.transform = ''
    acoesAtivas()?.toqueMover(0, 0, false)
  }
  // o olhar: o último ponto de cada dedo na metade direita
  const olhando = useRef(new Map<number, [number, number]>())
  const soltarOlhar = (e: PE) => { olhando.current.delete(e.pointerId) }
  // o botão da arma: um toque troca; segurado, a roda (o dedo aponta a fatia e solta)
  const arma = useRef<{ t: number; roda: boolean }>({ t: 0, roda: false })
  const tecla = (code: string) => ({ abaixo: () => acoesAtivas()?.toqueTecla(code, true), solta: () => acoesAtivas()?.toqueTecla(code, false) })

  return (
    <div className="toque" onPointerDownCapture={telaCheia} onContextMenu={(e) => e.preventDefault()}>
      <div className="toque-esq"
        onPointerDown={(e) => {
          if (dedo.current) return
          prender(e)
          dedo.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
          const r = e.currentTarget.getBoundingClientRect()
          joy.current!.style.left = `${e.clientX - r.left}px`; joy.current!.style.top = `${e.clientY - r.top}px`
          joy.current!.classList.add('on')
        }}
        onPointerMove={mover} onPointerUp={soltarJoy} onPointerCancel={soltarJoy}>
        <div className="toque-joy" ref={joy}><div className="toque-pino" ref={pino} /></div>
      </div>
      <div className="toque-dir"
        onPointerDown={(e) => { prender(e); olhando.current.set(e.pointerId, [e.clientX, e.clientY]) }}
        onPointerMove={(e) => {
          const u = olhando.current.get(e.pointerId)
          if (!u) return
          acoesAtivas()?.toqueOlhar((e.clientX - u[0]) * TOQUE.olhar, (e.clientY - u[1]) * TOQUE.olhar)
          olhando.current.set(e.pointerId, [e.clientX, e.clientY])
        }}
        onPointerUp={soltarOlhar} onPointerCancel={soltarOlhar} />
      <Botao classe="atirar" abaixo={() => acoesAtivas()?.toqueAtirar(true)} solta={() => acoesAtivas()?.toqueAtirar(false)}
        move={(dx, dy) => acoesAtivas()?.toqueOlhar(dx * TOQUE.olhar, dy * TOQUE.olhar)} nome="Atirar" />
      <Botao classe="esquivar" nome="Esquivar" {...tecla('Space')} />
      <Botao classe="recarregar" nome="Recarregar" {...tecla('KeyR')} />
      <Botao classe="lamparina" nome="A lamparina" {...tecla('KeyC')} />
      <Botao classe="defender" nome="Defender" {...tecla('KeyX')} />
      <Botao classe="arma"
        abaixo={() => { arma.current = { t: window.setTimeout(() => { arma.current.roda = true; acoesAtivas()?.toqueTecla('Tab', true) }, TOQUE.segurar * 1000), roda: false } }}
        solta={() => {
          clearTimeout(arma.current.t)
          const a = acoesAtivas()
          if (arma.current.roda) a?.toqueTecla('Tab', false)
          else { a?.toqueTecla('KeyQ', true); a?.toqueTecla('KeyQ', false) }
        }}
        move={(dx, dy) => { if (arma.current.roda) acoesAtivas()?.toqueOlhar(dx, dy) }} nome="Trocar de arma" />
      {usar && <Botao classe="usar" nome="Usar" {...tecla('KeyE')} />}
      {kit && <Botao classe="kit" nome="Kit médico" {...tecla('KeyF')} />}
      {/* a pausa: o Esc do teclado (o Testar abre o menu, ou sai do passeio) */}
      <Botao classe="pausa" nome="Pausa" abaixo={() => {}} solta={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }))} />
    </div>
  )
}

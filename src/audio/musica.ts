// A trilha: uma faixa por vez, em laço, chamada por NOME (os arquivos ficam em public/musica/<nome>.mp3).
// O volume é o geral × o da música (as configurações), um pouco abaixo dos efeitos (NIVEL). O navegador só deixa tocar depois do primeiro clique ou tecla:
// até lá a faixa fica esperando e começa sozinha na primeira interação. Trocar de faixa faz um fade curto, e a que sai
// sempre para: cada faixa tem a rampa dela (com uma só, a rampa da nova cancelava a da velha, que ficava tocando junto).
import { useEffect } from 'react'
import { getSettings, useSettings } from '../settings/settings'

// devorador: "O devorador de almas", a luta do chefe da Demo · Intro; batalha: as hordas (a do laboratório);
// perseguicao-gralhas: quando as Gralhas (com o Mestre) caçam o agente (game/entidades); a da Mãe é sintetizada
// (audio/terror.ts, 10/dez): perseguicao-mae e tensao ficaram sem tocar; capitulo-0 a 2: as dos capítulos (18/nov; ainda não tocam em lugar nenhum);
// ambiente-mestre: o ambiente do cemitério do Mestre (11/dez), por enquanto só no protótipo visual
export type Faixa = 'menu' | 'devorador' | 'batalha' | 'perseguicao-mae' | 'perseguicao-gralhas' | 'tensao' | 'capitulo-0' | 'capitulo-1' | 'capitulo-2' | 'ambiente-mestre'

let audio: HTMLAudioElement | null = null
let atual: Faixa | null = null
const fades = new WeakMap<HTMLAudioElement, number>() // a rampa de cada faixa
const saindo = new Set<HTMLAudioElement>() // as que estão sumindo (param no fim da rampa)

// a música fica um pouco abaixo dos efeitos (13/nov: ela cobria os demônios); as configurações multiplicam por cima
const NIVEL = 0.6
const alvo = () => { const s = getSettings(); return NIVEL * (s.volume / 100) * (s.musica / 100) }

function rampa(a: HTMLAudioElement, para: number, ms: number, fim?: () => void) {
  cancelAnimationFrame(fades.get(a) ?? 0)
  const de = a.volume, t0 = performance.now()
  const passo = (t: number) => {
    const k = Math.max(0, Math.min(1, (t - t0) / ms)) // o relógio do quadro pode vir um tico antes de t0: nunca negativo
    a.volume = de + (para - de) * k
    if (k < 1) fades.set(a, requestAnimationFrame(passo))
    else fim?.()
  }
  fades.set(a, requestAnimationFrame(passo))
}

/** Some com a faixa e para. Com a página escondida o requestAnimationFrame não roda: o relógio garante que ela pare. */
function sumir(a: HTMLAudioElement) {
  saindo.add(a)
  const fim = () => { cancelAnimationFrame(fades.get(a) ?? 0); a.pause(); a.removeAttribute('src'); a.load(); saindo.delete(a) }
  rampa(a, 0, 600, fim)
  setTimeout(() => { if (saindo.has(a)) fim() }, 700)
}

function tocar() {
  const a = audio
  if (!a) return
  a.play().catch(() => {
    // ainda sem permissão do navegador: tenta de novo na primeira interação (se ela ainda for a faixa da vez)
    const vai = () => { window.removeEventListener('pointerdown', vai); window.removeEventListener('keydown', vai); if (a === audio) a.play().catch(() => {}) }
    window.addEventListener('pointerdown', vai, { once: true })
    window.addEventListener('keydown', vai, { once: true })
  })
}

/** Troca a faixa (null = silêncio). A mesma faixa continua de onde está. */
export function musica(f: Faixa | null) {
  if (f === atual) return
  atual = f
  if (audio) sumir(audio)
  audio = null
  if (!f) return
  audio = new Audio(`${import.meta.env.BASE_URL}musica/${f}.mp3`)
  audio.loop = true
  audio.volume = 0
  tocar()
  rampa(audio, alvo(), 1200)
}

/** A faixa que está tocando agora (quem troca por um tempo, como a perseguição, guarda para voltar depois). */
export const faixaAtual = (): Faixa | null => atual

/** Toca a faixa enquanto a tela estiver aberta e segue o volume das configurações. */
export function useMusica(f: Faixa | null) {
  const { volume, musica: vm } = useSettings()
  useEffect(() => { musica(f) }, [f])
  useEffect(() => { if (audio && atual) { cancelAnimationFrame(fades.get(audio) ?? 0); audio.volume = NIVEL * (volume / 100) * (vm / 100) } }, [volume, vm])
}

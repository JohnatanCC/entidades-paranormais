// O relógio da luta (10/dez): a pausa no impacto (tudo quase para por um instante: o tiro forte pesa) e a câmera lenta da
// esquiva perfeita (só os inimigos ficam lentos; o agente, não, e as balas dele valem mais). Os números: LUTA, em
// player/numeros.ts. O Testar conta o tempo a cada quadro (passoTempo); quem anda pelo jogo multiplica o dt pela escala.
// A dois, a câmera lenta não vale (o host manda nos inimigos dos dois): fica só o dano a mais.
import { LUTA } from './player/numeros'

const T = { pausa: 0, lento: 0, sozinho: true }

/** Tudo quase para por s segundos (a maior pausa pedida vale). */
export function pausar(s: number) { T.pausa = Math.max(T.pausa, s) }

/** A esquiva perfeita: os inimigos lentos e o dano a mais, por LUTA.perfeita.dura. */
export function esquivaPerfeita() { T.lento = LUTA.perfeita.dura }

/** A cada quadro, uma vez (o Testar), com o tempo de verdade. sozinho = sem o teste online. */
export function passoTempo(dtReal: number, sozinho: boolean) {
  T.pausa = Math.max(0, T.pausa - dtReal); T.lento = Math.max(0, T.lento - dtReal); T.sozinho = sozinho
}

/** Saiu da fase: o relógio volta ao normal. */
export function zerarTempo() { T.pausa = 0; T.lento = 0 }

export const escalaAgente = () => (T.pausa > 0 ? LUTA.pausa.quase : 1)
export const escalaInimigos = () => (T.pausa > 0 ? LUTA.pausa.quase : T.lento > 0 && T.sozinho ? LUTA.perfeita.lento : 1)
/** Quanto a bala vale agora (mais, logo depois da esquiva perfeita). */
export const multiplicadorDano = () => (T.lento > 0 ? LUTA.perfeita.dano : 1)
/** 0..1: o quanto ainda resta da esquiva perfeita (a tela mostra). */
export const restoPerfeita = () => T.lento / LUTA.perfeita.dura

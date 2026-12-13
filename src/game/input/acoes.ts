// As ações do jogador. O jogo lê AÇÕES (mover, correr, esquivar, olhar, mirar, atirar), nunca teclas: assim o controle e o toque
// (celular) entram sem mexer no agente. Teclado e mouse, e o toque (13/dez: ControlesToque.tsx, só nos aparelhos de toque):
//   WASD / setas = mover · Shift = correr · Espaço = esquivar · E = interagir (portas) · Q = a principal e a secundária
//   a rodinha do mouse (apertar) = a roda de armas (o Tab também) · R = recarregar
//   F = kit médico · C = erguer e baixar a lamparina · X segurado = defender com a Proteluz (com ela na mão: o direito defende, o esquerdo segurado carrega o tiro de luz e o Q joga a granada) · mouse (com o cursor travado) = olhar
//   botão direito = mirar · botão esquerdo = atirar (só com o cursor travado: sem ele, o esquerdo arrasta para olhar)
// a roda de armas: o ponteiro vai até `raio` px do meio; a menos de `meio` px, não aponta nenhuma fatia; soltar a rodinha
// antes de `toque` s sem apontar nada deixa a roda aberta (um toque rápido: escolhe com um clique)
const RODA = { raio: 70, meio: 14, toque: 0.3 }

/** O aparelho é de toque (o dedo é o ponteiro principal: celular, tablet): o jogo mostra os controles na tela. */
export const ehToque = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
// as ações ligadas agora (a do jogo aberto; null na pausa): os controles de toque, fora do Canvas, escrevem nela
let ativa: Acoes | null = null
export const acoesAtivas = () => ativa

export class Acoes {
  private teclas = new Set<string>()
  private apertou = new Set<string>() // apertadas desde a última leitura (para ações de um toque só)
  private lampada = false // a lamparina erguida (o C liga e desliga)
  private dx = 0
  private dy = 0
  private botoes = 0 // os botões do mouse apertados: 1 = esquerdo, 2 = direito
  private alvo: HTMLElement | null = null
  private fora: (() => void)[] = []
  private joy: [number, number] = [0, 0] // o joystick de toque: x = direita, z = frente (−1 a 1)
  private joyCorre = false // o joystick levado até a borda: corre

  ligar(alvo: HTMLElement) {
    const kd = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault()
      if (e.code === 'Tab') { if (!e.repeat) this.abrirRoda(); return } // o Tab segurado: a roda de armas
      if (e.code === 'Escape') this.fecharRoda(false)
      if (!e.repeat) this.apertou.add(e.code)
      if (e.code === 'KeyC' && !e.repeat) this.lampada = !this.lampada // a lamparina troca na hora (não espera a leitura do quadro)
      this.teclas.add(e.code)
    }
    const ku = (e: KeyboardEvent) => { if (e.code === 'Tab') this.fecharRoda(true); this.teclas.delete(e.code) }
    const mm = (e: MouseEvent) => {
      // o navegador às vezes manda um salto enorme ao travar: ignora
      if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return
      if (this.roda.aberta) { this.moverRoda(e.movementX, e.movementY); return } // aberta, o mouse move só o ponteiro dela
      if (document.pointerLockElement !== alvo && !(e.buttons & 1)) return
      this.dx += e.movementX; this.dy += e.movementY
    }
    const bit = (e: MouseEvent) => (e.button === 0 ? 1 : e.button === 2 ? 2 : 0)
    const md = (e: MouseEvent) => {
      // apertar a rodinha: abre a roda (aberta por um toque, apertar de novo escolhe)
      if (e.button === 1 && (e.target === alvo || document.pointerLockElement === alvo || this.roda.aberta)) { e.preventDefault(); if (this.roda.aberta) this.fecharRoda(true); else this.abrirRoda(); return }
      // com a roda aberta: o esquerdo escolhe, o direito fecha sem trocar (nem atira, nem mira)
      if (this.roda.aberta && (e.button === 0 || e.button === 2)) { this.fecharRoda(e.button === 0); return }
      // o esquerdo só conta com o cursor travado (o clique que trava não é tiro)
      if (e.button === 0 && document.pointerLockElement !== alvo) return
      if (e.button === 2 && e.target !== alvo && document.pointerLockElement !== alvo) return
      this.botoes |= bit(e)
      if (e.button === 0) this.apertou.add('Mouse0')
    }
    const mu = (e: MouseEvent) => {
      // soltou a rodinha: segurou e apontou, escolhe; foi um toque rápido sem apontar, a roda fica aberta
      if (e.button === 1 && this.roda.aberta && (this.roda.aponta >= 0 || performance.now() - this.roda.desde > RODA.toque * 1000)) this.fecharRoda(true)
      this.botoes &= ~bit(e)
    }
    const aux = (e: MouseEvent) => { if (e.button === 1) e.preventDefault() } // o clique da rodinha não abre link nem cola
    const menu = (e: Event) => e.preventDefault() // o botão direito é mirar, não o menu do navegador
    const blur = () => { this.teclas.clear(); this.botoes = 0; this.fecharRoda(false) }
    this.alvo = alvo
    ativa = this
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    window.addEventListener('mousemove', mm)
    window.addEventListener('blur', blur)
    window.addEventListener('mousedown', md)
    window.addEventListener('mouseup', mu)
    window.addEventListener('auxclick', aux)
    alvo.addEventListener('contextmenu', menu)
    this.fora.push(() => {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mousemove', mm); window.removeEventListener('blur', blur)
      window.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu); window.removeEventListener('auxclick', aux); alvo.removeEventListener('contextmenu', menu)
    })
  }
  desligar() {
    this.fora.forEach((f) => f()); this.fora = []; this.teclas.clear(); this.botoes = 0; this.alvo = null; this.lampada = false; this.fecharRoda(false)
    this.joy = [0, 0]; this.joyCorre = false
    if (ativa === this) ativa = null
  }

  // ---------- o toque (ControlesToque.tsx): cada botão faz o que a tecla dele faz ----------
  /** Um botão de toque apertado ou solto, como a tecla `code` (Space, KeyE, KeyR, KeyF, KeyQ, KeyC, KeyX, Tab). */
  toqueTecla(code: string, baixo: boolean) {
    if (code === 'Tab') { if (baixo) this.abrirRoda(); else this.fecharRoda(true); return }
    if (!baixo) { this.teclas.delete(code); return }
    this.apertou.add(code); this.teclas.add(code)
    if (code === 'KeyC') this.lampada = !this.lampada
  }
  /** O joystick: para onde (x = direita, z = frente, até 1) e se corre. */
  toqueMover(x: number, z: number, corre: boolean) { this.joy = [x, z]; this.joyCorre = corre }
  /** O dedo arrastado na metade direita: gira a câmera (em pixels, como o mouse). */
  toqueOlhar(dx: number, dy: number) { if (this.roda.aberta) this.moverRoda(dx, dy); else { this.dx += dx; this.dy += dy } }
  /** O botão de atirar: segurado, mira e atira (o toque não tem o cursor travado). */
  toqueAtirar(baixo: boolean) { if (baixo) { this.botoes |= 1; this.apertou.add('Mouse0') } else this.botoes &= ~1 }

  // ---------- a roda de armas (do laboratório): aperte a rodinha do mouse (ou o Tab) ----------
  // Segurando: aponte o mouse para a fatia e solte. Um toque rápido: ela fica aberta e o clique (ou a rodinha de novo)
  // escolhe. Aberta, o mouse move só o ponteiro dela (a câmera para) e o clique não atira; soltar no meio, sem apontar, não troca.
  // As fatias: 0 em cima, 1 à direita, 2 embaixo, 3 à esquerda (quem joga diz o que vai em cada uma)
  private roda = { aberta: false, vx: 0, vy: 0, aponta: -1, escolha: -1, desde: 0 }
  private abrirRoda() {
    const R = this.roda
    if (R.aberta) return
    R.aberta = true; R.vx = R.vy = 0; R.aponta = -1; R.desde = performance.now(); this.botoes = 0; this.dx = this.dy = 0
  }
  private moverRoda(mx: number, my: number) {
    const R = this.roda
    R.vx += mx; R.vy += my
    const L = Math.hypot(R.vx, R.vy); if (L > RODA.raio) { R.vx *= RODA.raio / L; R.vy *= RODA.raio / L }
    if (L < RODA.meio) return // perto do meio: fica como está
    R.aponta = ((Math.round((Math.atan2(R.vy, R.vx) + Math.PI / 2) / (Math.PI / 2)) % 4) + 4) % 4
  }
  /** Fecha a roda; escolher = soltou (vale a fatia apontada) ou cancelou. */
  fecharRoda(escolher: boolean) {
    const R = this.roda
    if (!R.aberta) return
    R.aberta = false
    if (escolher && R.aponta >= 0) R.escolha = R.aponta
  }
  /** A roda: aberta, a fatia apontada (−1 = nenhuma) e o ângulo do ponteiro (null = no meio). */
  rodaAberta() { return this.roda.aberta }
  rodaAponta() { return this.roda.aponta }
  rodaPonteiro(): number | null { const R = this.roda; return Math.hypot(R.vx, R.vy) > RODA.meio ? Math.atan2(R.vy, R.vx) : null }
  /** A fatia escolhida ao soltar: uma vez (−1 = nada). */
  escolhaDaRoda() { const v = this.roda.escolha; this.roda.escolha = -1; return v }

  private tem = (...c: string[]) => c.some((k) => this.teclas.has(k))

  /** Para onde andar, relativo à câmera: x = direita, z = frente (de −1 a 1). */
  mover(): [number, number] {
    if (this.joy[0] || this.joy[1]) return [this.joy[0], this.joy[1]]
    return [(this.tem('KeyD', 'ArrowRight') ? 1 : 0) - (this.tem('KeyA', 'ArrowLeft') ? 1 : 0), (this.tem('KeyW', 'ArrowUp') ? 1 : 0) - (this.tem('KeyS', 'ArrowDown') ? 1 : 0)]
  }
  correr() { return this.tem('ShiftLeft', 'ShiftRight') || this.joyCorre }
  /** Esquivar: true uma vez por aperto do Espaço. */
  esquivar() { const v = this.apertou.has('Space'); this.apertou.delete('Space'); return v }
  /** Interagir (abrir e fechar porta; depois, pegar e usar): true uma vez por aperto do E. */
  /** E segurado (levantar o outro jogador caído, a dois). */
  segurarInteragir() { return this.tem('KeyE') }
  interagir() { const v = this.apertou.has('KeyE'); this.apertou.delete('KeyE'); return v }
  /** Trocar de arma (a principal pela secundária): true uma vez por aperto do Q. */
  trocarArma() { const v = this.apertou.has('KeyQ'); this.apertou.delete('KeyQ'); return v }
  /** Recarregar (a escopeta): true uma vez por aperto do R. */
  recarregar() { const v = this.apertou.has('KeyR'); this.apertou.delete('KeyR'); return v }
  /** Usar um kit médico: true uma vez por aperto do F. */
  kit() { const v = this.apertou.has('KeyF'); this.apertou.delete('KeyF'); return v }
  /** A lamparina: cada aperto do C ergue para a frente ou volta para a cintura (26/nov, a pedido: sem precisar segurar). */
  lamparina() { return this.lampada }
  /** Defender com a Proteluz: o X segurado. */
  defender() { return this.tem('KeyX') }
  /** Mirar: o botão direito segurado. */
  mirar() { return (this.botoes & 2) !== 0 }
  /** Atirar: o botão esquerdo segurado, com o cursor travado (no toque, o botão de atirar). */
  atirar() { return (this.botoes & 1) !== 0 && !!this.alvo && (document.pointerLockElement === this.alvo || ehToque()) }
  /** Clicou o botão esquerdo (com o cursor travado): true uma vez por clique (cortar a recarga da escopeta). */
  clicou() { const v = this.apertou.has('Mouse0'); this.apertou.delete('Mouse0'); return v }
  /** O quanto o mouse andou desde a última leitura (em pixels). */
  olhar(): [number, number] { const r: [number, number] = [this.dx, this.dy]; this.dx = this.dy = 0; return r }
  /** Limpa os apertos não lidos (no fim de cada quadro). */
  fimDoQuadro() { this.apertou.clear() }
}

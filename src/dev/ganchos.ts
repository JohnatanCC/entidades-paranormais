// Os ganchos das provas: o que o jogo deixa as provas (dev/provas.ts) mexerem, só no npm run dev.
// Fica separado para o jogo não importar as provas (que não vão para o jogo publicado).
export const ganchos: {
  /** O Testar aberto: põe o agente em (x, z) olhando para yaw (rad) e pitch, no andar dado. */
  ir?: (x: number, z: number, yaw: number, pitch?: number, andar?: number) => void
  /** A cena do Testar aberto (para inspecionar luzes e malhas pelo console). */
  cena?: import('three').Scene
  /** O desenhista do Testar aberto (para inspecionar as sombras e a contagem). */
  gl?: import('three').WebGLRenderer
  /** O relógio da cena aberta no Ver cenas (para as provas tocarem e gravarem uma cena). */
  relogio?: import('../game/cenas/TocarCena').Relogio
  /** A cena aberta no Ver cenas (dev/gravar.ts grava esta). */
  cenaAberta?: import('../game/cenas/tipos').Cena
  /** A câmera da tela aberta (o criador de mapas, o Ver cenas: dev/GanchosDaTela.tsx). */
  camera?: import('three').Camera
  /** O controle do agente na fase (o que os inimigos ferem; os alvos das balas). */
  fase?: import('../game/Testar').AgenteNaFase
  /** A conexão do teste online aberta (game/rede/conexao.ts): o ping, ouvir as mensagens. */
  rede?: import('../game/rede/conexao').Conexao
  /** O foco das entidades do Testar: quem cada uma caça e a ameaça de cada jogador (entidades/foco.ts). */
  foco?: () => { quem: string; estado: string; alvo: string | null; ameaca: Record<string, number> }[]
  /** Os espectrais do Testar (entidades/Espectrais.tsx): o que cada caixa (e cada Devora espectros) já fez e o estado de cada espectral. */
  /** A grade de passos do Testar (world/grade.ts), montada pelas entidades, e quanto levou para montar (ms). */
  grade?: { g: import('../game/world/grade').Grade; ms: number }
  /** Leva a primeira Mãe do Testar até (x, z) no andar dado, pela grade (null devolve ela ao cérebro). */
  levarMae?: (x: number | null, z?: number, andar?: number) => string
  agarrao?: () => string
  caixas?: () => { caixa: string; usadas: number; vivos: number; recarga: number[]; espectrais: { tipo: string; estado: string; vida: number; dist: number }[] }[]
} = {}

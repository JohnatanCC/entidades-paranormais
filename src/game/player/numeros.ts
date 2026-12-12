// Os números do agente, num lugar só (os mesmos da tabela T do laboratório e do docs/jogo.md). Mexa aqui para ajustar.
export const AGENTE = {
  andar: 2.4, // m/s
  correr: 4.6,
  acel: 16, // m/s² acelerando
  freio: 22, // m/s² freando
  folego: 6, // segundos de corrida
  folegoVolta: 1.4, // quanto o fôlego volta por segundo
  esquiva: { dist: 2.7, dur: 0.5, recarga: 0.7, invul: [0.03, 0.34] }, // a cambalhota: distância (m), duração e espera (s); invulnerável neste trecho (s)
  raio: 0.3, // o corpo no chão (m)
  vida: 200, // o HUD mostra em %
  invulneravel: 0.9, // s sem tomar dano de novo depois de um golpe
  kit: 60, // quanto o kit médico (F) cura
}

// A sensação da luta (10/dez; game/tempo.ts): a pausa no impacto (s em que tudo quase para) e a esquiva perfeita: o golpe
// que pega a cambalhota até `janela` s depois de começar (esquivou no último instante) deixa os inimigos lentos (`lento` da
// velocidade, só jogando sozinho) por `dura` s, e as balas valem `dano` vezes; `recarga` s até a próxima
export const LUTA = {
  pausa: { escopeta: 0.045, decisivo: 0.08, golpe: 0.07, quase: 0.04 }, // quase = a velocidade durante a pausa (0 trava as contas)
  perfeita: { janela: 0.2, dura: 0.7, lento: 0.3, dano: 1.5, recarga: 1.5 },
}

// A Proteluz (10/dez; player/proteluz.ts, modelos/armas/proteluz.bbmodel): o bracelete dourado em cada punho. Segurando
// o X, o agente defende: o golpe de até `frente` rad da frente perde `reduz` do dano e gasta `custo` de fôlego (sem
// fôlego, a guarda cai e não volta por `quebra` s). Apertou no último instante (o golpe chegou até `janela` s depois de
// erguer a guarda): o parry perfeito absorve o golpe e solta a onda de luz, que empurra quem está no `raio` e deixa
// atordoado (`atordoa` s) quem bateu (o inimigo a até `quem` m de onde o golpe veio). Defendendo, anda devagar e vira
// para onde a câmera olha, como mirando (não atira)
export const PROTELUZ = {
  punho: 0.095, // m: do pulso subindo o antebraço até o meio do bracelete
  giro: 0, // rad: o giro do bracelete em volta do braço (a gema para fora)
  janela: 0.25, reduz: 0.5, custo: 1.5, quebra: 1.2, frente: 1.75,
  onda: { raio: 4.5, forca: 7, freia: 5, dura: 0.45, atordoa: 2.5, quem: 2.5 }, // m, m/s, por s, s, s, m
  // a pose: a mão esquerda erguida na frente do rosto, o antebraço atravessado (pega = o pulso, no espaço do peito; polo
  // = para onde o cotovelo aponta); sobe e desce = quão rápido (por s)
  guarda: { pega: [-0.03, 0.47, 0.34] as [number, number, number], polo: [1, -0.3, 0.45] as [number, number, number], sobe: 18, desce: 9 },
  // empunhada (10/dez, a Proteluz na roda): o pulso direito na frente (pega, no espaço do peito), o punho fechado e reto
  // com o antebraço, pronto para conjurar; a aura azul no bracelete: tamanho (m), forca (a opacidade), pulso (quanto oscila)
  // e ritmo (rad/s)
  conjura: { pega: [-0.19, 0.27, 0.3] as [number, number, number], polo: [-1, -0.6, -0.2] as [number, number, number], sobe: 10, desce: 8 },
  aura: { tamanho: 0.32, forca: 0.85, pulso: 0.18, ritmo: 4 },
  // o tiro carregado (weapons/luz.ts): carregando, o pulso vai para carrega (mais à frente e para o meio) e a mão abre, com
  // a luz juntando nela (brilho: o tamanho da luz cheia, m) e tremendo perto da carga cheia (treme, m); soltou, o soco de
  // luz: o punho vai empurra m à frente em `vai` s, fica e volta até solta s, e o peito gira junto (giro, rad).
  // primeira = o quanto o pulso sobe e avança em primeira pessoa (para a mão aparecer na tela)
  tiro: { carrega: [-0.12, 0.25, 0.36] as [number, number, number], brilho: 0.34, treme: 0.006, empurra: 0.3, vai: 0.06, solta: 0.38, giro: 0.35,
    primeira: [-0.02, 0.22, 0.12] as [number, number, number] },
  // a granada de luz (weapons/granada.ts): o braço arma atrás e acima (tras) até `arma` da duração, joga para a frente
  // (frente) até `vai` e volta; dura = s do gesto todo; giro = quanto o peito gira junto (rad)
  granada: { tras: [-0.24, 0.52, -0.06] as [number, number, number], frente: [-0.08, 0.44, 0.42] as [number, number, number], dura: 0.45, arma: 0.3, vai: 0.55, giro: 0.5 },
  gema: { parada: 0.35, guarda: 0.8, conjura: 1.2, onda: 2.2 }, // o brilho da gema: guardada, na guarda, empunhada e no instante da onda
}

// Os kits médicos (docs/jogo.md): o HUD mostra no selo ao lado da vida
export const KITS = {
  inicio: 3, // com quantos começa (e o mínimo ao voltar depois de cair)
  max: 5,
  novo: 90, // zerado, nasce um a cada 1:30 (s)
  porOnda: 1, // numa fase, a onda limpa dá (o roteiro)
}

// O cabelo (corpo/molas.ts): as mechas balançam com a gravidade e o tranco da cabeça
export const CABELO = {
  mola: 45, // quão rápido volta (mais = mais duro)
  amortece: 5, // quanto acalma (menos = balança mais)
  tranco: 0.45, // quanto o tranco da cabeça empurra (0 = só a gravidade)
  trancoMax: 30, // m/s²: corta os saltos (teleporte, primeiro quadro)
  solto: 0.9, // rad: o máximo que a mecha abre para fora
  preso: 0.1, // rad: o máximo que ela vai para dentro (para o lado da cabeça)
  zona: { tras: -0.06, frente: 0.07, lado: 0.11 }, // m em volta da cabeça: as da nuca, as da franja, as dos lados
}

// A câmera por cima do ombro direito, como no RE4 remake; mirando, ela chega mais perto e fecha (mira)
// O tremor da tela (player/tremor.ts): a força de cada tipo (m que a câmera anda), até que distância se sente (m),
// quão rápido treme e o quanto gira junto (rad por m de força)
export const TREMOR = { leve: 0.03, medio: 0.07, forte: 0.14, longe: 30, rapidez: 38, giro: 0.35 }

export const CAMERA = {
  atras: 1.45, // m atrás do agente (10/dez: o ombro fechado; era 2,5)
  lado: 0.5, // m para a direita
  acima: 0.02,
  altura: 1.6, // a altura do pivô (o ombro) acima dos pés
  alturaEsquiva: 1.25, // na cambalhota o pivô desce
  fov: 52,
  fovCorrendo: 3, // abre um pouco correndo
  sens: 0.0022, // radianos por pixel do mouse (× a sensibilidade das configurações)
  pitchMin: -0.95,
  pitchMax: 0.8,
  mira: { atras: 1.25, lado: 0.62, acima: 0.06, fov: 46, entra: 10 }, // mirando: mais perto, mais de lado, fechada; entra = quão rápido (por s)
  alcanceMira: 25, // m: até onde a mira procura o que está embaixo dela (o demônio, a parede, o chão: a arma e a bala vão para lá)
}

// A primeira pessoa (10/dez; a tecla V troca com o ombro, a escolha fica nas configurações): a câmera nos olhos, a cabeça
// escondida, os braços do modelo (sem braços próprios). Na cambalhota, caído ou engolido, sai sozinha para o ombro e volta
export const PRIMEIRA = { olhos: 1.63, frente: 0.14, fov: 72, fovMira: 58, sai: 12, volta: 6 } // a altura dos olhos, m à frente do meio do corpo; quão rápido sai para o ombro e volta (por s)

// O andar (player/passada.ts e animacao.ts): o tamanho do passo e quanto o quadril, o tronco e os braços acompanham.
// Depois cada personagem ganha os seus (a Lara mais leve, o Victor mais lento)
export const ANDAR = {
  passada: 1.69, // m andados num ciclo (um passo de cada perna), na velocidade de andar: medido para o pé não escorregar
  perna: 0.875, // m: a perna do Matheus, com que a passada foi medida (outra perna, o passo cresce ou encolhe junto)
  curto: 0.68, // devagar (mirando), o passo encolhe até esta fração, e as curvas junto (medido: o pé não escorrega)
  virar: 0.6, // rad: andando de lado (mirando), as pernas dão o passo virado até aqui para o lado do movimento
  quadril: 1.45, joelho: 1.1, tornozelo: 1, // quanto das curvas da passada cada junta faz (o andar do jogo é rápido: passo largo)
  giro: 0.09, // rad: o quadril gira levando à frente o lado da perna da frente (o tronco desfaz)
  queda: 0.05, // rad: o quadril cai do lado da perna que está no ar
  lado: 0.022, // m: o quadril vai para o lado do pé de apoio
  braco: { frente: 18, tras: 10, atraso: 0.06 }, // graus para a frente e para trás; o atraso (fração do ciclo) atrás da perna
  cotovelo: { base: 0.08, balanco: 0.26, atraso: 0.08 }, // rad: o cotovelo dobra mais quando o braço vem à frente, um pouco depois
}

// A corrida (player/passada.ts e animacao.ts): como o andar, mais o voo e o corpo inclinado
export const CORRER = {
  passada: 2.9, // m corridos num ciclo (um passo de cada perna), com a perna do Matheus: medido para o pé não escorregar
  quadril: 1, joelho: 1, tornozelo: 1, // quanto das curvas da corrida cada junta faz
  apoio: 0.35, // a fração do ciclo com o pé no chão (o que passa disso até o outro pé tocar é o voo)
  voo: 0.05, // m: o quanto o corpo sobe no voo
  desce: 0.03, // m: o quanto ele desce no meio do apoio (a perna dobra recebendo o peso)
  inclina: 0.2, // rad: o corpo inclinado para a frente (um pouco no quadril, o resto na coluna)
  giro: 0.07, queda: 0.06, lado: 0.008, // o quadril: como no andar (o tronco desfaz)
  braco: { frente: 30, tras: 40, atraso: 0.03 }, // graus; bombeando: mais para trás que para a frente
  cotovelo: { base: 1.3, balanco: 0.35, atraso: 0.05 }, // rad: dobrado perto de 90°, fecha mais na frente
}

// As transições (animacao.ts): o corpo inclina ao acelerar e ao frear, deita para dentro da curva e, parando, termina
// o passo até o próximo pé tocar o chão
export const TRANSICAO = {
  acelera: 0.03, // rad por m/s²: o quanto inclina para a frente acelerando (para trás freando)
  inclinaMax: 0.2, // rad: o máximo dessa inclinação
  curva: 0.04, // rad por (rad/s × m/s): o quanto deita para dentro da curva (mais rápido e mais fechada, mais)
  curvaMax: 0.22, // rad: o máximo
  suave: 7, // quão depressa as inclinações chegam e somem
  termina: 1.8, // ciclos por segundo: parando, a perna no ar termina o passo até tocar
}

// Parado (player/parado.ts): a respiração, o peso trocando de perna, o balanço da arma e os gestos sozinhos
export const PARADO = {
  espera: [8, 15], // segundos parado até o próximo gesto (sorteado entre os dois)
  respira: 0.012, // quanto o peito sobe a mais quando está parado (rad)
  peso: { volta: 7.5, quadril: 0.05, joelho: 0.22 }, // o peso vai e volta de uma perna para a outra em `volta` s
  balanco: { braco: 0.025, pulso: 0.045 }, // com a pistola na guarda: quanto o braço e o pulso derivam (rad)
  sai: 9, // quão rápido o gesto some quando é cortado (andar, esquivar, trocar de arma)
}

// A lamparina (player/lamparina.ts): na cintura, sempre acesa; o C ergue para a frente com o feixe (e baixa de novo).
//   tamanho = a escala do modelo; cinto = onde a alça fica presa (m, no espaço do quadril: +x é a esquerda dele);
//   erguida = onde a alça vai erguida (m, no espaço do peito); erguer = quão rápido sobe e desce (por s);
//   pendulo = m da alça ao peso (antes da escala), quanto acalma (por s), o máximo que abre (rad);
//   brilho = s de uma respiração do vidro, o mais fraco (1 = cheio), quanto acende a mais erguida;
//   luz = a luz em volta: a força (na cintura e erguida), o alcance (m, idem) e quanto ela sai à frente do vidro (m);
//   feixe = o cone erguido: a metade da abertura (rad), o alcance (m), a força da luz, o brilho do cone que se vê e
//     quanto aponta para baixo (y da direção)
export const LAMPARINA = {
  cor: '#ffb45a', tamanho: 1.5,
  cinto: [0.2, -0.02, 0.06] as [number, number, number],
  erguida: [0.16, 0.44, 0.42] as [number, number, number],
  erguer: { sobe: 9, desce: 6 },
  pendulo: { comprimento: 0.1, amortece: 2.2, limite: 1.0 },
  brilho: { volta: 3.4, minimo: 0.7, erguida: 0.6 },
  luz: { forca: 1.6, erguida: 2.4, alcance: 5.5, alcanceErguida: 6.5, frente: 0.3 },
  feixe: { abre: 0.3, alcance: 9, forca: 8, brilho: 0.4, desce: -0.08 },
}

// A pistola na mão (player/arma.ts): o frasco de ectoplasma mostra a sobrecarga (weapons/municao.ts)
export const PISTOLA = {
  frasco: { acende: 0.7, treme: 0.18, apagado: 0.12 }, // quanto acende cheio de calor e treme perto do limite; travado, o brilho que sobra
}

// A escopeta na mão (player/arma.ts), pesada: com as duas mãos (a esquerda na bomba); parado um tempo, apoiada no ombro.
// Pontos e direções no espaço do peito (x = esquerda do agente, y = cima, z = frente; a origem na cintura)
export const ESCOPETA = {
  guarda: { pega: [-0.15, 0.0, 0.22], cano: [0.85, -0.3, 0.45], sobe: 0.12, passo: 0.012 }, // a empunhadura, para onde o cano aponta; quanto sobe correndo e sacode no passo (m)
  ombro: { pega: [-0.19, 0.3, 0.2], cano: [-0.12, 0.72, -0.68], cima: [0, -0.7, -0.7], espera: 1.2, vai: 2.5, volta: 9 }, // apoiada: o cano para cima e para trás; espera = s parado até apoiar
  peso: 0.035, // quanto o peito vai para trás com a escopeta na frente (rad)
  bomba: { curso: 0.07 }, // quanto a bomba corre para trás (m)
}

/** A Besta espectral na mão (player/arma.ts): quanto a travessa de luz corre no trilho, da frente até a trava (m). */
export const BESTA = { curso: 0.34 }

// A recarga da escopeta (player/recarga.ts). Quanto ela dura e quando cada bala entra é da munição (weapons/numeros.ts,
// MUNICAO: 1 s por bala); aqui, os tempos da pose em s. Pontos e direções no espaço do peito (x = esquerda do agente,
// y = cima, z = frente)
export const RECARGA = {
  entra: 14, sai: 10, // quão rápido a pose entra e some (cortada: o cartucho some junto)
  // a arma de pé, na frente do ombro direito, a câmara virada para ele: a câmera do jogo (por cima do ombro direito) vê
  // a recarga ao lado da cabeça; mais baixo, na frente do peito, o corpo esconde tudo
  arma: { pega: [-0.3, 0.4, 0.3], cano: [0.05, 0.8, 0.6], cima: [0.85, 0.2, -0.45] },
  bolsa: [0.13, 0.07, 0.2], // o pulso esquerdo na bolsa do cinto
  // s desde o começo: a mão solta a bomba e chega na bolsa, puxa o cartucho (ele aparece no meio) e leva até em cima da
  // câmara (chega em MUNICAO.escopeta.inicio)
  vai: [0, 0.2], puxa: [0.2, 0.36], leva: [0.36, 0.5],
  // cada bala: espera a vez, flutua para fora do cartucho (até `flutua` s, girando, `solta` do caminho) e é puxada
  // (`voo` s), entrando na hora em que a munição diz que ela vale
  flutua: 0.6, solta: 0.25, voo: 0.28,
  acima: 0.15, // m: o cartucho por cima da câmara (as balas atravessam o vão)
  arco: 0.035, // m: o quanto cada bala faz a curva para o lado no caminho (uma para cada lado)
  // s depois da última bala (cabem em MUNICAO.escopeta.fim): o cartucho vazio se desfaz, a mão volta à bomba e puxa
  some: [0.02, 0.09], volta: [0.04, 0.16], bomba: [0.16, 0.33],
  tranco: 0.012, // m: a arma desce um pouco quando cada bala entra
}

// Mirar (player/mira.ts): a arma levantada para onde a câmera mira. Pontos no espaço do peito (x = esquerda do agente)
export const MIRA = {
  sobe: 12, desce: 7, // quão rápido a arma levanta e abaixa (por s)
  primeira: 0.5, // em primeira pessoa, sem mirar, a arma fica meio levantada (aparece embaixo, à direita, na tela)
  andar: 1.45, // m/s: mirando, ele anda devagar e não corre (como no RE4; o número do docs/jogo.md)
  ombros: [-0.03, 0.42, 0], // de onde os braços saem para a pistola (entre os ombros, um pouco para a direita)
  pistola: { alcance: 0.45 }, // m do meio dos ombros até a empunhadura: os braços quase esticados, as duas mãos
  escopeta: { coronha: [-0.13, 0.4, 0.08], lado: -0.7 }, // a coronha no ombro direito; o corpo vira de lado (rad): a esquerda alcança a bomba
}

// A queda (player/queda.ts), sem violência: perde as forças, cai de joelhos e tomba de lado; desacordado (respira)
// Engolido (pelo Devora almas): a tela escurece só até esta parte (13/nov: era tudo; a queda continua escurecendo tudo)
export const ENGOLIDO = { escuro: 0.4 }
// devorado pela Mãe (o fim do agarrão, 10/dez): a cena, em terceira pessoa mesmo na primeira. puxa = de quando a quando
// (s) ele é puxado para a boca; some = quando entra no escuro dela; preto = a tela fecha; fim = cai (e volta no ponto de
// volta). A câmera: de lado da linha entre os dois, a `lado` m, `alto` m acima do meio, com o fov; entra = a pressa dela
export const DEVORADO = { puxa: [1.25, 2.15], some: 2.05, preto: 2.3, fim: 2.9, lado: 2.6, alto: 0.7, olha: 1.05, fov: 46, entra: 4 }

export const QUEDA = {
  cede: 0.3, // s: a cabeça cai, o tronco curva, os joelhos amolecem
  joelhos: [0.22, 0.6], // s: de joelhos (do começo ao fim)
  tomba: [0.65, 1.15], // s: tomba de lado
  lado: -1, // para que lado tomba: −1 = a esquerda dele (a mão da arma fica por cima, à vista)
  escurece: 1.5, // s: a tela começa a escurecer (o Testar)
  volta: 2.9, // s: volta no checkpoint (com a tela escura)
}

/** A dois (as demos com um amigo): quem cai fica no chão até o outro chegar perto (m) e segurar E (s); levanta com
 *  parte da vida (0..1) e um instante invulnerável (s). Os dois caídos: depois de `juntos` s, os dois voltam ao começo
 *  (e a horda recomeça). escuro = o quanto a tela escurece enquanto espera. */
export const LEVANTAR = { perto: 1.6, tempo: 2, vida: 0.5, invul: 1.5, juntos: 2.5, escuro: 0.35 }

// Tomar dano e ficar machucado (player/dano.ts): só a animação (decidido em 10/nov: machucado não muda a velocidade)
export const DANO = {
  tranco: 0.45, // s: o tranco de um golpe (vem da direção do golpe)
  machucado: 0.3, // com a vida nesta fração ou menos, ele fica machucado (curvado, mancando, a mão livre no lado)
  entra: 2, sai: 3, // quão rápido o corpo fica machucado e se recupera (por s)
}

/** Alcançar um ponto com a mão esquerda (abrir uma porta: a maçaneta; nas cenas, qualquer ponto): quanto a mão leva
 *  para chegar, quanto fica lá e quanto leva para voltar (s). A direita fica com a arma. */
export const ALCANCE = { sobe: 0.24, segura: 0.26, desce: 0.4 }

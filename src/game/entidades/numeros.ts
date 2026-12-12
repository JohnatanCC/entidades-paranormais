// Os números das entidades no Testar (a aba Entidades do criador de mapas): quando elas veem o agente, até onde caçam,
// quanto tempo a música da perseguição segura depois. Pontos de partida: ajustar jogando.

// vista = a que distância (m) ela nota o agente (só se nada tapa a linha entre os dois: as paredes e portas fechadas);
// larga = a que distância ela desiste e volta para o lugar dela (m)
export const VISTA = { gralha: 9, mestre: 14, mae: 12, larga: 28 }

// o foco (foco.ts: com dois jogadores, quem o fantasma ataca): perto = a ameaça de quem está colado nele (cai em curva até zero
// na vista larga); dano = a ameaça de cada ponto de dano levado (a pistola tira 3, a escopeta 10 por bago); esquece = em
// quantos s o dano esvazia (~63%); folga = o outro precisa passar o atual tanto assim (0,15 = 15%) para ele trocar;
// minimo = s no alvo antes de poder trocar; cada = de quantos em quantos s ele pesa; escondido = quanto vale quem ele não vê
export const FOCO = { perto: 100, dano: 1, esquece: 4, folga: 0.15, minimo: 2, cada: 0.25, escondido: 0.5 }

// a música da perseguição: segura `segura` s depois que a última caçadora parou (não corta no meio de um susto)
// a música de terror da Mãe (audio/terror.ts): começa com ela a `longe` m e chega ao máximo a `perto` m; em outro andar
// (andar = m de altura) vale só `outroAndar` disso
export const MUSICA = { segura: 3, longe: 28, perto: 3, andar: 2.5, outroAndar: 0.35 }

// os passos da Mãe correndo tremem a tela: corre = acima dessa velocidade (m/s); forca = o tremor encostada (m);
// longe = até onde se sente (m); dura = s de cada pisada
export const PISADA = { corre: 2.2, forca: 0.035, longe: 9, dura: 0.16 }

// o Mestre caçando: vira = o quanto ele vira por s para o agente (rad/s); raio = o tamanho dele contra as paredes (m);
// descanso = s entre uma mordida e outra; folgaMordida = a mordida pega até um tico além do alcance (m, o bote avança);
// volta = a velocidade com que ele volta para o lugar dele (m/s); freia = de lado mais que isso (rad), ele para de correr e
// vira no lugar; mira = de frente até isso (rad), ele morde; encosta = ele não chega mais perto que isso do agente (m). A velocidade da corrida e o alcance da mordida são os
// do modelo (enemies/mestre/numeros.ts: CORRIDA, MORDIDA)
export const MESTRE = { vira: 5, raio: 0.45, descanso: 1.4, folgaMordida: 0.6, volta: 2, freia: 0.9, mira: 0.5, encosta: 1 }

// a Mãe (os golpes e os tempos deles são os do modelo: enemies/mae/numeros.ts, GOLPE; o andar pela casa, NAVEGA de lá):
// as velocidades (m/s; o agente anda a 2,4 e corre a 4,6: docs/mae-perseguidora.md): patrulha = andando pela casa (o andar
// do modelo), vai = indo ver um barulho, caca = atrás do agente (10/dez: quase a corrida dele, como o Carniceiro: só escapa quebrando a
// linha de visão ou fechando uma porta); bote = com o braço erguido ela acelera em cima dele (m/s) até o corte; erra =
// s parada depois de errar a sequência (ele fugiu);
// portaAbre = s para ela abrir uma porta (devagar, rangendo); vira = rad/s; freia = de lado mais que isso (rad), vira antes de andar;
// mira = de frente até isso (rad), ela ataca; garra = a essa distância (m) começa a sequência de garradas (o bote cobre o resto); agarraDe = entre essas distâncias (m), dá o agarrão (grita e estica os braços: GOLPE.agarrar); agarraPrimeira e agarraCada = s até o primeiro
// agarrão depois do grito e entre um e outro; puxaEspera = s segurando o agente antes de puxar; puxa = a que velocidade o arrasta (m/s); pes = os pés dele ficam a isso (m) à frente
// do corpo; danoAgarra = o que o agarrão fere em quem não dá para arrastar (o outro jogador, a dois); solta = o dano que ele tem que causar para ela largar (e cair atordoada); soltaPistola = quanto vale o tiro da pistola nisso; engole = chegou a isso (m), acabou; direto = vendo o agente mais perto que isso (m), ela vai reto nele em vez de
// seguir a grade (vira enquanto anda, e o ataque sai sem demora); corte = s em que a garra pega depois do aviso; encosta = não chega mais perto
// que isso do agente (m); foge = o agente se afastou isso além da garra, a sequência para (m); perde = s sem ver o agente
// até ela desistir; raio = o tamanho dela contra as paredes (m); o dano
// (10/dez, a pedido, bem mais perigosa na perseguição: garrada 40, carga 60, de 100 de vida; na luta do berçário,
// docs/jogo.md, continuam 25 e 35); vida = a vida escondida (o tiro tira: a pistola 3, a escopeta 10 por bago);
// zerada, ela cai atordoada (6 s: ESTADO.atordoada) e levanta com ela cheia
export const MAE = { patrulha: 0.95, vai: 1.8, caca: 4.3, bote: 5.6, erra: 0.4, portaAbre: 1.2, vira: 4.5, freia: 1, mira: 0.45, garra: 2.4, direto: 6, agarraDe: [3.5, 15], agarraPrimeira: 2.5, agarraCada: 8, corte: 0.2, encosta: 0.9, foge: 1, perde: 12, raio: 0.4, danoGarra: 40, danoAgarra: 60, puxaEspera: 1, puxa: 1.5, pes: 0.85, solta: 100, soltaPistola: 3, engole: 1.4, vida: 500 }

// a luz da lamparina (player/lamparina.ts) nos fantasmas: ergue = a partir de quanto erguida o feixe vale (0..1); corpo =
// a meia largura do corpo (m: o feixe pega mesmo com só um pedaço dele dentro)
export const LUZ = { ergue: 0.6, corpo: 0.45 }

// os espectrais das caixas e as crias do Devora espectros (Espectrais.tsx; a caixa em maps/entidades.ts): ve = a que distância (m) quem patrulha nota o
// agente (sem nada no meio); perde = longe assim (m) por `semVer` s, ele desiste e volta a patrulhar; escondido = s sem
// ver o agente (uma parede, uma porta fechada, outro andar) até desistir também; olhar = de quantos em quantos s cada um
// confere se vê (não a cada quadro: são vários); patrulha = o raio
// (m) em volta da caixa onde ele anda; pausa = s parado em cada ponto da patrulha; andarSombra = a vontade de andar da
// Sombra patrulhando (0..1 da caçada); andarAsa = m/s da Asa patrulhando; voo = a altura da Asa patrulhando (m acima da
// caixa); nasce = s entre um e outro quando a caixa solta mais de um; some = s até o estourado sair de cena; andar = o
// agente mais alto ou mais baixo que isso (m) está em outro andar (a caixa não ativa, ninguém vê nem ataca; um andar
// tem 3,5 m: no meio da escada ele já está fora)
export const ESPECTRAIS = {
  vida: { sombra: 60, asa: 50 }, // a vida de cada um (a Asa espectral: 50, 26/nov; a Asa sombria da Demo · Intro continua com 40)
  ve: 10, perde: 15, semVer: 3, escondido: 5, olhar: 0.25, patrulha: 6, pausa: [1.5, 3.5] as const, andarSombra: 0.6, andarAsa: 1.4, voo: 2, nasce: 0.6, some: 2, andar: 1.5,
}

// o inimigo aprimorado (26/nov): só os que não são capturáveis (a Sombra e a Asa espectral, das caixas e as crias do
// Devora). chance = a chance de um nascer aprimorado (a caixa pode mandar sempre ou nunca: maps/entidades.ts); vida =
// quantas vezes a vida; dano = quantas vezes o dano; ritmo = quantas vezes mais rápido (andar, voar, atacar: o relógio
// dele anda mais depressa); tamanho = o corpo maior, para o jogador ver que é outro
export const APRIMORADO = { chance: 0.05, vida: 2, dano: 1.25, ritmo: 1.25, tamanho: 1.18 }

/** A dois (as demos com um amigo; docs/teste-online.md): a vida dos espectrais vezes quanto, quantos retratos por segundo
 *  o host manda e a cada quanto (s) cada espectral da horda escolhe de novo quem caça (o jogador mais perto). */
export const DOIS = { vida: 1.5, retrato: 15, troca: 0.5 }

// o entulho com ectoplasma (Entulhos.tsx; a aba Entidades, maps/entidades.ts): vida = quanto aguenta (qualquer arma;
// cada acerto solta energia espectral, como num inimigo); raio = o tamanho dele contra o agente e os inimigos (m); caixa =
// as meias medidas onde a bala acerta (m, do chão para cima: y é a meia altura); chance = a chance de sair um espectral
// ao quebrar; asa = dessas vezes, a chance de ser a Asa (senão a Sombra); pulso = o brilho da gosma (ritmo em rad/s, o
// mínimo e o máximo: o chamariz de que ele quebra); treme = o tranco ao levar um tiro (s); estouro = quantos pedaços
// voam; poca = a poça de ectoplasma que fica (m de raio; s abrindo, parada e secando)
export const ENTULHO = { vida: 50, raio: 0.5, caixa: [0.5, 1.05, 0.5], chance: 0.5, asa: 0.4, pulso: { ritmo: 3.2, min: 0.55, max: 1.6 }, treme: 0.18, estouro: 60, poca: { raio: 1.15, cresce: 0.25, fica: 4, seca: 2 } }
// a parede rachada (Rachadas.tsx; uma porta do tipo 'rachada' no mapa, pela ferramenta de aberturas): vida = quanto
// aguenta (cada acerto solta energia, como num inimigo); caixa = as meias medidas onde a bala acerta (m: ao longo da
// parede, a meia altura do vão, atravessando); pulso = o brilho das fendas, que pulsa do quase apagado ao forte (ritmo em
// rad/s, o mínimo e o máximo; o forte dura pouco: o chamariz); estouro = quantos pedaços voam ao quebrar
export const RACHADA = { vida: 50, caixa: [0.5, 1.05, 0.2], pulso: { ritmo: 3, min: 0.12, max: 1.8 }, estouro: 70 }
// Os quebráveis (Quebraveis.tsx; 10/dez): o vaso de porcelana e o caixote de madeira, grandes no chão e pequenos em cima
// dos móveis (o editor põe o pequeno no tampo do móvel embaixo). Quebram com tiros, como o entulho, mas sem segurar a luta:
//   vida = de cada tamanho; raio = a colisão dos grandes (m; os pequenos não seguram ninguém); caixa = as meias medidas
//   do alvo (m: largura, altura, fundo); item = a chance de soltar um item (os cartuchos ou o kit: itens/numeros.ts, SOLTA);
//   inimigo = a chance de sair um espectral básico; pulso = o brilho das rachaduras (mais leve que o entulho e a parede);
//   estouro = quantos pedaços voam; treme = s do tranco do tiro
export const QUEBRAVEL = {
  vida: { grande: 20, pequeno: 6 },
  raio: { vaso: 0.32, caixote: 0.48 },
  caixa: {
    vaso: [0.3, 0.5, 0.3], 'vaso-pequeno': [0.13, 0.21, 0.13],
    caixote: [0.45, 0.45, 0.45], 'caixote-pequeno': [0.2, 0.2, 0.2],
  } as Record<string, [number, number, number]>,
  item: 0.2, inimigo: 0.02,
  pulso: { ritmo: 2.2, min: 0.35, max: 1 },
  estouro: { grande: 40, pequeno: 16 },
  treme: 0.16,
}

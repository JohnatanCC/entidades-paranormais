// Os números das armas (os mesmos da tabela T do laboratório e do docs/jogo.md), num lugar só: a cadência, o que o tiro
// faz no corpo e na arma, a munição (as balas da escopeta e a sobrecarga da pistola), a bala e o que ela deixa onde bate.
export const TIRO = {
  pronto: 0.85, // quanto da mira precisa estar levantado para sair o tiro (atirar sem mirar levanta a arma antes)
  //   cadencia = s entre tiros (segurando o botão); coice = quanto o cano sobe (rad); recua = quanto a arma vem para trás (m);
  //   volta = quão rápido o coice passa (por s); clarao = quanto tempo o clarão fica no cano (s)
  //   tamanho = o comprimento do clarão (m); cor = a do clarão
  pistola: { cadencia: 0.2, coice: 0.22, recua: 0.03, volta: 10, clarao: 0.05, tamanho: 0.16, cor: '#ffb050' }, // o plasma (a cor ainda é a da brasa antiga: decide na etapa das armas)
  escopeta: { cadencia: 1.0, coice: 0.45, recua: 0.06, volta: 4.5, clarao: 0.07, tamanho: 0.26, cor: '#f4ead6', // as fagulhas do Demantino
    bomba: { apos: 0.3, dura: 0.4 } }, // a mão esquerda puxa a bomba depois do tiro: começa em `apos` s e dura `dura` s
  // a Besta espectral (26/nov): a cadência é o tempo de armar de novo (não tem recarga); o clarão azul da luz espectral
  besta: { cadencia: 0.8, coice: 0.3, recua: 0.05, volta: 6, clarao: 0.06, tamanho: 0.22, cor: '#8fe0ff' },
}

// A munição (weapons/municao.ts), decidida em 12/nov (docs/jogo.md): a escopeta conta as balas; a pistola nunca acaba,
// mas esquenta
export const MUNICAO = {
  //   balas = quantas cabem; porBala = s de recarga por bala que falta (cada uma vale assim que entra); auto = s depois da
  //   última bala até recarregar sozinho; inicio = s até o cartucho chegar em cima da câmara (as balas começam depois);
  //   fim = s depois da última bala (o cartucho some, a mão volta e puxa a bomba)
  //   reserva = os cartuchos de Demantino fora do cano (10/dez: a munição deixou de ser infinita): com quantos começa (e o
  //   mínimo ao voltar da queda) e quantos cabem; a recarga tira daqui (sem reserva, não recarrega)
  escopeta: { balas: 4, porBala: 1, auto: 0.35, inicio: 0.5, fim: 0.35, reserva: { inicio: 12, max: 24 } }, // 13/nov: 1 s por bala (era 1,5; inicio 0,7 e fim 0,45)
  //   tiro = quanto esquenta por tiro (0..1); pausa = s sem atirar até começar a esfriar (atirando sem parar, não esfria);
  //   esfria = por s, e esfriaRapido depois de `espera` s sem atirar; cheia, trava `trava` s e volta em `volta`
  pistola: { tiro: 0.025, pausa: 0.35, esfria: 0.08, esfriaRapido: 0.25, espera: 2, trava: 5, volta: 0.3 },
  // a energia espectral (10/dez: era a munição da besta, até 100): a Proteluz gasta (o tiro carregado, a granada de luz);
  // inicio = com quanto começa e max = quanto cabe (ela volta com as orbes: ORBE, embaixo; e cheia ao voltar da queda)
  espectral: { inicio: 50, max: 50 },
  // a besta (fora da roda desde 10/dez, para ser refeita): porTiro de energia espectral por virote
  besta: { porTiro: 5 },
}

// A bala (weapons/bala.ts; a etapa 4b): os números da tabela do docs/jogo.md. vel = m/s; dano por bala; n = quantas
// saem de uma vez (a escopeta: os bagos) e o leque (rad: o quanto cada uma desvia do centro); tam = o comprimento do
// risco que ela deixa no ar (m). alcance = até onde ela vai (m); passo = de quanto em quanto a conta procura a parede (m)
export const BALA = {
  pistola: { vel: 40, dano: 3, n: 1, leque: 0, tam: 0.45 }, // dano: por tiro (26/nov: era 5)
  escopeta: { vel: 46, dano: 10, n: 5, leque: 0.065, tam: 0.3 }, // dano: por bago (26/nov: era 15)
  besta: { vel: 80, dano: 30, n: 1, leque: 0, tam: 0.9 }, // o virote de luz: rápido e reto (26/nov)
  alcance: 60, passo: 0.2,
}
// As orbes de energia espectral (weapons/orbes.ts; 26/nov): cada bala que acerta um inimigo solta uma. vale = quanta
// munição espectral ela dá; vida = s até sumir; ima = de quão perto o agente a puxa (m) e pega = onde ela é absorvida (m);
// espera = s até poder ser puxada (para dar tempo de ver saltar); vel = m/s voando até ele; salto e peso = o pulo ao
// nascer (m/s, m/s²); altura = onde fica boiando acima do chão (m); tam = o tamanho (m); max = quantas cabem na cena
export const ORBE = { vale: 0.5, vida: 15, ima: 2.4, pega: 0.5, espera: 0.35, vel: 6, salto: 1.6, peso: 6, altura: 0.35, tam: 0.09, max: 80, cor: '#8fe6ff' }

// O tiro carregado da Proteluz (weapons/luz.ts; 10/dez, a pedido): segura o esquerdo e solta. minimo = s até poder sair
// (soltou antes, não sai nada); maximo = s da carga cheia (chegou, sai sozinho). Do mínimo ao máximo, o dano vai de dano a danoMax, a
// velocidade de vel a velMax (m/s, numa curva: a carga cheia sai bem mais rápida) e o tamanho da bola de tam a tamMax (m). Explode no que tocar: area de dano a todos
// até raio m (quem ela pegou leva os dois). custo = a energia espectral por tiro; cor = a da luz; explosao = s que a
// explosão fica no ar, o tamanho dela (m) e a força (aditiva: mais que isso estoura a tela); halo = o quanto o halo da bola tremula
export const LUZ = { minimo: 0.8, maximo: 1.4, dano: 35, danoMax: 55, area: 10, raio: 2.2, vel: 18, velMax: 52, tam: 0.14, tamMax: 0.24, custo: 3, cor: '#7fd8ff', explosao: { dura: 0.4, tam: 1.8, forca: 0.5 }, halo: 0.15 }

// A granada de luz da Proteluz (weapons/granada.ts; 10/dez, a pedido): o Q com ela na mão. custo = a energia espectral;
// dano em todos até raio m; sai da mão a vel m/s na direção da mira, mais sobe m/s para cima, e cai pesada (peso, m/s²:
// a gravidade dela, bem mais que a do mundo: é para usar de perto). No chão quica (quica = quanto da velocidade volta;
// atrito = quanto do deslize fica) e explode `espera` s depois de cair, ou na hora ao tocar um inimigo; vida = s até
// explodir de qualquer jeito. tam = o tamanho (m); recarga = s até poder jogar outra; solta = s do Q até sair da mão (o
// braço armando); explosao = o tamanho da explosão (1 = a do tiro carregado); atritoParede = o deslize que fica ao bater
// numa parede; somQuique = a força (m/s) a partir da qual o quique soa; para = abaixo dessa velocidade (m/s) ela para de
// quicar; pisca = o ritmo do pisca (rad/s), de quando cai até explodir
export const GRANADA = { custo: 15, dano: 50, raio: 3, vel: 9, sobe: 3.5, peso: 24, quica: 0.32, atrito: 0.55, espera: 1.5, vida: 6, tam: 0.11, recarga: 0.7, solta: 0.19, explosao: 1.7,
  atritoParede: 0.8, somQuique: 1.5, para: 0.6, pisca: [8, 48] as [number, number] }

// O que a bala deixa onde bate (weapons/impacto.ts): as faíscas (quantas, quanto vivem, a velocidade) e a marca
// queimada na parede ou no chão (quanto fica, o tamanho, m)
export const IMPACTO = { faiscas: 6, vida: 0.3, vel: 3.5, marca: { fica: 8, tam: 0.16 } }

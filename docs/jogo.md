# O jogo: o que já está decidido

**Agentes CROS** (o nome do jogo, decidido em 17/nov; antes era "Entidades Paranormais") é um jogo de **ação com terror em terceira pessoa** (inspirado no Ghosthunter de PS2).
Você é **Matheus Moura**, agente da **C.R.O.S.** (a organização que captura entidades). Você enfraquece os fantasmas
a tiro e os prende com a armadilha. Cenário e personagens em blocos com textura em pixel (ver "A identidade visual").

## A direção (9/nov/2026)

- **Inspirações:** Ghosthunter (PS2) no tom e na captura; Resident Evil 4 na gameplay (câmera sobre o ombro, mirar parado ou devagar).
- **As vistas (10/dez):** a câmera é **por cima do ombro, fechada** (1,45 m atrás, campo de 52°; era 2,5 m e 60°) ou em
  **primeira pessoa** (nos olhos, a cabeça escondida, os braços do próprio modelo, sem braços feitos para ela). A tecla
  **V** troca, e a escolha fica salva nas configurações. Em primeira pessoa o corpo vira com a câmera, e na cambalhota,
  caído ou engolido a câmera sai sozinha para o ombro e volta quando acaba. A dois, cada um escolhe a sua; o outro
  sempre vê o corpo inteiro. Os números: `CAMERA` e `PRIMEIRA` em `src/game/player/numeros.ts`.
- **A sensação da luta (10/dez; `src/game/tempo.ts`, os números em `LUTA`, `src/game/player/numeros.ts`):**
  - **a pausa no impacto:** tudo quase para por um instante no tiro da escopeta que acerta, no tiro que estoura um
    inimigo ou deixa o fantasma fraco, e no golpe que pega o agente;
  - **o marcador de acerto:** um X que abre no meio da tela quando a bala pega; maior e âmbar quando o tiro decidiu;
  - **a esquiva perfeita:** o golpe que pega a cambalhota nos primeiros 0,2 s (esquivou no último instante) deixa os
    inimigos a 30% da velocidade por 0,7 s e as balas valem 1,5 vez; a tela mostra "esquiva perfeita" e as bordas
    esfriam. Uma a cada 1,5 s. A dois, a câmera lenta não vale (o host manda nos inimigos dos dois): fica o dano a mais.
- **A Proteluz (10/dez; `src/game/player/proteluz.ts`, o modelo em `modelos/armas/proteluz.bbmodel`, os números em
  `PROTELUZ`):** o bracelete dourado em cada punho, ferramenta padrão do agente (um objeto à parte do modelo dele).
  Segurando o **X** ele defende: a mão esquerda sobe na frente do rosto, anda devagar virado para onde olha e não atira.
  - **o bloqueio:** o golpe que vem da frente perde metade do dano e gasta fôlego; sem fôlego, a guarda cai e só volta
    depois de 1,2 s. O golpe pelas costas pega inteiro;
  - **o parry perfeito:** o golpe que chega até 0,25 s depois de erguer a guarda é absorvido: a pausa no impacto, a onda
    de luz dourada, "parry perfeito" na tela. A onda empurra os espectrais a até 4,5 m e deixa atordoado (2,5 s, parado,
    o golpe cortado) quem bateu; o projétil que vem de longe não atordoa ninguém;
  - a dois, a onda vale nos dois (quem manda nos espectrais é o host) e o outro vê a guarda e a onda;
  - **depois:** os golpes que não dá para defender (com o aviso vermelho) e a Mãe e o Mestre reagindo à onda.
- **A Proteluz como arma (10/dez, a pedido):** ela entra na roda de armas (embaixo, no lugar da besta) como a forma de
  fazer magias com a **energia espectral** (até **50**; as orbes dos acertos continuam enchendo; o medidor azul em % fica
  ao lado do Q no HUD). Empunhada, é uma **troca temporária**: a mão direita fica livre, aberta na frente para conjurar,
  o par principal e secundária fica guardado e o Q vira a granada de luz; escolher uma arma na roda volta o par de antes
  (o kit não tira a Proteluz da mão). O parry funciona também **segurando o botão direito**. As três etapas:
  - ✅ 1 (10/dez): a energia até 50 e o medidor; a Proteluz na roda; a pose de conjurar; o parry no botão direito;
  - ✅ 2 (10/dez): **o tiro carregado** (o esquerdo): segura e solta (a mão abre, a luz junta na palma; o tinido em 0,8 s; a mira circular enche com a carga; na carga cheia, 1,4 s, sai sozinho e a bola sai bem mais rápida; segurando o botão, a próxima já começa a carregar; soltou, o soco de luz); a partir de 0,8 s sai uma bola de energia que explode no
    contato numa área pequena (35 de dano + 10 na área); segurando até 1,4 s, ela sai mais rápida e mais forte, até 55
    (+ 10); solto antes de 0,8 s, não sai nada. Cada tiro gasta 3 de energia (era 1). A área (2,2 m) pega cada inimigo uma vez;
    quem a bola pegou direto leva os dois (até 65). Em primeira pessoa, a mão da Proteluz sobe para aparecer na tela, e as armas ficam meio levantadas parado (para se ver o que está na mão). Defender, esquivar e cair cortam a carga. A dois, o outro vê a bola;
  - ✅ 3 (10/dez): **a granada de luz** (o Q, com a Proteluz na mão; o braço arma e joga, ela pisca cada vez mais rápido, quica pesada, e a explosão faz a tela tremer; 3 m de raio; sem energia, o Q do HUD fica apagado): arremessada, com física pesada (de perto); explode no contato com
    um inimigo ou 1,5 s depois de cair, com 50 de dano na área; gasta 15 de energia.
- **O HUD some explorando (10/dez):** depois de 4 s sem nada acontecer ele some devagar; volta ao mirar, atirar,
  recarregar, levar golpe, curar, trocar de arma ou cair, e fica na tela com o agente machucado.
- **A demo é o capítulo 1 inteiro**, jogável do começo ao chefe. A história ainda vai crescer.
- **Capítulos:** a cada chefe derrotado a mansão muda, porque ela se alimenta dos fantasmas. Na prática, cada capítulo é um mapa.
- **Mais tarde:** versão para celular, e talvez vender ou publicar de graça.
- **A base é o laboratório v130** (`reference/laboratorio.html`, o mesmo de https://claude.ai/artifact/BDUaLP6DmvqwsBXhkdJdYw).

## A história: o portal (12/nov)

Vale sobre `docs/design/historia.md` onde discordarem; os detalhes ainda vão ser pensados.

- **A mansão é um portal para o submundo.** Nela há uma ruptura na realidade, que está crescendo. Uma ruptura abre onde
  houve muitas mortes trágicas, desespero, dor e trauma: o Palacete Monteval e o que a família viveu em 1930.
- **A C.R.O.S. envia três agentes**, o Matheus, a Lara e o Nicolas, com uma ferramenta que repara essas rachaduras. A
  ruptura aumenta e suga os três, e cada um cai num lugar diferente do **submundo**. Para chegar à **mansão do submundo**
  (uma versão distorcida da casa), o Matheus atravessa antes o caminho das ilhas (abaixo).
- **Só o Matheus é jogável** (por enquanto). Ele procura a saída e os outros dois e captura os fantasmas, que **fortalecem
  o portal e a mansão**: a cada chefe capturado a mansão muda (ver "Capítulos" acima).
- **Fantasmas e demônios:** os fantasmas foram gente (a família Monteval) e são os chefes, capturados. Os demônios são
  do submundo, os **Sombrios** (`docs/demonios.md`): os inimigos comuns e o mini-chefe, só destruídos.

## O caminho das ilhas: a chegada ao submundo (12/nov)

> **17/nov:** o caminho das ilhas deixou de ser o tutorial e a Intro do capítulo 1: fica para um conteúdo mais para
> frente. A Intro nova ainda vai ser definida (`docs/lancamento.md`).

Puxado pelo portal, o Matheus cai num lugar do submundo antes da mansão. Ele segue um caminho enfrentando os Sombrios e
**aprendendo as mecânicas**; no fim, um chefe mais difícil, o **Devora almas**, e só depois de vencê-lo ele chega de
verdade à mansão.

- **O lugar:** um vazio com **pedaços de rocha negra flutuando**, como ilhas, e uma **névoa vermelha densa** em volta.
  Há um **líquido preto com partículas vermelhas**: é de onde os demônios surgem.
- **A arena do Devora almas:** uma ilha flutuante bem espaçosa; ele surge do chão dela (nada embaixo da ilha, só o vazio).
  A ilha precisa ser grossa no meio (uma ponta de rocha para baixo, como um iceberg): no salto, o corpo dele desce uns
  9 m dentro dela. E o teto não existe: o salto (a boca passa dos 7 m) cabe.
- **O que encaixa:** é o lugar natural para a Intro reformulada (ensinar aos poucos e terminar num chefe); os Sombrios
  saindo do líquido dão sentido ao "surgir" do Assombrado; a névoa densa é barata e ajuda no celular (esconde o longe).
- **O que pede de novo:** uma ambientação (`submundo`, em `src/maps/ambientes.ts`: a névoa vermelha, a luz baixa e
  avermelhada, sem lua nem luar de janela); a textura da rocha negra e a do líquido preto (as partículas, de leve); as
  rochas flutuantes como objetos do Blockbench; a regra de cair da beira da ilha. O formato do mapa não muda: as ilhas
  são pisos sem paredes.

**Decidido (12/nov):**
- **É o tutorial do jogo**, e o **Devora almas é o chefe dele**: ataques diferentes (`docs/demonios.md`), mas **pouco
  dano**, justamente por ser o tutorial (os números entram com a luta; o engolido de 20 por segundo será revisto).
- **Sem captura no caminho:** nenhum desses demônios é capturado, todos só morrem (estouram). A armadilha e a poça ficam
  para depois do caminho.
- **Não se cai da ilha:** uma barreira invisível na beira das ilhas impede.
- **O mapa é conteúdo novo** no criador de mapas (as rochas como objetos, a textura do líquido, a barreira), sem mudar o
  formato do mapa.

**Para depois (o desenvolvedor decide quando chegar lá):**
- **O mapa do tutorial** no criador de mapas e os **pontos de horda** (os scripts).
- **A arena trancada na horda:** como não há portas, quando uma horda começa um **tornado em volta do cenário** empurra o
  agente para dentro; ele passa quando a horda é derrotada. Cuidado: a luta da Mãe já tem um tornado (o do berçário); os
  dois precisam ser bem diferentes de ver.

**Em aberto:**
- **A Intro antiga e o Glutão:** a instalação da C.R.O.S. deixa de ser o tutorial, e o Glutão deixa de ser o chefe dele.
  Onde os dois entram (se entram) fica para decidir.
- **A Lara e o Nicolas:** cada um caiu num lugar. No caminho o Matheus está sozinho; o Nicolas pode falar pelo rádio
  (ele é o da comunicação) e ser a voz que ensina (sugestão).

## A identidade visual (10/nov)

- **Blocos com textura pintada em pixel**: o cenário com 32 px por metro, os personagens com 64 (o rosto com 128), para
  o detalhe do Hytale e não do Minecraft: cabeça em várias peças, cabelo com volume, mãos com dedos, expressões. Detalhe vai na textura, não na forma:
  rosto, roupa, sujeira; piscar e mudar a expressão é trocar um pedaço da textura.
- **Proporções quase realistas** (cabeça só um pouco maior, mãos normais): o estilo em blocos puxa para o "fofo", e o
  terror compensa com a **ambientação mais tensa**: pouca luz, sombras, sons.
- **Fantasmas com formas erradas:** a Mãe alta demais (2,26 m: maior que uma porta), braços longos, cabelo em mechas finas, sem véu, olhos brancos
  de cega, a cabeça virando sem suavizar; o Glutão inchado, com a boca rasgando o tronco; os Sombrios, de matéria
  escura com capuz vermelho, pingando em cubos (`docs/demonios.md`). Olhos que brilham no escuro.
- **Animação:** partes rígidas que giram nas juntas (como no laboratório), feita em código, ligada às ações do jogo.
  Os dedos fecham por poses (solta, punho, aberta, segurar, guarda com o indicador fora do gatilho, apontar) e o rosto tem expressões (neutra, esforço, medo,
  dor, raiva, surpresa), com piscar e o olhar passeando; as mechas do cabelo balançam com física simples (a gravidade
  e o tranco da cabeça, com limites para não entrar na cabeça) (`src/game/player/maos.ts`, `rosto.ts` e `src/game/corpo/molas.ts`).
- **Andar e correr** (refeitos em etapas, a partir de 11/nov):
  - **A. O andar ✅ (11/nov)** (`src/game/player/passada.ts`, os números em `ANDAR`, `numeros.ts`): no lugar das ondas
    simples do laboratório, as curvas de uma passada de verdade, da biomecânica, para o quadril, o joelho e o tornozelo:
    o calcanhar toca com a ponta para cima, o joelho dobra um pouco recebendo o peso, o pé assenta, o calcanhar sobe e a
    ponta empurra; no ar o joelho dobra bastante e a ponta sobe (o pé não raspa). O quadril gira com a perna da frente,
    cai do lado da perna no ar e vai para o lado do pé de apoio; o tronco desfaz o giro e a queda. Os braços vão com a
    perna do outro lado, um pouco atrasados, o cotovelo dobrando mais na frente. O tamanho do passo foi medido para o pé
    de apoio não escorregar (de 0 a 3%; antes, 25 a 50%) e acompanha o comprimento da perna de cada personagem. Como o
    andar do jogo é rápido (2,4 m/s), o passo é largo: quase 3 passos por segundo.
  - **B. A corrida ✅ (11/nov)** (as curvas em `passada.ts`, os números em `CORRER`): o pé toca com o joelho já
    dobrado, que dobra mais recebendo o peso e estica empurrando; o voo, com os dois pés no ar; no balanço o calcanhar
    sobe perto do glúteo e o joelho vem alto. O corpo inclinado para a frente, os braços bombeando com o cotovelo perto
    de 90°, os ombros girando contra o quadril. A altura do corpo é desenhada: desce um pouco no meio do apoio, sobe no
    voo (7 cm de sobe e desce, sem trancos). A passagem do andar para a corrida mistura as duas curvas.
  - **Os pés presos no chão ✅ (11/nov, adiantado da etapa C, porque sem ele a corrida escorregava 60%)** (`pes.ts`):
    o ponto da sola que toca o chão (o calcanhar, depois a ponta) fica onde tocou, e a perna se ajusta (IK de dois
    ossos, como a mão na arma). Medido: o pé de apoio escorrega 2% andando e correndo, e a sola fica no chão (afunda
    0,3 cm). Vale para todos os personagens com o esqueleto do agente.
  - **C. As transições ✅ (11/nov)** (os números em `TRANSICAO`, `numeros.ts`): o corpo inclina para a frente ao
    arrancar (até uns 7°) e para trás ao frear; correndo numa curva, deita para dentro dela (13° numa curva fechada).
    Parando, a perna no ar termina o passo até tocar o chão: ele para com os dois pés juntos, em qualquer ponto do passo.
    **Andando de lado e de costas** (só mirando: o corpo olha para a câmera): de costas, a passada roda ao contrário; de
    lado, as pernas dão o passo virado até 34° para o lado do movimento, e o resto o pé preso acompanha abrindo a coxa;
    no balanço, o pé sai de onde ficou preso e vai até onde a curva quer, num arco por cima. Medido: o pé de apoio
    escorrega de 0 a 0,05 m/s em qualquer direção. De lado as pernas cruzam um pouco no passo (como num passo de lado
    com cruzada).
- **Parado** (`src/game/player/parado.ts`, os tempos em `numeros.ts`): a respiração mais funda e o peso passando de uma
  perna para a outra; depois de 8 a 15 s parado, um gesto sorteado (nunca o mesmo duas vezes seguidas): olhar em volta
  (os olhos chegam antes da cabeça), ajustar a alça da mochila, conferir a bolsa do cinto, abrir e fechar a mão.
  Andar, esquivar ou trocar de arma corta o gesto na hora. Cada estado tem os seus gestos:
  - sem arma: os quatro acima;
  - **com a pistola:** a mão na guarda com o indicador esticado por fora do gatilho, e a arma nunca parada de todo (o
    braço e o pulso derivam devagar); gestos: olhar em volta (o peito vira mais e o braço sobe, a arma acompanha o
    olhar), conferir o frasco (a pistola sobe deitada na frente do peito, o frasco virado para os olhos) e girar o pulso.
  - ~~com a armadilha~~ (saiu em 18/nov com a lamparina: a lanterna na mão direita, os gestos de levantar até o rosto e
    de girar pela alça). O vidro não ilumina
    o rosto: seria uma luz a mais na cena, pesada no celular (fica para quando o jogo tiver a luz dele).
  - **com a escopeta:** parado mais de 1,2 s, ele apoia a escopeta no ombro direito (o cano para cima e para trás, a
    mão no cabo); andou, ela volta para as duas mãos em menos de meio segundo. Gestos: olhar em volta, conferir a
    câmara de sal (traz a arma deitada na frente do peito, o vidro virado para os olhos) e puxar a bomba até a metade.
  O relicário do traje ainda não está no modelo: quando entrar, ganha o gesto de tocar nele.
- **Ver modelos** (Modo desenvolvedor): o personagem de perto, com animações, expressões, mãos, a arma na mão, os gestos
  de parado (botões para ver na hora), mirar e atirar, e a luz do jogo; e cada arma e objeto sozinho.
- **Modelos no Blockbench**: o desenvolvedor modela e pinta; o jogo lê o `.bbmodel` direto. Passo a passo em
  `docs/blockbench.md`. Os objetos do cenário e as armas também (decidido em 10/nov); o Editor de modelos saiu do plano.
- **A imagem é limpa** (decidido em 11/nov): o filtro PS1 e o "suave" saíram do projeto. No lugar entrou a iluminação do
  jogo (a ambientação de cada lugar, os níveis de qualidade): `docs/iluminacao.md`.

## O objetivo de cada capítulo

Cada fantasma fica preso à casa por **objetos ligados a ele**. O agente procura esses objetos pelo mapa e os **destrói**.
O número de objetos e os lugares variam de fantasma para fantasma.

## Capítulo 0: até o portal (17/nov)

**Começa com duas cenas** (18/nov, `docs/cenas.md`): primeiro o escritório do Victor, onde o Matheus ganha uma equipe fixa e o alarme o chama ao andar de contenção;
depois a instalação com o alarme tocando, que termina no ectoplasma escorrendo debaixo de uma porta de contenção e na
Lara e no Nicolas esperando por ele no elevador (a ordem mudou em 18/nov). **Depois, na instalação da C.R.O.S.** (17/nov), a introdução e o **tutorial inicial**: é ali que o jogador aprende a
andar, mirar, atirar e capturar. Depois a C.R.O.S. manda o Matheus, a Lara e o Nicolas ao Palacete Monteval, e a ruptura
suga os três para o submundo. Termina quando eles entram no portal. A instalação já existiu no laboratório (a demo Intro
abaixo, `docs/design/intro.md`), e o catálogo do criador de mapas já tem as texturas e os móveis dela.
**A direção do capítulo** (19/nov, reformulada no mesmo dia) está em `docs/direcao-cap0.md` e vale sobre este resumo:
começa pelo alarme (sem a cena do escritório), o tutorial com a equipe até o Glutão, o Victor e a van, o Palacete
abandonado e sem combate, e o porão, onde a Mãe alimenta o portal e o tiro do Matheus a joga nele com os três.

**O menu muda a cada capítulo** (17/nov, como no Poppy Playtime): mostra o capítulo mais adiantado a que o jogador
chegou, com a música dele (`docs/musicas.md`).

## Capítulo 1: a Mãe

**O começo (decidido em 17/nov):** depois que a ruptura suga os três agentes para o submundo, o Matheus aparece **dentro
da mansão** (a versão do submundo): é **arremessado para fora de um armário**, num quarto. Pelo rádio ele fala com a
Lara e o Nicolas e os três tentam entender onde estão. Depois ele entende o objetivo: destruir os objetos que prendem o
fantasma à casa (e fortalecem o portal) e capturá-lo. O armário combina com a história: a Celina abria todos os
armários da casa, um por um, procurando o filho (`docs/design/historia.md`). **Em aberto:** qual quarto (longe da sala
de costura, onde a Mãe começa; sugestão: o quarto de hóspedes, no andar de cima).

- **Chefe:** a Mãe. O berço é o último objeto, e a luta final é a do berçário (abaixo).
- **Na mansão, a Mãe é imortal:** só dá para atordoá-la. Quando ela está perto, toca a **música de perseguição** (`docs/musicas.md`).
- **Os 3 objetos:** a foto do filho; a pelúcia de gato que era do filho; o berço, por último: o berçário só abre com uma
  **chave** achada antes.
- **No mapa, ela é uma perseguidora** (como o Mister X do Resident Evil 2): anda pela casa, **escuta o barulho** que o
  agente faz e vem atrás. Não pode ser derrotada fora da luta: com dano suficiente, fica **atordoada** por um tempo.
  O laboratório já tem a base disso: a patrulha cantarolando, a pausa em que ela escuta e a caça (voz, respiração, grito).
- **Salas seguras:** o agente cria uma área protegida com sal e runas, onde os fantasmas não entram. Detalhes depois.

- **A mansão:** a planta está em `docs/mansao-cap1.md` (aprovada em 9/nov).

**Decidido (9/nov):**
- A chave só aparece depois que a foto e a pelúcia forem destruídas (senão o jogador vai direto ao chefe).
- Os objetos têm lugar fixo na demo; o sorteio entre alguns lugares vem depois (a rouparia já tem três armários para isso).
- A luta do berçário é em outro mapa (`bercario-cap1`): a porta do berçário troca de mapa.

**Em aberto (decidir antes de montar o capítulo):**
- Destruir a foto e a pelúcia muda a Mãe (menos vida, outro comportamento) ou só libera o caminho?
- ~~Quanto tempo ela fica atordoada.~~ **Decidido em 18/nov:** a vida dela na mansão **não aparece** (a barra só aparece
  nas lutas de chefe); zerada, ela cai **atordoada** (a animação, 6 s) e, quando levanta, **a vida volta cheia**: ela
  nunca morre fora do berçário e continua uma ameaça no mapa. Levar tiro sem ter visto o agente a acorda (ela grita e
  caça). A vida: 300 (60 tiros da pistola, uns 4 da escopeta de perto), em `src/game/entidades/numeros.ts` (MAE).

**Decidido (9/nov):** o barulho que a Mãe escuta **não vem do piso**. Vem de quebrar objetos, abrir porta com força e
atirar. Mais tarde entra **agachar / esgueirar-se** (andar sem fazer barulho).

Este arquivo resume o que foi **jogado e aprovado na demo Intro do laboratório** (versão v130).
Os números vêm de `reference/laboratorio.html`; se um número aqui e no laboratório não baterem, vale o laboratório.
Os textos longos de design (história, mansão, intro) estão em `docs/design/` (cópias do documento de design).

## Personagens

| Quem | Papel |
| --- | --- |
| Matheus Moura | O agente (jogador). Traje "Selado": runas que acendem com a sobrecarga, relicário, frascos, cartuchos de sal |
| Lara | Agente da C.R.O.S., a batedora: vai na frente com a lanterna. Modelo próprio (`modelos/lara.bbmodel`, ver `docs/blockbench.md`), com o esqueleto do agente |
| Nicolas | Agente da C.R.O.S., o novato: confiante demais, decide sozinho, fala pelo rádio. É o que entende de fechar portais (19/nov: no porão, é o aviso dele que o Matheus ignora). Modelo próprio (`modelos/nicolas.bbmodel`, ver `docs/blockbench.md`), com o esqueleto do agente |
| Leonardo | Personagem secundário, para mais tarde: **o ocultista da C.R.O.S.** (17/nov: tomou o lugar do Victor, com a função e a roupa dele), sente e bane fantasmas com magia, sem armas. Cabelo azul-escuro até o pescoço, heterocromia (um olho prateado, o outro preto), pele pálida. Modelo em `modelos/leonardo.bbmodel` |
| Victor | **O chefe do departamento do Matheus** (18/nov; ficou guardado de 17 a 18/nov). Aparece na cena 1 do capítulo 0 (`docs/cenas.md`): cobra os fracassos do Matheus e dá a ele uma equipe fixa. Veste a roupa de gerente: camisa social branca, gravata azul-marinho, calça social e cinto (18/nov). Modelo em `modelos/victor.bbmodel`. A função de ocultista e o sobretudo ficaram com o Leonardo |
| A central | Voz no rádio, com chiado |

**O Leonardo, o ocultista** (era o Victor até 17/nov; só o modelo): o que ele faz no jogo ainda não está decidido. Os pontos que precisam de
resposta antes, porque mexem no que já está decidido:
- **Banir e capturar:** o fantasma menor estoura e o maior vira poça e é capturado. Se o Leonardo banir um chefe, ele
  pula a captura, que é o coração do jogo. Uma saída: banir vale só para os menores, e nos maiores ele ajuda (prende,
  enfraquece, segura a poça), mas quem captura é a armadilha.
- **Sentir fantasmas:** cabe como mostrar o que está escondido (um fantasma invisível, o caminho de um que fugiu).
- **Sem armas:** se ele for jogável, precisa de controles e de um HUD próprios (o de hoje é das armas). Como aliado,
  sem IA de combate, como a Lara e o Nicolas, só os gestos e os efeitos nas cenas.

**A farda da C.R.O.S.** (decidido em 11/nov): os agentes vestem o mesmo corte, o do Matheus (a jaqueta fechada de
gola alta com lapelas, as alças pela frente, o cinto com bolsas, as joelheiras, as botas altas, a faixa dourada no
punho); **a cor e o equipamento mudam com a função**. O Matheus (captura): azul, os frascos e os cartuchos. O Nicolas
(comunicação e mecânica): vermelho-escuro desbotado, o rádio de campanha, o monofone, o medidor, as ferramentas e as
luvas de trabalho. A Lara (batedora) fica com a roupa própria (o colete de lona e a gola alta), fora da farda
(decidido em 11/nov): quem vai na frente se veste mais leve.

Lara e Nicolas **não têm IA de combate**: seguem uma rota marcada 4–6 m à frente, param nas portas virados para o jogador,
não colidem com ele, e só "lutam" nas cutscenes. Usam a mesma animação de andar do agente (pés plantados, braços, cabeça).

## O agente

| | Valor |
| --- | --- |
| Vida | 200 (o HUD mostra em **%**) |
| Andar / correr / mirando | 2,4 / 4,6 / 1,45 m/s (aceleração 16, freio 22) |
| Fôlego | 6 s de corrida, volta em 1,4× |
| Esquiva (Espaço) | 2,7 m em 0,5 s, invulnerável de 0,03 a 0,34 s, recarga 0,7 s |
| Invulnerável depois de dano | 0,9 s |
| Kit médico (F) | cura 60. **A cada 1:30 nasce 1 kit, mas só se você estiver com 0.** Começa com 3, no máximo 5; caindo, volta com pelo menos 3. Na Demo · Intro: +1 kit por onda limpa (KITS em `player/numeros.ts`) |

## As armas

Mudado em 12/nov: a pistola nunca acaba, mas esquenta; a escopeta é forte, mas a munição é contada. O jogador decide
quando gastar um cartucho, e a pistola cobre o resto sem deixá-lo parado. **O ritmo é dinâmico** (decidido em 12/nov): a
luta não é para ser lenta; os ataques dos inimigos são legíveis para o jogador entender, desviar e atacar.

| Arma | Atalho | Tiro | Dano | Limite |
| --- | --- | --- | --- | --- |
| Pistola de plasma | Q | a cada 0,2 s, bala a 40 m/s | 3 (26/nov; era 5) | **sobrecarga**: +2,5% por tiro; cheia, trava por 5 s. Munição infinita |
| Escopeta de Demantino (o ferro extraído dos objetos amaldiçoados) | Q | a cada 1 s, 5 bagos em leque 0,065, 46 m/s | 5 × 10 (26/nov; era 15) | **balas**: 4 no cano; **a recarga leva 1 s por bala que falta** (4 = 4 s), e cada bala vale ao entrar. Sem sobrecarga |
| Besta espectral (26/nov; a primeira arma do jogo novo) | Q | **não recarrega: arma de novo sozinha em 0,8 s**; um virote de luz a 80 m/s, reto | 30 | **munição espectral**: 5 por virote; começa com 100 (20 virotes) e volta com **as orbes de energia** (0,5 cada: embaixo); cheia ao voltar da queda |
| A lamparina (a armadilha reformulada) | C (liga e desliga, 26/nov) | **feita em 18/nov:** na cintura, sempre acesa (a luz amarelada em volta); com o C, erguida para a frente, com o feixe que afasta o Mestre; a captura absorvendo feita em 26/nov (`docs/demonios.md`, "A captura"). Não fica no Q | — | — |
| Kit médico | F | — | cura 60 | — |

**A Besta espectral (26/nov, a pedido):** **fora da roda desde 10/dez** (vai ser refeita; o código e o modelo ficam). Vai com as duas
mãos, como a escopeta (a esquerda no apoio; mirando, a coronha no ombro), mas não vai ao ombro parada. No lugar da corda,
uma **travessa de luz** que, depois do tiro, volta pelo trilho até a trava em 0,8 s, com o **virote de luz** crescendo junto:
é assim que se vê que ela armou. No HUD, o anel enche enquanto arma e a linha diz quantos virotes a munição ainda dá; sem
munição, "Sem munição espectral.". O modelo é `modelos/armas/besta.bbmodel` (de um gerador; dá para retocar no
Blockbench). Os sons: o estalo da trava com a corda de luz zunindo, o clique de quando arma e o virote tinindo onde bate.
Os números em `weapons/numeros.ts` (TIRO, MUNICAO e BALA `.besta`). A dois, o tiro dela aparece para o outro como os das
outras armas.

**As orbes de energia espectral (26/nov, a pedido; `weapons/orbes.ts`, os números em ORBE):** cada bala que acerta um
inimigo solta uma bolinha de luz que vale **0,5 de munição espectral** (mudou o desenho antigo, em que o monstro soltava 2 a 5
orbes de 5 ao morrer). Por tiro e não por dano: a pistola de plasma, que atira rápido e nunca acaba, é quem carrega melhor
(5 tiros por segundo = 2,5 de munição por segundo acertando tudo; um virote custa 5). A escopeta solta uma por bago que
acerta (até 5); a besta, uma por virote. A orbe salta, desce e fica boiando a 35 cm do chão; a 2,4 m do agente voa até ele e
é absorvida (um pingo de vidro); sem ninguém pegar, some em 15 s, piscando no fim. A energia não passa de 50 (10/dez; era 100). A dois, cada
jogador vê e pega as suas (as que as balas dele soltaram): não vão pela rede. Uma malha só, até 80 na cena.

**A recarga da escopeta (decidida e feita em 12/nov; mudada no mesmo dia):** leva **1 s por bala que falta** (1 bala
= 1 s, 4 balas = 4 s; 13/nov: era 1,5 s por bala, e antes 2,5 s fixos) e **cada bala vale assim que entra** na câmara. Para o ritmo continuar
rápido: recarrega andando e correndo; recarrega sozinho 0,35 s depois que a última bala sai, e com **R** antes disso;
atirar vazia também começa. Esquivar, cair ou trocar de arma corta a recarga (ficam as balas que já entraram, e dá
para recomeçar); **um clique novo no gatilho também corta** (e o tiro sai com o que entrou). Segurando o gatilho, a
recarga continua até o fim. Os primeiros 0,5 s são pegar o cartucho; os últimos 0,35 s, puxar a bomba; as balas
dividem o resto. A animação (`src/game/player/recarga.ts`):
- a mão esquerda solta a bomba e vai à bolsa do cinto; puxa o cartucho (`modelos/armas/cartucho.bbmodel`);
- a direita levanta a arma de pé na frente do ombro direito, com a câmara virada para ele: assim a câmera do jogo,
  por cima do ombro, vê a recarga ao lado da cabeça (na frente do peito, o corpo escondia tudo);
- a esquerda segura o cartucho por cima da câmara e as balas, que brilham, vêm uma de cada vez (só as que faltavam):
  cada uma flutua para fora do cartucho girando e pulsando, e então é puxada pela arma, acelerando e fazendo a curva;
  a arma desce um pouco quando ela entra (e o contador sobe);
- o cartucho vazio se desfaz, a mão volta à bomba e puxa: pronta.

**A sobrecarga da pistola (feita em 12/nov):** +2,5% por tiro (era 3%) e não esfria enquanto atira: segurando o gatilho,
trava no 40º tiro (uns 8 s). Parando, esfria 8% por segundo, e 25% por segundo depois de 2 s (os números do documento de
design). Cheia, trava 5 s, esfriando até 30%, e volta. Esfria mesmo guardada (trocar de arma é a saída). O frasco de
ectoplasma em cima dela mostra: acende mais com o calor, treme perto do limite e, travada, apaga e volta a acender
devagar até destravar.

Os números ficam em `src/game/weapons/numeros.ts` (MUNICAO) e os tempos da animação em `src/game/player/numeros.ts`
(RECARGA). No jogo e no Testar, o mostrador da arma no HUD (o anel do calor da pistola, as 4 balas da escopeta em
pedaços do anel); no Ver modelos, um contador simples na parte de atirar, com os botões "Segurar o gatilho" e "Recarregar".

**A munição da escopeta: os cartuchos de Demantino (10/dez; era infinita).** Além das 4 balas no cano, a escopeta tem a
**reserva**: começa com 12 e guarda no máximo 24. A recarga tira da reserva (puxa só as que tem); sem reserva, não
recarrega ("Sem cartuchos de Demantino.") e a pistola, que nunca acaba, cobre. Caindo, ele volta com pelo menos 12. O
HUD mostra o cano e a reserva ("4 / 12", como no Resident Evil). A reserva volta com os **itens que caem no chão**
(`src/game/itens`): a caixinha de cartuchos (+4) e o kit médico (+1, até o máximo de 5), que caem num pulinho, giram e
acendem (as pontas azuis, a cruz vermelha) para serem vistos no escuro. No chão, pega passando por cima; no alto (em
cima de uma mesa), com **E**; cheio, não pega (fica lá). Quem solta: a Sombra e a Asa espectral, 12%; os fantasmas
capturados (o Manto, o Devora espectros, o Asa do terror), sempre; caindo um item, 70% são cartuchos e 30% o kit (os
números em `itens/numeros.ts`). Também caem dos **quebráveis** (10/dez, a aba Entidades): o vaso de porcelana (branco, os painéis vinho com as folhas
douradas, as alças de ouro) e o caixote de madeira, grandes no chão (seguram o agente) e pequenos em cima dos móveis (o
editor põe no tampo do móvel embaixo; o que soltam fica no tampo e sai com E). Têm rachaduras leves de ectoplasma que
pulsam devagar; 20 de vida (o pequeno, 6), quebram em cacos ou lascas, soltam um item em 20% e um espectral básico em
2% (QUEBRAVEL em `game/entidades/numeros.ts`). A dois, o host decide o que
cai e quem pegar primeiro leva; cada um tem a sua munição. A fabricação de munição saiu dos planos (os itens fazem o
papel dela).

**Em aberto (decidir na etapa das armas):** a cor do clarão e do tiro de plasma; o vidro da "câmara de sal" no modelo
da escopeta (o gesto de parado virou "conferir os cartuchos") e os cartuchos de sal do traje, que viram de Demantino.

**Trocar (10/dez): a principal e a secundária.** O agente leva sempre duas armas: a **principal**, na mão, e a
**secundária**. O **Q** alterna as duas. A **roda de armas** (do laboratório) dá acesso rápido a todas: abre **apertando a rodinha do mouse** (o jeito dos
jogos; o Tab segurado também). Segurando a rodinha, aponte o mouse para a fatia e solte; com um toque rápido, ela fica
aberta e o clique (ou a rodinha de novo) escolhe. Na roda, em cima a pistola, à direita a escopeta, embaixo a Proteluz e
à esquerda o kit. A arma escolhida vai para a mão e a que estava na mão vira a secundária (a última que ele pegou fica
no Q). Aberta, o mouse move só o ponteiro dela (a câmera para) e o clique não atira: o esquerdo escolhe, o direito fecha
sem trocar; soltar no meio não troca. O tempo não para (a dois não daria). Começa com a pistola na mão e a escopeta no Q.
Cada fatia tem o arco do que ela tem (o calor da pistola, as balas da escopeta, a munição da besta, os kits) e o meio
diz o nome, como ela está e se é a da mão, a do Q ou se troca a do Q.
Mirar: botão direito. Atirar: botão esquerdo. Correr: Shift. Interagir: E.

Os modelos (10/nov) estão em `modelos/armas/` e o agente já segura cada uma (`src/game/player/arma.ts`):
- a pistola numa mão, na guarda: a arma apontada para o chão na frente;
- **a escopeta com as duas mãos** (decidido em 10/nov: é pesada e exige força): atravessada na frente do corpo, a mão
  esquerda na bomba, o peito um pouco para trás com o peso; correndo, ela sobe; **mirar também vai ser com as duas**;
- a lamparina na cintura, do lado esquerdo, balançando pela alça (18/nov; era a armadilha na mão direita).

No Testar e no jogo, o agente **já começa com a pistola na mão e nunca fica de mão vazia** (12/nov); Q alterna a
principal e a secundária (10/dez) e R recarrega a escopeta. A armadilha saiu da troca (12/nov) e, em 18/nov, virou a lamparina (C ergue): o jogar e o chamar de volta
saíram do código.

**Mirar e atirar (10/nov, sem bala ainda):** o botão direito mira; o esquerdo atira (atirar sem mirar levanta a arma
antes, e o tiro sai quando ela chega). Mirando, a câmera chega mais perto, mais de lado e fecha (um ponto no meio da
tela); ele anda devagar (1,45 m/s, como na tabela do agente), não corre e vira para onde a câmera olha (`src/game/player/mira.ts`):
- a pistola com as duas mãos, os braços quase esticados, a esquerda por baixo; o tiro a cada 0,2 s segurando o botão;
- a escopeta com a coronha no ombro, o corpo de lado (40°: a esquerda alcança a bomba; o quadril e as pernas viram junto, os pés girando no lugar) e o rosto encostado; o coice
  empurra o ombro e, depois de cada tiro, a mão esquerda puxa a bomba e devolve; um tiro por segundo;
- o tiro: o cano sobe e a arma vem para trás (o coice), e um clarão em pixel no cano (brasa na pistola, sal na escopeta;
  sem luz nova na cena). A cadência, o coice e o clarão em `src/game/weapons/numeros.ts`.

**~~Jogar a armadilha (10/nov)~~** (saiu em 18/nov: a lamparina não se joga; fica o registro): com ela na mão, o botão direito mira: o braço arma para fora, na altura do ombro (longe da cabeça), a mão esquerda aponta
o alvo e uma linha pontilhada mostra o arco, com um anel onde ela vai cair. O esquerdo joga (sem mirar, levanta antes):
o braço passa por cima do ombro, ela sai (11 m/s para o ponto mirado, mais 1,6 para cima, como no laboratório) e o braço
acompanha para baixo. Ela voa girando e **gruda no chão (em pé) ou na parede (com a base na parede)**; bate no teto e desce.
Fora da mão, um clique a chama de volta: ela voa até a mão. Trocar de arma com ela fora a recolhe na hora
(`src/game/weapons/armadilha.ts`). A captura (abrir a íris, o raio, puxar a poça) vem com o primeiro fantasma.

**A bala (feita em 12/nov, a etapa 4b):** `src/game/weapons/bala.ts` e `impacto.ts`, os números em `numeros.ts` (BALA, IMPACTO).
- **A mira de verdade:** a linha da câmera procura o que está embaixo dela (o demônio, a parede, o chão, até 25 m) e a
  arma e a bala vão para lá. Com a mira em cima de um demônio, o tiro vai no meio dele (senão os bagos da escopeta
  passavam pela borda). A conta da bala começa no peito (0,8 m antes do cano): quem está colado também leva o tiro.
- **O voo:** a pistola, uma bala a 40 m/s (3 de dano, 26/nov); a escopeta, 5 bagos em leque a 46 m/s (10 cada, 26/nov). Um risco que
  brilha, da cor do tiro. Vai até 60 m.
- **Onde bate:** a parede, a porta fechada, os objetos (o guarda-corpo vazado deixa passar), o chão (no mapa sem chão,
  o vazio não para a bala) e o teto: as faíscas e a marca queimada (some em 8 s).
- **Nos demônios:** cada um se apresenta como caixas (12/nov: caixas maiores que o corpo, alinhadas com o mundo, a mira
  não precisa ser exata; as medidas em `CAIXAS`, `chapters/intro/numeros.ts`; o Assombrado e a Asa, uma; o Devora, a boca, o corpo e a cauda,
  só o que está fora do chão). Acertou: o tranco vem do lado do tiro; zerou a vida (60, 40, 1000), estoura. O Devora: o
  corpo preto leva metade, a boca aberta leva cheio; cada barra que zera o deixa tonto e passa de fase; 120 de dano em
  pouco tempo também.
- **Leve:** as balas são uma malha só, as faíscas outra e as marcas outra; a procura da parede usa uma grade das caixas.

**Os sons das armas e do agente (escolhidos e feitos em 12/nov):** `src/game/weapons/sons.ts` e `src/game/player/sons.ts`.
Sintetizados na hora, como os dos demônios; perto da câmera, vão direto para a saída (só onde a bala bate e onde a
armadilha pousa ficam no lugar).
- **A pistola é o Sino:** um sino abafado e quente, com o chiado do frasco. Superaquecida, o vidro do frasco estala;
  esfriou, um sininho descendo.
- **A escopeta é o Ferro que canta** (mais alto, a pedido): o estalo seco e o ferro amaldiçoado tocando depois, como sinos
  desafinados, com o sal caindo. A bomba é o ferro deslizando e o trinco batendo. A recarga: a bolsa abre, cada bala
  entra com um toque de ferro, e a bomba no fim.
- **Onde a bala bate:** a brasa chiando (pistola) ou o ferro ricocheteando (escopeta); num demônio, um baque molhado. No
  máximo dois por quadro (os bagos chegam juntos).
- **A lamparina** (18/nov; era a armadilha): erguer, a alça e a corrente chacoalham; baixar, o metal bate na cintura.
  **Trocar de arma:** o couro e o metal.
- **O agente:** os passos a cada pé no chão, mais fortes correndo (no submundo, pedra; no resto, madeira, por enquanto);
  a cambalhota (o pano, o esforço, o corpo rolando); o golpe (o tranco e um gemido curto); a queda (o gemido caindo, os
  joelhos, o corpo no chão); o kit (o spray e um sininho subindo, como o Sino). A voz dele é grave e curta, nunca grita.
- Quem toca cada som no momento certo é `ouvirAgente`, pela animação (no Testar, no jogo e no Ver modelos); o kit e a
  bala batendo são chamados por quem os usa. `provas.sonsAgente()` mede o volume de cada um.

Quando os atalhos 1/2/3 das armas chegarem, eles deixam de
mostrar as expressões no Testar (isso fica no Ver modelos).

## Tomar dano e ficar machucado (10/nov)

Só a animação (decidido: machucado não muda a velocidade nem o correr). Sem sangue nem ferimento
(`src/game/player/dano.ts`, os números em `numeros.ts`, DANO):
- **o tranco** (0,45 s): o golpe joga o corpo para longe de onde veio (de frente, para trás com a cabeça; de costas,
  para a frente; de lado, inclina para o outro lado), os braços abrem, ele afunda um pouco e volta; o rosto de dor. Vale
  por cima de tudo, até mirando (a arma sacode junto). Depois do golpe, 0,9 s invulnerável;
- **machucado** (30% da vida ou menos): curvado e inclinado para a esquerda, respirando mais fundo e mais rápido,
  mancando da perna direita (o passo dela é mais curto), a mão esquerda segurando o lado quando está livre (não na
  bomba, na mira ou apontando) e o rosto de esforço; não faz gestos de parado. Melhora devagar quando se cura.

A vida (`src/game/player/vida.ts`): 200, invulnerável 0,9 s depois de um golpe, o kit (F) cura 60 (os kits: a tabela
acima); zerou, a queda. No Testar: **J** toma 25 de uma direção sorteada, **F** usa um kit e, depois da queda, ele volta
com a vida cheia. A vida e os kits aparecem no HUD. No Ver modelos: **Tomar dano** e **Machucado**.

## O brilho do golpe (pedido em 12/nov)

Cada golpe que alguém leva (o agente ou um demônio, de bala ou de ataque) faz o corpo acender num **vermelho claro por
um instante** (apaga em 0,16 s), como nos jogos de luta de desenho: dá para ver que pegou sem olhar a barra. É leve (não
vira branco) e não muda as partes que já brilham (os olhos, as rachaduras). Feito no material do contorno
(`src/render/golpe.ts` e `contorno.ts`: a força e o tempo no topo do golpe.ts), sem luz nem chamada de desenho a mais:
quem leva o primeiro golpe ganha materiais só dele (os demônios dividem o material entre as cópias). Acende sozinho no
tranco do agente e no `ferir` de cada demônio (no jogo e no Ver modelos).

## A queda do agente (decidida em 10/nov)

Com a vida zerada, o agente **perde as forças, cai de joelhos e tomba de lado**; a tela escurece e ele volta no
checkpoint. Sem violência explícita: nada de sangue, ferimento ou corpo machucado. Os fantasmas continuam sem animação
de morte. Feita em 10/nov (`src/game/player/queda.ts`, os tempos em `numeros.ts`, QUEDA):
- 0 a 0,3 s: a cabeça pende, o tronco curva, os joelhos amolecem e os braços soltam; o rosto de dor;
- 0,22 a 0,6 s: de joelhos (as canelas no chão, os pés esticados para trás);
- 0,65 a 1,15 s (deixada mais rápida a pedido): tomba para a esquerda dele, um pouco encolhido (a mão da arma por cima, à vista); o braço de baixo estica
  no chão e a cabeça deita nele; o rosto **desmaia** (olhos fechados) e o peito continua respirando: desacordado, não morto;
- a mão da arma não larga, mas dobra o pulso (o cano deitado: a escopeta não entra no chão);
- caído, nada responde (andar, mirar, atirar, trocar de arma, portas); a tela escurece aos 1,5 s e ele volta em pé no
  checkpoint aos 2,9 s, com a tela escura. No Testar, **K** faz cair (ou **J** até zerar a vida) e o checkpoint é
  o ponto onde o teste começou.

## Destruir ou capturar (decidido em 10/nov, vale em toda luta)

Os fantasmas são de dois tipos:

- **Menores: os demônios, os Sombrios** (`docs/demonios.md`: o Assombrado, a Asa sombria e o mini-chefe Devora almas).
  Com a vida zerada, **são destruídos**: estouram num respingo de matéria escura, sem corpo nem ossos, e deixam uma
  mancha no chão que seca em poucos segundos. É um efeito, não uma animação de morte. Não há o que capturar.
- **Maiores: o Glutão, a Mãe e os que vierem** (os chefes e os únicos). Esses **precisam ser capturados**:
  - com a vida zerada, o fantasma **se desfaz numa poça de ectoplasma** com um anel que mostra o tempo;
  - em cima da poça aparece o **ícone da armadilha** (ensina o que fazer);
  - a armadilha jogada na poça captura; ela puxa **todas as poças num raio de 2,8 m** (para quando dois maiores caem juntos);
  - se o tempo acaba (**10 s**), ele volta com metade da vida;
  - a Mãe tem a regra dela: as quatro barras e a armadilha na hora em que fica enfraquecida (ver abaixo).
- Não existe animação de morte: o menor estoura, o maior vira poça e some na captura.

## O Glutão (chefe da Intro)

O Espectral do laboratório **saiu do projeto** (12/nov): no lugar dele entraram os Sombrios. O Glutão cuspia Espectrais
e devorava um para se curar; o que ele cospe agora (proposta: Assombrados) entra na Intro reformulada (para depois).

| | Glutão |
| --- | --- |
| Vida | 400 (escala 1,6×) |
| Ataque | pancada 35, investida 30, cospe os menores (primeiro aos 10 s, depois a cada 14 s) |
| Especial | só o **núcleo** leva dano cheio; com pouca vida **devora** um dos menores e cura **10% da vida máxima** (espera 20 s entre devoradas); Lara e Nicolas aparecem encolhidos dentro da barriga |
| Vida zerada | poça, 10 s; capturado, solta Lara e Nicolas no chão |

O Glutão é gordo, esquelético e deformado, com núcleo brilhante na barriga.

## A Mãe (chefe, a luta do berçário)

**O modelo novo (10/dez, `docs/mae-perseguidora.md`, parte 2):** 2,33 m, muito pálida, o vestido preto de luto, os olhos
turvos de quase cega (sem o vermelho na caça), os cantos da boca que rasgam até perto das orelhas, os dentes, o Luto que
escorre dos olhos e pinga do queixo. O que segue descreve a de antes; o esqueleto e as animações são os mesmos.

**O modelo (10/nov, `modelos/fantasmas/mae.bbmodel`, `src/game/enemies/mae/`):** em blocos, **2,26 m** (maior que as
portas de 2,1 m), magra e pálida; o rosto cadavérico (órbitas fundas, olhos brancos de cega que brilham, sobrancelhas
finas, lágrimas de Luto, o queixo solto que cai no grito); o cabelo preto molhado repartido no meio, em 13 mechas com física; o vestido de linho creme com pregas, gola alta
de babado, faixa marrom, punhos escuros e o Luto escorrendo; a saia em 10 painéis de dois pedaços com física (abrem para
fora, não entram nas pernas), com a anágua por baixo (fixa, mais escura: pelas frestas aparece pano); dedos compridos com unhas em garra; pés descalços. Uma malha só com ossos (2 chamadas de
desenho, com os olhos). Sem véu (o design final do laboratório e a imagem de referência).

**Como ela se mexe (do laboratório):** cada movimento dá uma pose-alvo e o corpo chega nela por molas de segunda ordem,
cada parte no seu tempo (o quadril puxa, o tronco vem, o braço depois e a mão chicoteia por último), passando um pouco do
ponto e assentando; a "dureza" de cada movimento é a frequência das molas. O ar travado vem dos **estalos da cabeça**:
parada, de vez em quando ela tomba a cabeça de lado de uma vez (0,55 rad por 0,18 s) e volta (`pose.ts`, `animacao.ts`).

**As animações (uma etapa por vez):**
- ✅ 2 (10/nov): **a parada** (curvada, balançando, a cabeça tombada procurando, a boca entreaberta tremendo, as garras
  abertas meio caídas, os estalos), **o andar** (0,95 m/s: os braços pendurados balançando com o cotovelo e a mão
  atrasados, os ombros contra o quadril, a inércia ao arrancar, frear e virar; passos curtos por baixo da saia, que as
  pernas empurram: a frente do vestido vai para a frente com a perna que avança, e a de trás vai para trás) e **abaixar para passar pela porta** (o quadril desce, o tronco curva, a cabeça levanta para olhar
  e a mão direita segura o batente: a cabeça passa a 1,87 m, abaixo dos 2,1 m da porta; a saia encolhe a partir da
  cintura e a barra amontoa no chão). Saber quando há porta em cima dela é da inteligência (depois);
- ✅ 3 (10/nov): **os ataques** (`golpes.ts`; os números da fase 1 em `numeros.ts`, GOLPE): a **garra** (ergue o braço
  por 0,42 s, o aviso para quem joga, e corta na diagonal com um passo à frente; duas garradas emendam, a última fica
  mais), **aproximar** aos trancos (arranca, quase para, arranca, a 5 m/s, até 1 m), a **investida** (sai de baixo do
  chão, voa baixo com as garras na frente e a boca escancarada, pousa derrapando a 0,9 m) e a **carga** (agacha tremendo
  e guincha, corre em linha reta a 8,6 m/s e passa derrapando). Cada golpe diz quanto ela avança; quem a move no mundo
  (com as paredes) é a inteligência, depois;
- ✅ 4 (10/nov): **o Luto** (`golpes.ts`; os efeitos em `luto.ts`, leves: a poça, 10 ondas reaproveitadas, os respingos
  numa chamada de desenho só, o domo do aviso; nenhuma luz nova): **mergulhar** (afunda em pé, os braços erguidos somem
  por último), a **finta** (surge até o peito, guincha e afunda), **surgir** (a apresentação: bolhas; as mãos rompem o
  Luto tateando, agarram o chão, ela se puxa para fora curvada, a coluna desenrola, a cabeça sobe, tomba, o pescoço
  estala e ela guincha) e o **aviso** (com ela embaixo, o chão estufa, borbulha e brilha vermelho pulsando); a investida
  sai do Luto com um respingo. Embaixo do Luto ela não desenha;
- ✅ 5 (10/nov; o grito, a atordoada e o cambaleio refeitos no mesmo dia, ver abaixo): **os estados** (`estados.ts`; as
  durações em `numeros.ts`, ESTADO): o **grito**, **exausta** (curvada, ofegando, os braços pendurados: a janela para
  atirar), **atordoada**, o **cambaleio** (recua 0,85 m com a mão direita no rosto e a esquerda aberta), **enfraquecida** (de joelhos,
  quase apagada, balançando, as mãos apoiadas no chão, o Luto escorrendo: a hora da armadilha), **levanta** (sai dos
  joelhos de volta à guarda) e **capturada** (se debate presa nos raios). De joelhos, as canelas deitam no chão (as
  pernas dela são mais longas que as do laboratório: só abaixar o quadril a deixaria agachada).

**O refinamento (pedido em 10/nov: mais fluida, mais criativa e com expressões no rosto; em etapas):**
- ✅ A (10/nov): **o rosto e o corpo mais flexível** (`rosto.ts`). Oito expressões, que cada movimento escolhe e que
  trocam suave: **vazia** (procurando), **caça** (achou você: as sobrancelhas franzem, os olhos estreitam), **fúria** (o
  ataque: os olhos em fenda, em brasa), **grito** (arregalada), **dor** e **choro** (o meio das sobrancelhas sobe, os
  olhos se apertam), **exausta** (os olhos meio fechados) e **terror** (presa: arregalados ao máximo). Os olhos acendem
  vermelhos na caça e no ataque (como no laboratório) e apagam quando ela cansa ou chora. Ela não pisca (cega e morta: um
  rosto que nunca pisca incomoda mais); no lugar, tiques: um olho que se aperta sozinho por um instante, o queixo que
  torce de leve; no estalo da cabeça, os olhos faíscam. O queixo é um osso: no grito ele despenca além do natural (a
  boca por dentro é escura), e cada expressão garante a sua boca (escancarada no grito e no terror, entreaberta na dor,
  no choro e exausta). A coluna dobra em dois lugares (a cintura e o peito) e o pescoço divide a dobra com a
  cabeça: curvada, ela faz uma curva, não uma tábua; as clavículas sobem quando o braço passa da altura do ombro (a
  garra erguida). No Ver modelos, **Expressão** força uma delas (a câmera vai para o rosto e acompanha a cabeça);
- ✅ Os ajustes pedidos (10/nov, depois da A):
  - **o grito refeito:** ela puxa o ar (endireita, a cabeça vai para trás, os braços se juntam à frente) e se joga
    para a frente olhando você, os braços para trás quase deitados, os dedos abertos, tremendo. O rosto escurece, os
    olhos crescem e queimam vermelhos, a boca escancara, e da boca saem **ondas cinzas** em 2D (anéis que abrem
    andando para a frente: `efeitos.ts`, uma chamada de desenho). As ondas são só visuais: se o grito vai empurrar ou
    ferir o agente, decide-se na luta;
  - **a atordoada refeita (como no desenho):** o golpe joga o corpo dela para trás e ela despenca de joelhos; bate
    no chão, endireita e fica de joelhos, arqueada, com a cabeça caída para trás. O rosto fica para o céu, a boca
    aberta e o Luto transbordando dos olhos; os braços pendem soltos com as mãos quase no chão, os dedos mexendo
    sozinhos, e os soluços sacodem os ombros. No fim, a cabeça estala de volta para a frente, olhando você, e ela
    levanta;
  - **as mãos do cambaleio:** a palma direita no rosto, com os dedos abertos sobre os olhos (cravando de vez em
    quando); a esquerda abre torta na altura do ombro, para o lado, balançando para equilibrar;
  - **a fase 4** (a última barra): ela fica **preta**, com **partículas brancas** subindo dela e os **olhos maiores**
    (no Ver modelos: Fase → Fase 4). Os olhos e as partículas mantêm o vulto visível no escuro;
  - **o vestido ao agachar:** a dobra de ajoelhar contava como um passo para trás e as pernas jogavam a saia de trás
    para cima; agora só o passo de andar empurra o pano;
  - **o cabelo pende de verdade:** com a cabeça caída para trás ou para a frente, as mechas param de ficar espetadas
    (os limites delas eram estreitos). Com o rosto virado para o chão, as de trás caem sobre o rosto.
- B: **a parada, o andar e a porta mais vivos** (a cabeça que segue você aos trancos, a boca cantarolando, os dedos
  mexendo um de cada vez, arrepios, a cabeça entrando primeiro na porta);
- C: **os ataques com antecipação e acompanhamento**;
- D: **o Luto e o resto dos estados** (o mergulhar e o surgir mais fluidos, a exausta e a enfraquecida, puxada aos
  trancos na captura).

Com isso, todas as animações dela estão feitas. A inteligência e a luta (as fases, as quatro barras, o berço, o
tornado, quando ela abaixa na porta) vêm depois, em `src/game/enemies/mae/`.
- Fora: a cena de pegar o agente e a do armário (cenas do laboratório).

Números da tabela `T` em `buildDemo()` do laboratório (linha ~7674); a lógica das fases na linha ~9623.

| | Valor |
| --- | --- |
| Vida | 1400, em **4 barras** (20%, 25%, 25%, 30%) |
| Arena | 24 × 32 m, sem teto, chão coberto de Luto; o berço numa ilha seca um pouco para o fundo. Antes dela, um corredor longo e escuro com a porta do berçário no fim |
| Dano dela | garrada 25, investida 35, carga 35, tornado 20 |
| O berço | o objeto amaldiçoado, vida 200 |
| Kits | começa com 1; um móvel que cai pode soltar um (20%, um por vez) |

- **Fase 1:** rodeia → mergulha no Luto → aviso vermelho perto de você → investida → garradas → exausta (a janela de dano, ×1,3).
- **Fase 2:** + a finta (afunda num lugar e sai em outro).
- **Fase 3:** o tornado em volta do berço; as investidas saem da parede dele.
- **Fase 4:** o tornado vira chuva e o berço fica exposto; ele protege a última barra. Berço quebrado: o Luto seca e ela passa a correr (carga). Ela fica preta, soltando partículas brancas, com os olhos maiores (10/nov).
- Barra zerada: **atordoada 6 s**. A última zerada: **enfraquecida 12 s**, a hora da armadilha.
- Caiu: recomeça a partir da fase em que você caiu.

## Os sons (decididos em 10/nov)

- **Sintetizados na hora, como no laboratório** (Web Audio, sem arquivos; `src/audio/sintese.ts`): leves para baixar,
  e cada som varia um pouco a cada vez. Os únicos arquivos são as músicas.
- **Vêm de onde o personagem está** (`src/audio/espaco.ts`): a voz sai da boca dele, cai com a distância, e o eco do
  cômodo diminui de longe; o ouvido é a câmera. No celular, um som 3D mais leve. (Abafar atrás da parede entra com o jogo.)
- **O volume:** Geral × **Efeitos** (controle novo nas configurações), como a Música.
- O som liga no primeiro clique ou tecla (o navegador exige). O Ver modelos fica sem música, para ouvir as vozes.
- **A Mãe, em 3 etapas:**
  - ✅ 1 (10/nov): **a voz** (`enemies/mae/sons.ts`).
    - Patrulhando, ela **chora baixo** e sussurra o nome do filho (10/dez, no lugar da cantiga: `docs/mae-perseguidora.md`);
      nas pausas, puxa o ar pelo nariz e as lágrimas pingam.
    - **Caçando**, respira rasgado e guincha de tempos em tempos.
    - **Cada golpe e cada estado tem a sua voz, no momento do movimento:**
      - o rosnado do preparo e o grito da garra;
      - o guincho do bote, da carga e da finta;
      - o ar puxado e o guincho do surgir;
      - o **grito**: o ar puxado, depois o grito com o peito por baixo, e a voz caindo no fim. É o som mais alto dela;
      - o ofego da exausta;
      - a atordoada: o golpe, o baque, o lamento, os soluços junto com os trancos do corpo e o ar rouco quando a
        cabeça estala;
      - o gemido do cambaleio, o choro fraco da enfraquecida e o desespero da capturada.
    - Na **fase 4**, sussurros.
    - No Ver modelos, "Ela está: Patrulhando / Caçando" (caçando, o rosto também fica o da caça).
  - ✅ 2 (11/nov): **o corpo e o Luto** (`enemies/mae/ruidos.ts`; o quando de cada um em `sons.ts`). Os passos e o
    Luto vêm do chão onde ela está, não da boca.
    - **Os passos descalços:** um a cada meia volta do andar, pesados, com a sola estalando na tábua e a barra do
      vestido arrastando; às vezes a tábua range. Correndo, o assoalho inteiro sente.
    - **O pescoço estala** em vários tempos: de leve na parada, forte no surgir, no fim da atordoada e ao levantar.
    - **Os dedos** estalam no ar parada e quando as mãos rompem o Luto.
    - **A garra** rasga o ar.
    - **Os joelhos** batem no chão: na atordoada e na enfraquecida.
    - **Os pés derrapam:** no fim da carga e no pouso da investida.
    - **O Luto:**
      - o espirro (líquido grosso, bolhas estourando) quando ela sai e no mergulho;
      - o ronco do chão estufando e as bolhas cada vez mais rápidas no aviso;
      - as bolhas, as mãos agarrando o chão e o corpo saindo escorrendo, no surgir;
      - as lágrimas pingando, de joelhos.
  - 3: **a luta** (o berço, o tornado, a chuva, a música de batalha `batalha_mae.mp3`), quando a luta existir.

## O HUD (conceito C, aprovado)

**Feito em 12/nov** (`src/game/hud/`: Hud.tsx e hud.css), no jogo e no Testar do editor: o anel da vida com o fôlego,
o selo dos kits, o mostrador da arma (a pistola: o anel do calor, "trava 4 s" piscando; a escopeta: o anel em 4
pedaços, um por bala, "R · recarregar"; sem arma: "mão livre"). Em cima dele, a secundária, a do **Q** (10/dez). Em cima, na luta do chefe, o nome e as
barras de vida dele (a da direita esvazia primeiro; a que está sendo gasta tem o contorno). O desenho é feito uma vez;
a cada quadro só muda o que mudou. No meio, a roda de armas enquanto está aberta (a rodinha do mouse; 10/dez). **Ficam para depois:** as legendas (quando houver
falas) e os avisos de controle.

- **Vida**: anel grande com o número em %, linha de ECG e o estado (bem / cuidado / perigo); o fôlego é um anel por dentro.
- **Kits**: um selo com a quantidade e um anel que mostra o tempo até o próximo kit (quando está com 0).
- **Arma**: um mostrador com a silhueta SVG da arma atual (pistola com anel de sino, escopeta de cano duplo, kit),
  o anel da sobrecarga em volta e as outras armas como satélites; o nome da arma embaixo.
- **Roda de armas** (a rodinha do mouse ou o Tab, feita em 10/dez): latão e âmbar, um arco por arma.
- **Legendas e avisos**: embaixo, grandes, empilham (a anterior sobe), ficam bastante tempo (máx(4,2 s, duração × 1,7)), no máximo 3.
- **Avisos de controle**: um por vez, no lugar em que você precisa, somem quando você faz a ação; se você já fez antes, não aparecem.
- Cores: âmbar `#e8b765`, latão `#c89b4a`, creme `#efe6d6`, perigo `#c2453a`. Fontes VT323 (títulos) e IBM Plex Mono (texto).
- Código de referência: `reference/lab/06-hud.js` (procure `dh-vg`, `dh-kb`, `dh-wg`, `WICON`, `hudGauges`).

## A demo Intro (o que já foi feito)

A primeira missão: a C.R.O.S. desce a uma instalação própria para recapturar o Glutão, que rompeu a contenção.
Elevador → eclusa → corredor 1 → **escritório** (cutscene na visão da Lara + tutorial de mirar e atirar) → corredor 2 →
**refeitório** (Lara persegue um Espectral, portas tomadas por ectoplasma, 3 ondas: 1, 2, 2+2) → corredor 3 →
**enfermaria** (kits, checkpoint) → **usina** (o Glutão; ao final, cutscene do rádio e relatório "INTRO").
Detalhes completos: `docs/design/intro.md`. Código: `reference/lab/08-intro.js`.

Com a regra de destruir ou capturar (10/nov), a Intro muda assim (vale sobre o `docs/design/intro.md`):
- as ondas do refeitório terminam com os menores **destruídos**, não capturados;
- o **tutorial da armadilha passa para a usina**: o aviso aparece na primeira poça do Glutão;
- os menores que o Glutão cospe são destruídos a tiro, e destruir antes que ele os devore continua impedindo a cura.

**A Intro foi reformulada** (12/nov): a Demo · Intro nova é o submundo, `docs/intro.md`. O texto abaixo é de antes: sem o Espectral, ela perdeu os inimigos das ondas e os que o
Glutão cospe. O que está acima é como ela foi feita no laboratório.

## Fica de fora (não trazer do laboratório)

- **Animações de morte dos fantasmas** e as cenas específicas feitas só para o laboratório. (O agente ganha uma queda
  sem violência, decidida em 10/nov: ver "A queda do agente".)
- Os outros fantasmas do laboratório (Sombra, Desconhecido, Garota, Mordomo, Observador, Reflexo, Amigo), a demo "O Bando",
  a demo da casa como fase, a fatia jogável: eram testes. (A Mãe, o berço e o tornado **ficam**.)
- Sistemas antigos de captura (círculo de velas, pé de cabra, orbe, chance de captura): substituídos pela poça + armadilha.

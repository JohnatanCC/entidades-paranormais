# Capítulo 2: a Sombra

Decidido em 17/nov. **Só no papel por enquanto:** o capítulo 2 é construído depois do lançamento do capítulo 1 no itch
(`docs/lancamento.md`). Aqui ficam as ideias, para não se perderem. A exceção é a **lamparina**, que vale para o jogo
todo e entra já no capítulo 1 (abaixo).

## A reformulação do capítulo (23/nov): o cemitério

**O cenário principal do capítulo 2 é um cemitério**, e não mais a mansão e o porão (o que está escrito mais abaixo sobre
o porão, o rádio de galena e a gaiola é da ideia de 17/nov e **vale só onde não conflita com esta seção**).
- **Como se chega:** ao terminar o capítulo 1, o jogador **atravessa uma porta** da mansão que o leva ao cemitério. Os
  corredores da mansão continuam existindo no capítulo e **as portas funcionam como teletransporte** para outras regiões do
  cemitério.
- **O lugar:** aberto, com algumas estruturas, ainda ligado à mansão; **melancólico, com uma névoa densa**, de noite, com
  a luz azulada da lua e o escuro (o âmbar só da lamparina e de umas poucas velas). Muitos corvos: nas lápides, na cerca,
  na árvore e no telhado, e um bando rodeando.
- **O Mestre:** fantasma **imortal**. **Tiro não o afeta** (a bala o atravessa e ele falha: `mestre/glitch.ts`); quem o
  afeta é a **lamparina**: erguida, a luz o **afasta e o atordoa**. Se ele pode ser absorvido (capturado) continua em
  aberto.
- **As Gralhas, o verdadeiro perigo:** a **luz não as afeta**, mas elas **morrem fácil** com as armas (a regra de
  antes: o menor zerado estoura). A luz resolve o Mestre e o tiro resolve as Gralhas: no apagão o jogador precisa dos dois.
- **A luta de chefe, a demo das Gralhas e do Mestre:** **4 fases** numa arena circular do cemitério. Nas fases 3 e 4
  há **o apagão**: tudo fica escuro e é preciso **afastar o Mestre depressa** com a lamparina, antes que ele ataque. As
  músicas estão em `docs/musicas.md` ("O capítulo 2: o cemitério e a luta").
- **A arena** (a referência do desenvolvedor, 23/nov, gerada por imagem; o estilo é low poly, mas o mapa continua em blocos
  de 1 m): uma **clareira circular** de terra e lajes no meio, livre, e as bordas cheias. Em volta: a **capela em
  ruínas** com o sino e as velas, o **mausoléu** de portas de ferro, a **árvore morta** cheia de corvos, o **portão e a
  cerca** de ferro (com poleiros), as **lápides** e **estátuas de anjo**, a **cova aberta** com o caixão, e os **postes de
  luz** apagados. O centro livre e as bordas cheias são o que a luta precisa; o apagão é a luz do cemitério caindo e a
  lamparina virando a única.
- **A igreja no meio** (decidido em 12/dez, no protótipo visual; muda a arena acima): no meio do cemitério, uma **igreja
  grande**, espaçosa por dentro, com um **jardim** dos lados e em volta (arbustos, flores, estátuas). Por dentro ela é o
  **túmulo do Mestre**: o jogador abre o túmulo e acha **o crucifixo dourado**; aí **os corvos quebram as janelas** e o
  atacam, forçando-o a sair; **no topo da igreja está o Mestre disfarçado** (o corvo pousado, `disfarce.ts`), e vem a
  introdução dele e a luta. A luta fica **em volta da igreja**, no jardim e nos lados, que têm espaço (a clareira livre do
  meio deixa de existir). O mausoléu grande fica a oeste, onde estava; a capela em ruínas sai (a igreja toma o lugar dela na cena). As referências chegaram (12/dez: por fora, os detalhes, por dentro, o túmulo e o
  crucifixo, o jardim e a vista de cima); a igreja está montada no protótipo visual (`docs/prototipo-visual.md`), feita
  em lotes: a casca com os vitrais à parte (o inteiro e o quebrado), o interior com o túmulo e o crucifixo, e o jardim.
- **Para construir (depois do capítulo 1):** a **porta que teletransporta** (um corte para o preto e o agente em outro
  ponto do mapa; as regiões do cemitério ficam **soltas no mesmo mapa**, como o Palacete e o porão da instalação, e a
  decisão de um mapa por capítulo continua); a arena em blocos (cerca, laje, mausoléu, capela e lápides) e a árvore, as
  estátuas e os corvos parados como objetos soltos; os corvos de longe só com os olhos; o apagão pelos momentos de luz
  (`momento(...)`).
- **O que continua do que estava:** o Mestre e as Gralhas (os modelos, o grito, as ações, os sons), a lamparina e a
  Angústia.

## O clima

O capítulo 2 é **mais sombrio e mais focado no terror** do que o da Mãe. Na mansão do capítulo 1 há lâmpadas acesas; no
do capítulo 2 **quase nenhuma luz está acesa** (no cemitério, só a lamparina e umas poucas velas). Quem ilumina é a
lamparina do agente.
**As Gralhas morrem com as armas** (mudado em 17/nov; antes, só se espantavam) e a luz não faz nada com elas: elas
servem para **quebrar as lâmpadas** dos ambientes, para o Mestre conseguir passar. Quem a luz afeta é o Mestre.

## A Sombra

A história de partida é a da Dita, a gralha da copa (`docs/design/historia.md`): a gaiola coberta com o pano, o rádio de
galena ao lado, os fundos no escuro depois que a luz foi cortada, a gaiola vazia depois do incêndio. **Ela vai ser um pouco
reformulada**; o que fica: **ela só aparece na escuridão.** Os sons de partida: o grasnado, a estática de rádio, o pano
batendo.

- **São vários: as Gralhas** (o nome decidido em 17/nov): corvos que **voam pelo mapa** e são **os olhos do Mestre**, o
  fantasma de verdade (17/nov: no lugar da ideia de se juntarem num maior). O Mestre é maior, **rápido e letal**.
- **Observam:** ficam de longe, olhando, e **atacam no escuro**: partem para cima do agente, incomodam e ferem.
- **São espertas e rápidas**, e costumam **atacar em grupo**.
- **As Gralhas morrem com as armas** (mudado em 17/nov): cada tiro arranca penas; com a vida zerada, ela **estoura em
  fumaça**, com mais penas. É a regra do jogo ("o menor zerado estoura", `docs/jogo.md`, "Destruir ou capturar"), sem
  animação de morte. Ponto de partida: 3 tiros.
- **A luz não afeta as Gralhas** (17/nov). Elas **quebram as lâmpadas** dos ambientes, para o Mestre conseguir passar:
  a luz é a fraqueza dele (cobre-se e recua), não delas.

## O desenho: as Gralhas e o Mestre (conceito, 17/nov)

**A confirmar.** O modelo pode ficar pronto antes, sem entrar no jogo. A referência é uma imagem do desenvolvedor (17/nov):
um **corvo humanoide de manto roxo**. O primeiro conceito do Claude (a gaiola com fones e o olho de galena) foi recusado.
- **O Mestre:** alto (~2,4 m), magro e um pouco curvado. Um **capuz roxo** com a cabeça de corvo dentro, o rosto no
  escuro e só **os dois olhos amarelos acesos**; o **bico comprido** sai do capuz apontando para baixo. Uma gola de penas
  nos ombros e um **manto roxo de tiras de penas** até o chão, com a barra se desfazendo em cubos de matéria. O manto
  **abre na frente** e mostra o corpo preto e fino por dentro, as **pernas finas** e os **pés de garra**. As mãos saem do
  manto com dedos longos de garra.
  O Mestre fica com o capuz e o manto, e ganha um pouco do monstruoso: a gola de penas arrepiadas, o bico de osso com
  dentes saindo do capuz, as pontas de penas soltas no manto.
- **As Gralhas, monstruosas** (segunda referência do desenvolvedor, 17/nov: uma cabeça de corvo monstruosa): corvos com
  as penas **arrepiadas e soltas para trás**, se desprendendo no ar; **o crânio aparecendo** na base do bico, onde as
  penas caíram; o bico **aberto e com dentes serrilhados**; **um olho amarelo** aceso. Tudo em blocos com textura em
  pixel; as referências não são para copiar.
- **As Gralhas saem do manto:** as tiras do manto são aves dobradas. Quando ele manda as Gralhas, elas **se soltam do
  manto** e saem voando (os cubos que sobem do ombro), e **voltam para ele**. Assim fica claro que elas são os olhos dele,
  sem precisar explicar. As Gralhas: corvos do mesmo roxo escuro, com os mesmos olhos amarelos.

### O modelo da Gralha (feito em 17/nov, ainda fora do jogo)

`modelos/fantasmas/gralha.bbmodel`, 167 blocos, textura 256 × 256 (64 px por metro), nascido de um gerador para retocar no
Blockbench. Aparece no **Ver modelos → Fantasmas → A Gralha**, parada na pose do arquivo (no `npm run dev`:
`provas.gralha()`). **A origem é o centro do corpo** (ela voa, como a Asa sombria). No jogo: 2 chamadas de desenho (o
corpo e os olhos, que brilham); várias Gralhas dividem tudo (`copiaDoMolde`).
- **O tamanho:** ~1,15 m do bico à cauda e ~1,65 m de asa aberta: maior que um corvo de verdade, para ler de longe.
- **O cuidado para não ficar infantil:** nada de contorno claro em cada bloco; as penas compridas **afinam na ponta**
  (dois blocos) e têm a ponta desgrenhada pintada; as penas do corpo em escamas; o roxo é escuro e apagado; o osso e os
  dentes num marfim sujo, não branco.
- **As pastas:** `raiz` › `corpo` › `pescoco` › `cabeca` › `bico_baixo` (a boca abre: no arquivo, entreaberta); `asa_e` ›
  `asa_ponta_e` e `asa_d` › `asa_ponta_d` (as asas abertas, varridas 12° para trás); `cauda`; `perna_e` e `perna_d`
  (recolhidas para trás); `mecha_pena_1` a `_3` (as penas soltas que balançam com as molas). Os olhos são blocos `luz_`.
- **O voo** (17/nov, `src/game/enemies/gralha/`): bate as asas (uma batida a cada 0,46 s, a descida mais rápida que a
  subida, a ponta atrasada), plana de vez em quando, o corpo sobe a cada descida e a cabeça fica quase parada no ar;
  deita para a frente com a velocidade e de lado nas curvas. No Ver modelos: voando no lugar e em roda.
- **Perseguir** (17/nov): depois do grito do Mestre, voa até o agente e fica rodeando por cima dele (`ia.ts`).
- **Falta:** pousar, olhar e o resto da inteligência (o ataque e os sons estão abaixo).

### O modelo do Mestre (feito em 17/nov, ainda fora do jogo)

`modelos/fantasmas/mestre.bbmodel`, 333 blocos em 95 juntas, textura 512 × 256 (64 px por metro), nascido de um gerador
para retocar no Blockbench. No **Ver modelos → Fantasmas → O Mestre** (`provas.mestre(segundos, andar)`). **A origem é o
chão** entre os pés. No jogo: 3 chamadas de desenho (o corpo, os olhos acesos e a fumaça). O código em
`src/game/enemies/mestre/` (`modelo.ts`, `animacao.ts`, `fumaca.ts`, `numeros.ts`).
- **O tamanho:** ~2,25 m de altura, curvado (o peito inclinado 18° para a frente, a cabeça adiante).
- **O que marca:** a gola de penas arrepiadas, **alta atrás da cabeça e baixa na frente** (refeita em 17/nov: antes
  tapava o rosto); no capuz, o rosto preto com **dois olhos amarelos** e o **bico de osso** rachado, com dentes, descendo
  para fora; na abertura da frente, as **costelas** de osso escuro, as pernas de ave e as **mãos de garra** até os
  joelhos. (As três cabeças de Gralha que dormiam nos ombros e no peito saíram em 17/nov: uma ficava dentro do braço e
  as outras sumiam nas penas da gola. As Gralhas saem de dentro do manto, no grito.)
- **O capuz** em três andares que fecham para cima (arredondado, sem caixa), com a viseira caída sobre os olhos e a
  ponta caída para trás.
- **O manto em camadas** (refeito em 17/nov: antes eram tiras inteiras, retas, com um degrau no meio): a ombreira (do
  pescoço aos ombros, em declive, presa) e **três camadas de tiras que se cobrem**, como as penas de uma asa
  (`manto_1_*`, 15 tiras; `manto_2_*`, 17; `manto_3_*`, 19, a barra rasgada); cada tira acaba numa pena solta. Aberto na
  frente.
- **A física** (17/nov): as tiras do manto e as partes soltas (`mecha_*`: as mangas de penas no antebraço, a ponta do
  capuz) balançam com as molas da saia da Mãe (`src/game/corpo/molas.ts`, que ganhou o **vento**: um empurrão a mais em
  tudo). O vento do Mestre é uma brisa que gira e vem em rajadas, mais o **arrasto**: quando ele anda, o manto fica
  para trás. Cada tira de baixo é filha de uma de cima (a corrente).
- **A fumaça** (17/nov): uma camada de fumaça escura **dentro do manto**, presa ao corpo, do chão até os ombros (as
  costelas e as mãos ficam de fora); uma parte escorre por baixo da barra. Fecha os vãos entre as tiras e esconde as
  pernas. Uma malha só para todas as nuvens (64), viradas para a câmera no shader. ("As ações", abaixo.)
- **Ele não anda: levita** (decidido em 17/nov). O corpo fica a ~0,4 m do chão, subindo e descendo devagar, sobre a
  coluna de fumaça; as pernas pendem soltas, com as garras para baixo. Avançando, o corpo deita para a frente e o
  manto, as pernas, os braços e a fumaça ficam para trás. A cabeça **vira de uma vez e fica**, como a de uma ave (o
  movimento travado). No Ver modelos: levitando no lugar e em roda.
- **Sem faces brigando:** o gerador confere as faces no mesmo plano (o que piscava no capuz e no manto) e as tiras
  vizinhas alternam por dentro e por fora.
- **As pastas:** `raiz` › `quadril` › `coxa_e` › `canela_e` › `tarso_e` › `pe_e` (o joelho para trás) e o mesmo do lado `_d`;
  `peito` › `ombro_e` › `braco_e` › `antebraco_e` › `mao_e` › `dedo_1_e` a `dedo_3_e` (cada um com a `_ponta`) e `polegar_e`;
  `pescoco` › `cabeca` › `bico_baixo` (a boca entreaberta) e `mecha_capuz`; no antebraço, `mecha_manga_e` e `mecha_manga_2_e`;
  o manto: `manto_1_N` › `manto_2_N` › `manto_3_N`. Os olhos (dele e das Gralhas) são blocos `luz_`.
- **Falta:** a inteligência (o grito, as ações e os sons estão abaixo).

### O grito: como a caçada começa (decidido e feito em 17/nov, no Ver modelos)

Quando o Mestre **avista o agente** (`gritar`, em `src/game/enemies/mestre/animacao.ts`; os números em `GRITO` e `CORVO`):
1. **o aviso** (0,6 s): ele trava, recolhe o corpo, a cabeça tomba de lado, e acende em âmbar (o aviso dos Sombrios);
2. **o grito sônico** (1,2 s): o corpo vai para a frente, o bico abre, **o manto e os braços abrem de uma vez**, como
   asas, e vibram; **a tela treme** (`tremerDe`, forte);
3. logo no começo do grito, de dentro do manto sai o **corvo gigante de sombra** (`corvo.ts`: a Gralha 2,6 vezes maior,
   escura), a 15 m/s, reto para a frente, soltando pedaços de sombra pelo caminho;
4. depois de **2 s**, ou ao **bater em algo**, o corvo **explode** (a tela treme de leve) e solta **3 Gralhas**;
5. as Gralhas **perseguem o agente** (`src/game/enemies/gralha/ia.ts`, `CACA`): voam até ele e ficam rodeando por cima;
6. o manto fecha (0,8 s) e **começa a caçada**.

**O corvo gigante não fere** (decidido em 17/nov): só solta as Gralhas.
**Pontos de partida, para ajustar jogando:** as Gralhas vão embora em 12 s; ele pode gritar de novo a cada 20 s.
**No Ver modelos:** o botão "Gritar (avistou o agente)", contra a marca do agente a 6 m; o corvo explode numa parede
imaginária a 11 m. Pelo console: `provas.mestre(2, 0, 1)` (o Mestre a 1 s do grito).
**Falta:** o corvo bater de verdade nas paredes do mapa (a colisão das balas,
`src/game/weapons/bala.ts`); o que as Gralhas fazem ao alcançar o agente (o ataque); a caçada do Mestre. O grito da Mãe
(as ondas) é diferente na imagem; no som também precisa ser. A porta: ele tem 2,25 m e levita, então precisa abaixar
para passar, como a Mãe.

### As ações (feitas em 17/nov, no Ver modelos)

**O Mestre** (`src/game/enemies/mestre/animacao.ts`; os números em `CORRIDA`, `MORDIDA` e `COBRIR`):
- **A corrida** (`correr`: caçando; ele levita depressa, não usa os pés): mais baixo e deitado para a frente, a cabeça
  erguida olhando a presa, os braços para trás com as garras abertas, as pernas esticadas atrás, o manto meio aberto
  como asas; sobe e desce mais rápido. No Ver modelos, a 6 m/s.
- **A mordida** (`morder`: quando chega perto): o aviso (0,34 s: a cabeça recua, o bico abre, ele acende em âmbar), o
  **bote** (0,11 s: o corpo e a cabeça vão de uma vez para a frente, ele avança ~0,8 m) e **o bico fecha** (o instante
  do dano: a animação avisa); a volta (0,5 s). Pontos de partida: alcance 1,8 m, dano 30.
- **A luz** (`cobrir`: enquanto a luz forte, a lamparina erguida, bate nele): encolhe, vira o rosto, **cruza os braços
  na frente da cabeça**, fecha o manto, treme, **a fumaça engrossa**, e ele **recua** (1,6 m/s). Parou a luz, ele se
  abre de novo, mais devagar. Corta a mordida.
- **A fumaça presa ao corpo** (corrigido em 17/nov, a pedido): não fica mais para trás quando ele anda; está presa ao
  quadril (anda, deita e sobe com ele) e **enche o manto do chão até os ombros** (64 nuvens, que nascem em toda a
  altura); acima da cintura fica atrás da frente do corpo, para as costelas e as mãos aparecerem.

**A Gralha** (`src/game/enemies/gralha/`; os números em `ATAQUE`):
- **O ataque** (`atacar`): sobe um pouco com as asas no alto (o aviso, 0,3 s), **mergulha** com as asas fechadas para
  trás, o corpo apontado para baixo e o bico aberto (0,42 s, a 9 m/s, reto para o peito do alvo), **bica** (o bico
  fecha: o instante do dano) e volta para a roda batendo as asas depressa.
- **Na caçada** (`ia.ts`): cada uma mergulha no seu tempo, de 2,5 a 4,5 s, nunca todas juntas. Pontos de partida:
  alcance 0,7 m, dano 6.

- **O tiro** (`ferir`; `efeitos.ts`; os números em `DANO`, `PENAS` e `SOPRO`): ela acende, leva o tranco (cai um pouco,
  tomba de lado, as asas dão um pulo, o bico abre) e **caem penas** (8 por tiro), devagar e balançando, até pousar no
  chão e sumir. No terceiro tiro (`estourarGralha`) o corpo some e fica o **estouro em fumaça**, com mais 12 penas. As
  penas de todas as Gralhas são uma malha só, e as nuvens outra (`src/game/enemies/nuvens.ts`, as mesmas da fumaça do
  Mestre).
- **Pousada** (`pousar`): em pé, as asas fechadas, o corpo erguido, as pernas para baixo; a cabeça vira aos trancos.

**O disfarce do Mestre** (`src/game/enemies/mestre/disfarce.ts`, `DISFARCE`; uma entrada, para o futuro): ele aparece
como **um corvo pousado**, parecido com as Gralhas mas maior (1,7 vez) e mais escuro. Fica em pé por **5 s**, a cabeça
virando aos trancos; depois **treme e cresce** (0,8 s), **estoura em fumaça e penas** (a tela treme) e o Mestre **sai de
dentro**, pequeno, crescendo até o tamanho dele (0,7 s) com o manto e os braços abertos, que fecham devagar.

**Falta ligar no jogo:** as balas acertarem a Gralha (os alvos das balas), o dano de verdade (a mordida e a bicada só avisam o instante), quem decide quando ele corre,
morde e se cobre (a inteligência), e a lamparina, que ainda não existe.

### Os sons (feitos em 17/nov; o desenvolvedor ainda precisa ouvir e dizer como soou)

Sintetizados na hora, como os dos Sombrios (`sons.ts` de cada pasta; `ouvirMestre`, `ouvirCorvo` e `ouvirGralha` tocam
cada som no momento da animação; a voz sai do corpo, no espaço). A assinatura do capítulo: o grasnado, o chiado de rádio
e o pano.
- **A Gralha:** cada batida das asas de pena (mais macia que a de couro da Asa sombria); de vez em quando o **grasnado**
  rouco (dois seguidos) ou os cliques do bico; **caçando**, grasna mais vezes, três seguidos, mais agudos.
- **O Mestre, levitando:** a **respiração** funda e seca, com um ronco; o **estalo de osso** quando a cabeça vira de uma
  vez; o **manto farfalhando**, mais forte com o vento e quando ele avança.
- **O grito:** no aviso ele **puxa o ar** (um chiado que sobe, um ronco, os ossos travando); o **grito sônico** é um
  grasnado enorme e rachado, metálico, com um grave que pulsa e um chiado de rádio por cima (diferente do grito da
  Mãe); o **manto abrindo** num golpe de pano e penas.
- **O tiro e o disfarce:** a Gralha levando tiro dá um guincho curto, com as penas arrancadas; estourando, um sopro
  abafado e o grasnado cortado. O Mestre saindo do disfarce: um baque, o sopro de fumaça, um grasnado grave e o manto.
- **As ações:** caçando, um **ronco** curto e rouco de tempos em tempos; na mordida, o ar sibilando no aviso e o **estalo
  seco de osso** do bico fechando; na luz, um **guincho de dor** que cai, o manto fechando e ele chiando enquanto ela
  bate. A Gralha atacando: um grasnado agudo no aviso, o ar do mergulho e o estalo do bico.
- **O corvo gigante:** sai num sopro com um grasnado grave; as asas pesadas enquanto voa; **explodindo**, um baque, o
  pano rasgando e as três Gralhas grasnando juntas.
- **Os volumes** (`provas.sonsDemonios()`, que agora mede também a Gralha e o Mestre): o grito é o mais forte (rms
  0,108, como a investida do Devora almas); a respiração, o osso e o manto ficam baixos (0,007 a 0,013).
- **O eco do cemitério** (10/dez, ideia do som do small-magic): a céu aberto, o eco de cômodo de madeira não serve. Um
  segundo eco, **distante**: o som volta uns 0,7 s depois, abafado (sem agudos), e volta de novo mais fraco; cada som
  escolhe quanto manda para ele (o grito do Mestre muito, um passo quase nada). Um atraso e um filtro em
  `src/audio/sintese.ts`, ligado só no mapa do cemitério.

## A Angústia

Uma **matéria sombria** que fecha alguns lugares do mapa. Só passa quem **ergue a lamparina para a frente**: a luz fica
mais forte e afasta a sombra, abrindo caminho.

## O mapa

**Reformulado em 23/nov** (acima): o cenário principal é **o cemitério**, ligado à mansão por portas que teletransportam
(cada capítulo continua sendo um mapa, com as regiões soltas nele). A ideia anterior, de 17/nov, era a mansão mudada: o
mapa do capítulo 2 nascendo de uma cópia do do capítulo 1 (o que o criador de mapas já faz), com a Sombra começando no
**porão**, que a porta emperrada do capítulo 1 (`docs/mansao-cap1.md`) abriria. Os corredores da mansão que ficam servem
agora de passagem. **Os detalhes do mapa vão ser pensados de novo.**

**A grama do cemitério** (10/dez, ideia do small-magic): as folhas não são plantadas no mapa; um ladrilho de folhas se
repete em volta da câmera, cada folha lê da placa de vídeo a altura, a cor e o vento do ponto onde caiu e rareia na
sua própria distância (sem linha onde a grama acaba), e se afasta de quem passa (o agente, a Sombra). Lá são 750 mil
folhas, pesado demais: aqui, **muito menos folhas e bem mais largas, só no Médio e no Alto** (no Baixo, só o chão
pintado). Também a neblina que clareia na direção da lua (`docs/iluminacao.md`).

## A lamparina (vale para o jogo todo; feita em 18/nov, menos a captura)

**Feito (18/nov):** `src/game/player/lamparina.ts` e o modelo `modelos/armas/lamparina.bbmodel` (era a armadilha: a
mesma lanterna). Na cintura, do lado esquerdo, balançando pela alça; com o C (26/nov: liga e desliga, sem segurar), a mão esquerda ergue na altura do
peito, a luz fica mais forte e sai o feixe (um cone macio, como o luar). A luz não é uma luz do three: entra na conta da
luz assada de cada material (`src/render/assada.ts`, LAMPARINA), a única luz que anda; sem sombra (a face de trás da
parede fica escura). No feixe (sem parede no meio) o Mestre se cobre e recua (`src/game/entidades`). O jogar a
armadilha saiu do código. Os números em `src/game/player/numeros.ts` (LAMPARINA). **A captura (absorver)** foi feita em 26/nov para o jogo novo (`docs/demonios.md`, "A captura": o
fantasma fraco, a lamparina nele, o tiro baixando a força).


A armadilha de captura **é a lamparina** (decidido em 17/nov). Ela já estava "para reformular" desde 12/nov (`docs/jogo.md`,
"As armas"); a reforma é esta:
- fica **na cintura** do agente, **acesa, iluminando** em volta (decidido em 18/nov: a uma distância média, uma luz
  **amarelada**);
- **o C** (18/nov: o F continua sendo o kit; 26/nov: liga e desliga, sem segurar) ergue a lamparina para a frente e sai um **feixe de luz** (2D, como
  o luar das janelas) à frente; o feixe **afasta o Mestre** (ele se cobre e recua). Não fica na troca de armas (o Q);
- **erguer a lamparina** ilumina a frente com mais força: abre a Angústia e afasta a sombra;
- **capturar:** erguida, ela **absorve** o fantasma (no lugar de jogar a armadilha na poça);
- **o jogar sai**: o arremesso, grudar e chamar de volta (`src/game/weapons/armadilha.ts`) são tirados quando a lamparina
  for feita.

## Os conflitos e o que decidir antes de construir

- **O contorno de luz** (`docs/iluminacao.md`) mantém os fantasmas visíveis no escuro. Para as Gralhas "observarem de longe" sem
  ser vistas, o contorno precisa ficar desligado nelas (só os olhos brilhando, por exemplo).
- **O nome:** "a Sombra" (o capítulo, a Dita) e "o Mestre" são o mesmo fantasma? E quem é ele na história (a Dita é a
  gralha; o Bento, o mordomo, era quem ouvia o rádio, mas o Mordomo está fora do projeto)?
- **As Gralhas quebrando lâmpadas:** uma lâmpada quebrada é estado novo no mapa (hoje a lâmpada é um objeto que acende
  e a luz dela é assada no cenário: `docs/iluminacao.md`). Apagar uma no meio do jogo pede decidir como a luz assada
  daquele lugar muda (uma segunda versão assada sem ela, ou só as lâmpadas com sombra podem quebrar), e se o jogador
  pode protegê-las atirando nas Gralhas antes.
- **Como se vence o Mestre:** ~~o que o enfraquece (a luz? o tiro?)~~ **O tiro atravessa** (decidido em 18/nov): a bala
  passa por ele e ele **falha** como uma imagem com defeito (`mestre/glitch.ts`: pula de lado aos trancos, estica, some
  por um quadro, um chiado), sem parar; ele não tem barra fora da luta. **Quem o afasta é a luz** da lamparina (23/nov:
  e o atordoa). A captura: a luz não afeta as Gralhas (23/nov), então ela não as absorve; se absorve o Mestre, que é
  imortal, continua em aberto.
- **A luta do chefe:** ~~onde (no porão?)~~ **no cemitério** (23/nov), numa arena circular, em 4 fases (acima).
- **O peso:** muitas Gralhas voando juntas. Um molde só com cópias que dividem tudo (`copiaDoMolde`), poucas peças por
  ave e um limite de quantas aparecem; as de longe só com os olhos.
- **O porão é um andar abaixo do térreo:** o formato do mapa começa no andar 0 (o térreo). Conferir se o criador de mapas
  aceita um andar -1; se não, é uma mudança de formato (`FORMATO` e a conversão). (23/nov: o cenário principal passou a
  ser o cemitério, ao ar livre; isto só vale se o porão voltar.)
- **A porta que teletransporta** (23/nov): hoje a porta só abre e fecha. Uma porta com destino (um ponto do mapa, com
  corte para o preto) é um tipo novo de abertura ou de objeto, e pode pedir um campo no formato do mapa (`FORMATO` e a
  conversão). As regiões do cemitério ficam soltas no mesmo mapa.
- **O cemitério ao ar livre:** a névoa densa é barata (e esconde a distância de desenho); a sombra da lua e os muitos
  corvos pesam nos níveis altos e no celular (os corvos parados como cópias juntadas; o bando voando limitado).
- **A Angústia no mapa:** é um elemento novo (uma área, como as de ambientação, ou um objeto). Também pode pedir uma mudança
  de formato.
- **O desempenho:** a lamparina é uma luz que anda com o agente; não dá para assar. Uma luz a mais é aceitável no
  celular; a sombra dela, não (só nos níveis altos).
- **No celular:** erguer a lamparina é um botão a mais na tela.

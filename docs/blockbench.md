# Blockbench: os modelos dos personagens

Decidido em 10/nov: os personagens, os objetos do cenário e as armas são feitos no **Blockbench**, um programa grátis
feito para modelos em blocos com textura em pixel. O desenvolvedor modela e pinta; o jogo lê o próprio `.bbmodel` (sem exportar nada) e anima em código.

## Os arquivos

| Onde | O quê |
| --- | --- |
| `modelos/<nome>.bbmodel` | Um personagem (o agente: `agente.bbmodel`; a Lara: `lara.bbmodel`; o Nicolas: `nicolas.bbmodel`; o Victor: `victor.bbmodel`; o Leonardo: `leonardo.bbmodel`). A textura vai dentro do arquivo; o jogo lê este mesmo arquivo (`src/render/bbmodel.ts`) |
| `modelos/objetos/<tipo>.bbmodel` | Um objeto do catálogo do criador de mapas, com o nome do tipo (`cadeira.bbmodel`) |
| `modelos/aberturas/<tipo>.bbmodel` | As portas e janelas: `porta-comum`, `porta-dupla`, `porta-grande`, `janela`, `janela-grande` |

O primeiro é `modelos/agente.bbmodel`: o Matheus, já ligado no Testar do criador de mapas. Com o `npm run dev` aberto,
salvar no Blockbench atualiza o jogo (se o Testar estiver aberto, saia e entre de novo).

## As regras (para o jogo conseguir animar)

- **Não renomeie nem mude a ordem das pastas** do Organizador. O código gira cada pasta pelo nome:
  - o corpo: `raiz` › `quadril` › `tronco` › `pescoco` › `cabeca`; `braco_e` › `antebraco_e` › `mao_e`; `coxa_e` › `canela_e` › `pe_e`
    (e os `_d`);
  - a mão (dentro de `mao_e`): `indicador_e`, `medio_e`, `anelar_e`, `minimo_e` e `polegar_e`, cada um com a
    `..._ponta_e` dentro (a segunda falange);
  - o rosto (dentro de `cabeca`): `olho_e` (com a `iris_e` dentro), `sobrancelha_e` e `boca`. São peças finas na frente
    do rosto: o código mexe nelas para as expressões (piscar, medo, dor, raiva, surpresa, esforço) e para o olhar;
    a `boca` é a boca **aberta** (dentes e o escuro): fechada, ela some e fica a boca pintada no rosto, na cabeça;
  - o cabelo (dentro de `cabeca` › `cabelo`): a casca, a coroa e o topete ficam parados; **toda pasta que começa com
    `mecha_` balança com física** (a gravidade e o tranco da cabeça). Para uma mecha nova: crie uma pasta `mecha_algo`
    dentro de `cabelo`, ponha o ponto de giro na raiz (onde ela nasce) e o bloco pendurado para baixo. O jogo acha os
    limites sozinho pelo lugar da raiz (as de trás não vão para a frente, as da franja não entram no rosto, as dos
    lados não entram na cabeça);
  Se faltar uma, o jogo avisa no console (F12) e aquela parte fica parada.
  `_e` é o lado esquerdo do personagem, `_d` o direito.
- **O ponto de giro de cada pasta é a junta** (o ombro, o cotovelo, o joelho). Se mudar o tamanho de um braço, leve o ponto
  de giro junto (painel Transformar, campo "Pivô").
- **Escala: 32 unidades = 1 metro.** O Matheus tem 56 unidades (1,75 m). A grade do Blockbench marca 16 unidades (meio metro).
- **A frente é o sul (+Z).** O rosto fica na face sul da cabeça.
- **64 px por metro nos personagens** (decidido em 10/nov; o cenário continua com 32): a textura tem o dobro de pixels do
  espaço de UV, então cada unidade tem 2 × 2 px para pintar. A frente e os lados da cabeça (`cranio`) e as peças do rosto (olhos,
  íris, sobrancelhas, boca) têm UV próprio, com 4 × 4 px por unidade: o rosto, o nariz, as orelhas e a barba são pintados ali, e as
  peças finas dão a expressão. Deixe essas oito sem Box UV.
- **Equilibrado, não super-realista** (pedido em 10/nov; refinado em 11/nov, ver "Os personagens em blocos refinados"):
  o rosto continua pintado na frente da cabeça, sem mandíbula separada no Matheus; o nariz e as orelhas são blocos
  pequenos por cima da pintura.
- O modelo tem bastante peça (214 blocos), mas o jogo junta os blocos de cada pasta numa malha só: o peso vem do número
  de pastas, não de blocos. Detalhe à vontade dentro das pastas que já existem.
- **Proporções quase realistas:** cabeça só um pouco maior, mãos normais. O terror vem da ambientação e dos fantasmas.
  **As medidas do Matheus (19/nov, o passo 1 da etapa 3 de `docs/plano-visual.md`),** em cm: de ombro a ombro com os
  braços, 51,6 (eram 62,8); o tronco, 35 de largura (39,4); o braço, 10,5 × 11,6 (14,1 × 15,6); o antebraço, 9 (10,9); a
  mão, 8,5 (10,2); o quadril, 35 (39); a coxa, 16 (17,2). A linha do meio do braço fica a 20,75 cm do meio do corpo (o
  pivô do ombro, do cotovelo e do pulso: x = 6,64 unidades; era 7,9). A cabeça inteira (o rosto, o cabelo, as mechas)
encolheu 10% em volta do pivô dela, sem repintar: 20 × 22,5 (era 22 × 25), e o topo do cabelo fica a 1,76 m (era 1,79). Os outros
  humanos ainda têm as medidas antigas: recebem as mesmas quando o Matheus estiver aprovado.
- Peça nova (um coldre, óculos, o cabelo com mais volume): ponha dentro da pasta que deve levá-la junto (óculos na
  `cabeca`, coldre na `coxa_d`). A bota fica na pasta do pé (`pe_e`): é por ela que o jogo acha a sola e põe os pés no chão.
- Uma textura só por modelo (a primeira da lista é a que vale).
- **Malha livre (o modo "Mesh" do Blockbench) funciona desde 23/nov:** faces de 3 ou 4 vértices, com giro, dentro das
  mesmas pastas; cada face sai lisa (a luz plana, o jeito low poly). A frente da face é o lado de onde os vértices aparecem
  no sentido anti-horário: se uma face sumir no jogo, ela está do avesso (no Blockbench, "Inverter normais"). Nenhum
  modelo usa ainda: o teste gerado por script foi descartado (`docs/plano-visual.md`, etapa 3); fica para o que for
  modelado à mão.

## Os personagens em blocos refinados (decidido em 11/nov)

As pessoas e os fantasmas são **menos "Minecraft"** que o cenário: o corpo é feito de muitas peças pequenas, chanfradas
e inclinadas. Os objetos, as portas e as armas continuavam simples; **desde 18/nov os objetos que a câmera mostra de perto também são refinados** (os móveis do escritório do Victor: `docs/cenas.md`), sempre uma malha e uma textura por objeto. O Matheus (214 blocos; eram 89) e a Mãe (259; eram
118) já estão assim; o Glutão, os Sombrios, Lara e Nicolas nascem assim. Os modelos antigos estão no git.

**As pessoas ficam mais limpas (decidido em 19/nov).** Os fantasmas estão bons e continuam como estão. Os humanos
(Matheus, Lara, Nicolas, Victor, Leonardo) tinham quadrados de detalhe demais: continuam detalhados e bem polidos, mas com
**menos blocos**. O trecho chanfrado e as peças inclinadas que dão a forma do corpo ficam; o enfeite pequeno (costura,
fivela, bolso, desgaste) vai para a textura. Cada bloco precisa de um motivo: muda a silhueta ou se mexe. O modelo tem que
ser **fácil de animar** (nada de peça que atravessa a outra quando a junta dobra). A revisão é a etapa 3 de
`docs/plano-visual.md`.

**O Matheus limpo (20/nov): de 217 para 144 blocos.** O que mudou no arquivo:
- **Os membros são peças inteiras,** e não fatias empilhadas (a manga parecia uma sanfona): em cada braço, a ombreira, o
  braço, o antebraço e o punho dourado, cada um com dois blocos cruzados; em cada perna, a coxa em duas peças (afina para
  o joelho) e a panturrilha. O tronco são duas peças (a cintura e o peito), o quadril uma e o cinto outra, com três blocos
  cruzados cada.
- **Pintado, e não mais em bloco:** os suspensórios e a fivela, a abertura da jaqueta, as costuras, a sombra embaixo do
  peito, a dobra do cotovelo, a boca do bolso da calça, a fivela do cinto. Saíram os blocos do peitoral, das lapelas, das
  alças, dos glúteos, a tampa da mochila, a bolsa direita e os bolsos da coxa.
- **A pintura nova não tem grão:** três tons de cima para baixo em cada face (a luz vem de cima). Ela fica numa faixa
  nova embaixo da textura: o UV cresceu de 128 × 208 para 128 × 256 (a imagem, de 256 × 416 para 256 × 512), e o que já
  existia não saiu do lugar. O lado direito pinta nos mesmos retângulos do esquerdo.
- **Ficaram como eram:** a cabeça e o cabelo, o pescoço, as mãos e os dedos, a gola, o trapézio, os frascos, a joelheira
  e as botas inteiras (as botas novas, lisas, perdiam o cadarço). A mochila ficou mais estreita e ganhou um rolo em cima.
- Os nomes e a ordem das pastas e os pivôs não mudaram. É pintura feita por script: pede o retoque do desenvolvedor.

- **O trecho chanfrado:** um braço, uma coxa ou a cintura não é um bloco só: são três blocos cruzados na mesma altura
  (um largo e raso, um médio, um estreito e fundo), e o corte fica um octógono. Vários trechos empilhados, cada um um
  pouco mais fino, fazem o membro afinar (bíceps, pulso, coxa, panturrilha).
- **As peças inclinadas** dão o que o bloco reto não dá: o trapézio, o topo do ombro, o peitoral, a orelha, o nariz, o
  peito do pé, os tufos do cabelo; na Mãe, o busto, as clavículas, as escápulas, a espinha saltada.
- **A cabeça não é um cubo:** o meio com o rosto pintado, as têmporas recuadas, as bochechas e o queixo mais estreitos; o
  nariz e as orelhas são blocos por cima da pintura. O rosto do Matheus foi refeito em 11/nov no jeito
  dos outros (os olhos amendoados, o nariz, a boca e a barba por fazer pintados pela posição; a pintura antiga, apertada a
  84% da largura, deixava o rosto estranho); as alças dele vão do cinto ao ombro e descem atrás até a mochila. Na Mãe o rosto recua
  em dois degraus para os lados, o queixo afina em três até a ponta, as maçãs do rosto são peças inclinadas e o topo
  do cabelo é uma cúpula chanfrada (pedido em 11/nov: o rosto estava quadrado).
- **Não pesa:** o detalhe vai **dentro das pastas que já existem**. O jogo junta tudo numa malha só (uma chamada de
  desenho por personagem); o que custa é pasta nova (junta), não bloco. Por isso **a saia e a anágua da Mãe ficaram
  como eram** (cada painel é uma junta com física) e as mechas dela só afinam até a ponta, sem pasta nova.
- **A pintura** de cada peça nova nasceu da projeção da pintura do bloco antigo (os botões, as costuras e o rosto
  ficaram no lugar): nos degraus entre os trechos ela é aproximada e pede retoque à mão.

## O Matheus refinado no Blender (13/dez, em teste)

O teste de deixar os personagens low poly, no estilo da folha de referência do Matheus (facetado, pontiagudo), **refinando o
modelo que já existe** em vez de fazer outro. Ainda fora do jogo: só o script e as fotos.
- **O que não deu certo (13/dez):** montar o Matheus em cima de um corpo pronto da internet. A base é realista e puxava
  para proporção de gente de verdade; o rosto e o cabelo por script não chegavam no desenho; e recomeçava o que já
  funciona (o esqueleto, as animações, as expressões). O script e a base saíram.
- **O caminho:** `tools/blender/agente.py` lê o `modelos/agente.bbmodel` e monta no Blender o modelo como ele é (os
  blocos, a textura em pixel, as juntas como grupos de vértices), e refina por cima sem mexer no esqueleto nem nas
  proporções. As fotos saem com o atual e o refinado lado a lado.
- **Feito, para ele julgar o estilo:** a cabeça e o cabelo. A cabeça facetada no lugar dos blocos, mais comprida e
  madura (o queixo desce um pouco), com o rosto em relevo: o osso da testa, as órbitas, as maçãs, o nariz que sai do rosto,
  os lábios e o queixo. Os olhos, as íris, as sobrancelhas e a boca são as mesmas peças, no mesmo lugar (o plano
  z = 3,15), e ficam fundos porque o rosto em volta sai mais: as expressões servem sem mexer. A frente do rosto leva a
  pintura dos blocos que saíram, projetada de frente (a barba por fazer, a boca pintada, as sombras); o resto, as cores
  tiradas da textura. O cabelo é um casco escuro com mechas grossas por cima (folhas com a quina no meio, que alargam e
  terminam em ponta), no estilo que ele pediu (o do Life is Strange, mais cartoon; pontas finas não): a franja que nasce
  na risca e atravessa a testa, o alto bagunçado, os lados por cima da orelha, e atrás duas camadas, a da nuca solta até a
  gola. As mechas da franja e da nuca ficam nas mesmas juntas que balançam.
- **O corpo (feito, para ele julgar):** os mesmos blocos, com a textura deles, só mudam de largura ao longo da altura (a
  tabela `AFINA` do script, por junta): os braços e as pernas afinam para a ponta, o ombro arredonda em cima, a cintura
  estreita (o tronco em V) e a bota fica mais larga que a canela. Os blocos do corpo já eram oitavados (as caixas _a, _b,
  _c), então não precisou chanfrar.
- **Falta:** ele aprovar; a pintura dos
  lados da cabeça e do cabelo (hoje uma cor lisa); e o jogo ler o modelo refinado (ele lê o
  `.bbmodel`; o refinado sai do Blender em glTF, o que pede um leitor novo só para esses personagens).

## O Matheus gerado por IA (13/dez, guardado)

**Parado por decisão dele (11/dez): fica guardado como está, sem mexer mais por enquanto.** O que existe funciona no Ver
modelos; os dedos e as mechas do cabelo não foram feitos.

O refinado em blocos ainda não era o que ele imaginava; o teste agora é gerar o modelo por IA a partir do conceito.
- **A imagem:** o conceito limpo por um gerador de imagem (sem armas, lamparina, mochila nem alças; mais maduro; em pose
  A, com luz neutra), guardada em `modelos/testes/matheus-frente.webp`.
- **A malha:** o Meshy fez a melhor prévia (com textura e até animado), mas só deixa baixar no plano pago. A de graça
  veio do Hunyuan3D-2 (a demonstração no Hugging Face, pela API dela): `modelos/testes/matheus-hunyuan.glb`, 278 mil
  triângulos, sem cor, tudo junto. A licença do Hunyuan é da Tencent e restringe alguns territórios: conferir antes de
  publicar.
- **O que o script faz** (`tools/blender/matheus_ia.py`): alisa a malha (ela vem em degraus), reduz para uns 5 mil triângulos, igual dos dois lados, e junta os que ficam no mesmo plano (o facetado vem daí), põe em
  1,75 m, pinta projetando a imagem de frente (cada parte tem a cor dela; quem olha para a frente puxa para a pintura da
  imagem) e separa em cabelo, cabeça, mãos, camisa, cinto, calça e botas, pela cor e pelo lugar no corpo. Sai
  `modelos/testes/matheus-lowpoly.glb`, com a cor nos vértices.
- **Sem normal map**, por enquanto: o estilo é facetado e isso vem da malha; o mapa alisaria as facetas e pesa no celular.
- **O esqueleto** (o mesmo script): as juntas do `agente.bbmodel`, com os mesmos nomes (raiz, quadril, tronco, pescoco,
  cabeca, braco/antebraco/mao, coxa/canela/pe, _e e _d), medidas na malha; os pesos pela distância a cada osso, alisados
  pela malha; os braços e as pernas saem da pose A para a pose do jogo (retos para baixo). Uma pose de teste (o braço
  erguido, o joelho dobrado, a cabeça virada) dobra sem rasgar; a axila ainda faz uma ponta.
- **O rosto:** a pele fica lisa e as peças que o jogo mexe vão por cima, cada uma na junta dela (olho_e/d com a íris,
  sobrancelha_e/d, boca): plaquinhas viradas para a frente, encostadas na pele.
- **No jogo** (`src/render/pele.ts`): o jogo lê o .glb e usa só o nome, o pai e o lugar de cada junta; monta os mesmos
  grupos de um .bbmodel, e a animação do agente serve como está (parado, andar, correr, a arma na mão). A malha entra com
  os pesos de verdade pelo `vestir`. Por enquanto só no **Ver modelos**: "Matheus (teste da IA)"; o Matheus do jogo
  continua o dos blocos. O arquivo é baixado só quando escolhem.
- **Falta:** os dedos (as juntas existem, mas a mão é uma peça só e não fecha na arma), as mechas do cabelo que
  balançam, a lamparina e a mochila nele, a cor virar textura, as costas (inventadas pela ferramenta, só a frente foi
  enviada) e tirar o .glb de modelos/testes/ quando ele for aprovado.

## A Lara (11/nov)

`modelos/lara.bbmodel`: a batedora da C.R.O.S., a que vai na frente para ver o caminho (corajosa, rápida, um pouco
impulsiva: é ela que corre atrás do Espectral na Intro). Negra, 1,66 m (1,76 com o coque), mais baixa e mais magra que o
Matheus, com o quadril mais largo que os ombros. O desenho (decidido em 11/nov, com uma referência do desenvolvedor):

- **O rosto:** maçãs altas, nariz fino com sardas (algumas douradas), lábios cheios, olhos amendoados cor de âmbar.
- **O cabelo:** cacheado, preso num coque alto com uma faixa dourada, e dois cachos soltos na frente das orelhas (as
  pastas `mecha_cacho_e` e `mecha_cacho_d`, que balançam). Brincos dourados de gota.
- **A roupa:** camisa de gola alta cinza-chumbo com o zíper dourado, as mangas arregaçadas; colete curto de lona
  verde-oliva com o debrum mostarda, zíper, bolsos e o rádio preso no peito; mochila pequena; calça cargo com bolsos nas
  coxas e joelheiras; luvas sem dedos; botas de cano baixo com cadarço. O verde e o mostarda separam ela do azul do
  Matheus de longe, no escuro.
- **As pastas são as do Matheus** (as mesmas juntas, os mesmos nomes): andar, mãos, expressões e armas funcionam sem
  mudar nada. A mão é a dele, um pouco menor. O jogo monta com `montarAgente('lara')`.
- **A textura** (512 × 256) nasceu de um gerador, como os objetos: cada face tem o seu retângulo, pintado pela posição no
  corpo (o desenho continua de um bloco para o outro). O rosto tem 128 px por metro, os olhos e o nariz 256. É o ponto de
  partida para repintar à mão.
- **Falta:** a lanterna na mão (um modelo em `modelos/armas/`, com a empunhadura e o ponto de onde sai a luz), a rota, as
  falas e a cena do escritório: vêm com a Intro.

## O Nicolas (11/nov)

`modelos/nicolas.bbmodel`: o novato da C.R.O.S. Não é tímido: é confiante demais, não sabe trabalhar em equipe e
gosta de decidir por conta própria. Branco, 1,83 m, o mais alto dos três. O desenho (decidido em 11/nov, com uma
referência do desenvolvedor; os traços, não o personagem dela):

- **O rosto:** nariz comprido, olhos verdes de pálpebra pesada (o olhar de quem já sabe), sobrancelhas grossas,
  bochechas coradas, orelhas de abano e o bigode de guidão com as pontas enroladas para cima. A boca fechada é um
  sorriso de canto; aberta, mostra os dentes.
- **O cabelo:** castanho e liso, repartido à direita, com um topete que cai de lado na testa (as pastas
  `mecha_franja_1` e `mecha_franja_2` balançam) e costeletas.
- **A roupa:** a farda da C.R.O.S. (o corte do Matheus, ver "A farda" em `docs/jogo.md`) na cor e com o equipamento da
  função dele, **comunicação e mecânica**: a jaqueta fechada de gola alta e lapelas em vermelho-escuro desbotado, com a
  carcela de botões dourados e a faixa dourada no punho; as alças de couro do rádio pela frente, com o monofone na
  esquerda e um medidor de mostrador verde na direita; o rádio de campanha nas costas, com os botões e a antena (o
  ponto mais alto: 1,92 m, abaixo das portas); o cinto com as bolsas, a chave inglesa pendurada, a chave de fenda e um
  rolo de cabo; luvas de trabalho; a calça cinza com o vinco de nova, joelheiras e botas altas engraxadas. O distintivo
  da C.R.O.S. no ombro esquerdo (ele tem orgulho) e o fone num ouvido só, com o microfone.
- **As cores:** o vermelho-escuro separa ele do azul do Matheus e do verde e mostarda da Lara.
- **As pastas são as do Matheus**, como na Lara; a mão é a dele, sem luva. O jogo monta com `montarAgente('nicolas')`.
- **A textura** nasceu do mesmo gerador da Lara: o ponto de partida para repintar à mão.

## O Victor (11/nov; guardado em 17/nov)

> **17/nov:** a função de ocultista e a roupa passaram para o Leonardo (abaixo). **18/nov:** o Victor volta como o chefe
> do departamento do Matheus (a cena 2 do capítulo 0, `docs/cenas.md`), com este modelo. **18/nov, a roupa de chefe**
> (pela referência do desenvolvedor): sai o sobretudo (as pastas `casaco_*`, a frente, as lapelas, o capuz) e entram a
> camisa social branca de manga comprida, a gravata azul-marinho com bolinhas (larga, com o nó e a ponta em bico:
> `gravata_cima`, `_baixo`, `_ponta`, `_laco`), o cinto preto com a fivela prateada, a calça social azul-marinho com o
> vinco, o sapato social preto e o relógio no pulso esquerdo (`relogio_pulseira`, `relogio_mostrador`). O rosto e o
> cabelo ficam. A descrição abaixo é a do ocultista, de antes.

`modelos/victor.bbmodel`: um personagem secundário, para usar mais tarde. O ocultista da C.R.O.S., 35 anos (eram 45: mudado em 11/nov, a pedido): sente os
fantasmas e consegue bani-los, com magia, sem armas. Branco, magro, 1,84 m. O desenho (com uma referência do
desenvolvedor; os traços, não o personagem dela):

- **O rosto:** magro, as maçãs saltadas, olheiras leves de quem dorme pouco, a barba por fazer, sobrancelhas grossas e
  baixas (o olhar duro), olhos cinza-azulados, a boca séria de cantos caídos.
- **O cabelo:** grisalho cedo (escuro com fios brancos), em mechas grossas penteadas para trás, de alturas diferentes,
  com uma ponta levantada na frente, mais branca; os lados curtos e a nuca mais escuros. Sem mecha com física.
- **A roupa:** sobretudo preto de lã até o joelho, aberto, com lapelas largas; por baixo, o moletom cinza com o capuz
  caído em volta do pescoço e o punho aparecendo na manga; camisa cinza-escura com a gravata preta de listras finas;
  calça e botas pretas; anéis de prata no anelar esquerdo e no médio direito.
- **A barra do sobretudo** fica em três pastas dentro do `quadril`: `casaco_d` e `casaco_e` (a frente e o lado de cada
  perna, o ponto de giro na cintura) seguem as coxas, e `casaco_tras` abre quando ele corre
  (`src/game/player/animacao.ts`). Qualquer personagem com essas pastas ganha a barra que mexe.
- **As pastas são as do Matheus**, como na Lara e no Nicolas (sem as mechas `mecha_`). O jogo monta com `montarAgente('victor')`.
- **Falta (quando ele entrar no jogo):** a magia (os gestos, os efeitos), sentir e banir; ver "O Victor" em `docs/jogo.md`.

## O Leonardo (17/nov)

`modelos/leonardo.bbmodel`: **o ocultista da C.R.O.S.** Tomou o lugar do Victor (17/nov), com a função e a roupa dele; o
Victor fica guardado para algum uso futuro (o modelo dele não foi mexido). 228 blocos, textura 512 × 352. O desenho (com
uma referência do desenvolvedor; os traços, não a pessoa da foto):

- **O rosto:** pálido, de rosto limpo (sem barba), as sobrancelhas baixas e escuras. **Heterocromia:** o olho esquerdo
  dele é **prateado** e o direito é **preto**.
- **O cabelo:** **azul-escuro**, repartido no meio, **até o pescoço**, com as pontas num azul mais vivo. Os lados
  (`mecha_lado_e`, `mecha_lado_d`), as mechas da frente que emolduram o rosto (`mecha_frente_e`, `mecha_frente_d`) e as
  três da nuca (`mecha_nuca_1` a `_3`) balançam com as molas. Uma **franja pequena** na testa, caída para a esquerda de
  quem olha de frente (`mecha_franja_1`), também.
- **A roupa é a do Victor**, com um ajuste: o sobretudo ganhou corpo (`sobretudo_costas`, `_lado_*`, `_frente_*` e os cantos
  chanfrados, no `tronco`), da cintura aos ombros, saindo da largura da barra e fechando para cima; antes a barra, mais
  larga que o tronco magro, ficava aberta em cima. O sobretudo preto de lã até o joelho (a barra mexe: `casaco_d`, `casaco_e`,
  `casaco_tras`), o moletom cinza com o capuz caído, a camisa com a gravata, calça e botas pretas, os anéis de prata.
- **Nasceu do Victor** (um gerador trocou as cores da pele, dos olhos e do cabelo na textura, tirou a barba e o cabelo
  penteado para trás, e pôs o cabelo novo): as pastas são as do Matheus. O jogo monta com `montarAgente('leonardo')`.
- **Tentado e recusado (17/nov):** um pesquisador de jaleco branco; não combinou com ele.
- **Falta (quando ele entrar no jogo):** a magia (os gestos, os efeitos), sentir e banir; ver "O Leonardo, o ocultista"
  em `docs/jogo.md`.

## Os objetos (móveis, máquinas, lâmpadas)

- **O arquivo tem o nome do tipo** em `modelos/objetos/` (o mapa guarda só o nome). Objeto novo: o arquivo e uma linha no
  catálogo `src/maps/objetos.ts` (o nome na tela, o grupo, o tamanho em metros para a colisão e a escolha).
- **32 px por metro** (como as paredes e o chão): 1 pixel por unidade. Cada face com UV próprio (sem Box UV), para pintar
  à vontade. A pintura que dá a cara do jogo: veio e nós na madeira, ferrugem e arranhões no metal, trama e dobras no
  tecido, pó no lençol, e em toda peça **a borda um pouco mais escura e a sombra embaixo**.
- **A origem é o centro da base** e **a frente é o sul (+Z)**, o lado que fica para a sala quando encosta na parede.
- **Bloco que brilha** (a chama, a lâmpada, a tela): o nome começa com `luz_`. Ele não recebe sombra e escurece quando a
  luz está no modo "apagada". A luz que ilumina a sala é do catálogo: o campo `luz` (onde ela fica no objeto, a cor, a
  força, o alcance).
- **Onde encosta** (o campo `apoio` no catálogo): no chão (padrão), no teto (a origem é o ponto que toca o teto; o
  modelo desce) ou na parede (a origem é o pé da placa, encostada; o jogo põe a 1,8 m do chão).
- **Leve:** os blocos de cada pasta viram uma malha só, e cada objeto do mapa é uma cópia que divide a geometria e a
  textura com os outros do mesmo tipo. Prefira uma pasta só (`raiz`) a menos que uma parte precise mexer.
- Os objetos de hoje (38) nasceram de um gerador, em 10/nov: são o ponto de partida para repintar e detalhar à mão.

## As portas e janelas

- Continuam sendo **aberturas** no mapa (presas à parede: o buraco, o estado, a chave, a colisão e o luar são do jogo);
  só o desenho vem do modelo.
- **O referencial é o da abertura:** a origem no começo do vão, no chão; x ao longo da parede (a largura), y para cima,
  z atravessando a parede (ela tem 12 cm: de −0,06 a +0,06 m). Os vãos têm medida fixa por tipo: porta comum 1 m × 2,1 m,
  dupla 2 m × 2,1 m, grande 2 m × 2,8 m; janela 1 m e janela grande 2 m, de 0,9 a 2,1 m do chão.
- **As folhas** ficam nas pastas `folha_1` (o ponto de giro na dobradiça, em x = 0,01) e `folha_2` (em x = largura − 0,01).
  O jogo gira essas pastas para abrir e fechar; o resto (guarnições, cornija) fica parado.
- **A janela:** o luar entra pelos vidros entre as divisões, que o jogo calcula pelas medidas do tipo (no meio na
  janela; em quartos na grande). Se mudar as divisões no modelo, avise: o luar precisa acompanhar.

## O que não vai para o Blockbench (e por quê)

| O quê | Por quê |
| --- | --- |
| Paredes, pisos, tetos e escadas | São montados pelo mapa (cada parede tem o seu tamanho e os seus cantos). A pintura deles é imagem: `texturas/<nome>.png` (abaixo) |
| O corrimão automático das escadas | Muda com cada escada. Usa a mesma madeira em pixel do guarda-corpo |
| O luar (o feixe, a mancha, a poeira) | É um efeito de luz, não um objeto |

## As texturas do cenário (paredes, pisos, tetos, escadas)

- Uma imagem por textura em `texturas/<nome>.png`, **32 × 32 px = um bloco de 1 m**. O nome é o que o mapa guarda.
- **Sem costura:** a textura se repete lado a lado; o que sai por uma borda tem que entrar pela outra. Para pintar com a
  emenda à vista, um editor de pixel com o modo lado a lado (Piskel, grátis no navegador; LibreSprite) é melhor que o Blockbench.
- Textura nova: o PNG e uma linha no catálogo `src/maps/textures.ts` (o nome na tela, em que paletas aparece, a cor de base).
- **O cenário é o fundo calmo** (19/nov, a etapa 2 de `docs/plano-visual.md`): o personagem tem que ser a coisa mais
  nítida da imagem. O motivo de um papel de parede é tom sobre tom, pequeno e em meio-salto (as colunas alternadas descem
  meia altura, para não formar grade); o piso não tem pixels soltos de cor muito diferente. A medida é a **faixa de
  claridade** da textura (do 5% mais escuro ao 5% mais claro, de 0 a 255): o `papel-floral` tinha 54 e ficou com 17
  (o damasco); o `ladrilho-xadrez` tem 154, o `ladrilho-hidraulico` 116, o `granilite` 53. As madeiras escuras (lambri,
  forro, tábua, taco) ficam entre 23 e 32 e não precisam mudar. Faixa de aviso e outras marcas de perigo são contraste
  de propósito.

## As armas

- `modelos/armas/<nome>.bbmodel`, com **64 px por metro** (como os personagens: aparecem de perto, na mão). As três de
  hoje (`pistola`, `escopeta`, `armadilha`) nasceram de um gerador em 10/nov, com as medidas do laboratório.
- **O cano aponta para +z** e y é para cima.
- Pastas com nome fixo:
  - `empunhadura` (vazia): o ponto que vai na mão. Mova a pasta para mudar onde a mão segura;
  - `cano` (vazia): de onde sai o tiro e o clarão (na armadilha, a íris de cima, de onde sai o raio);
  - `bomba` (só a escopeta): a bomba de madeira, que corre para trás no tiro.
- Bloco `luz_` brilha sozinho: o frasco de ectoplasma da pistola e o vidro da armadilha.
- Como a mão segura cada uma (o giro e o ponto na palma) fica em `src/game/player/arma.ts`: a pistola e a escopeta com o
  cano seguindo os dedos, a armadilha pendurada pela alça.
- `modelos/armas/cartucho.bbmodel` (12/nov): o cartucho da recarga da escopeta, na mão esquerda. A origem é o meio da tira
  (onde os dedos seguram) e as balas descem para −y. As balas são as pastas `bala_1` a `bala_4` (a origem de cada uma
  no topo dela, onde encaixa na tira), todas `luz_` (o Demantino brilha): a recarga tira cada pasta da tira e leva
  até o bloco `camara_sal` da escopeta (`src/game/player/recarga.ts`).

## Passo a passo

1. **Abrir o Blockbench.** Use direto no navegador em https://web.blockbench.net ou instale em https://www.blockbench.net
   (botão Download, versão Windows). O instalado é melhor: salva direto na pasta do projeto.
2. **Abrir o Matheus:** Arquivo → Abrir modelo → `modelos/agente.bbmodel`.
3. **Olhar em volta:** botão direito gira, botão do meio move, rodinha aproxima. À direita, o Organizador mostra as pastas
   (as juntas) e os blocos.
4. **Os três modos** (no alto, à direita):
   - **Editar:** clique num bloco para escolher; as setas movem, a ferramenta de tamanho estica. O painel Transformar mostra
     os números exatos.
   - **Pintar:** escolha o pincel e a cor e pinte direto no modelo, pixel por pixel. Dá para pintar também no painel UV,
     à esquerda (a textura aberta).
   - **Animar:** não use por enquanto: as animações ficam no código (andar, correr, esquivar, mirar).
5. **Testar uma junta:** no modo Editar, escolha a pasta `braco_e` e gire (ferramenta de girar). O braço inteiro deve girar
   pelo ombro. Desfaça com Ctrl+Z.
6. **Salvar:** Arquivo → Salvar modelo (Ctrl+S), por cima de `modelos/agente.bbmodel`. No Blockbench do navegador, o arquivo
   vai para Downloads: copie para `modelos/` no lugar do antigo.
7. **Ver de perto:** Modo desenvolvedor → **Ver modelos**. O personagem sozinho, com a câmera girando em volta, a luz
   de estúdio ou a do jogo (uma lâmpada no escuro), e botões para a animação (parado, andando, correndo, esquiva, queda), a
   expressão, a pose das mãos, a arma na mão, os gestos de parado e o ângulo (corpo, rosto, mãos, pés, costas). As armas e os objetos
   também aparecem sozinhos (escolha no seletor Modelo). Mostra também a altura e o peso do modelo.
8. **Ver no jogo:** no criador de mapas, aperte **Testar (T)**. Não precisa exportar nada. Para ver o rosto, ande para
   trás (S) e o agente vira de frente para a câmera. No Testar, as teclas **1 a 6** mostram as expressões (neutra, esforço,
   medo, dor, raiva, surpresa), **7 a 9** as mãos (punho, aberta, apontar) e **0** volta ao automático; **J** toma dano, **F** usa um kit, **K** faz ele cair; **Q** troca a arma na mão; o botão direito mira e o esquerdo atira (o clarão sai na pasta `cano`) ou joga a armadilha (um clique a chama de volta).

## Os fantasmas

- `modelos/fantasmas/<nome>.bbmodel`, com 64 px por metro (o rosto com 128), como os personagens. A primeira: a Mãe
  (`mae.bbmodel`, nasceu de um gerador em 10/nov, para detalhar à mão; refeita por outro em 10/dez: pálida, de luto, a
  boca que rasga, `docs/mae-perseguidora.md`).
- As juntas pelos mesmos nomes do Matheus (quadril, tronco, pescoco, cabeca, braco/antebraco/mao, os dedos, coxa/canela/pe).
  A Mãe tem mais algumas: o `peito` dentro do `tronco` (a coluna dobra em dois lugares) e as clavículas `ombro_d` e
  `ombro_e` (os braços saem delas: o ombro sobe quando o braço passa da altura dele). O rosto também é feito de pastas
  dentro da `cabeca`:
  - `mandibula`: o queixo, preso atrás, perto das orelhas, que cai no grito. Em cima dele fica a `boca_dentro`, escura:
    com a boca fechada ela some dentro da cabeça;
  - `olho_d` e `olho_e`: os blocos `luz_` ficam dentro delas, e os olhos estreitam, arregalam e quase fecham;
  - `sobrancelha_d` e `sobrancelha_e`: franzem e sobem.
- **O que balança:** toda pasta `mecha_...` (o cabelo, presa na cabeça) e `saia_...` (a saia, presa no quadril; a ponta
  de cada painel numa pasta dentro dele, `saia_N_ponta`) balança com mola sozinha. Pasta nova com esses nomes já balança.
- Por baixo da saia, a anágua: blocos fixos na pasta `anagua` (sem física), entre os painéis, para não
  aparecerem frestas quando a saia balança. As mechas da frente nascem na borda do rosto, não na frente dele.
- Os olhos que brilham: blocos `luz_`. Na Mãe, a cor e a força do brilho mudam com a expressão: ficam vermelhos na caça
  e no ataque e apagam quando ela está exausta.
- Personagem (o Matheus, os fantasmas): o jogo junta tudo numa malha só com ossos (uma chamada de desenho). Para você não
  muda nada: as pastas continuam sendo as juntas.

## Os demônios (12/nov)

- `modelos/demonios/<nome>.bbmodel`, com 64 px por metro, como os personagens: o Assombrado (`assombrado.bbmodel`), a
  Asa sombria (`asa-sombria.bbmodel`) e o Devora almas (`devora-almas.bbmodel`). As pastas de cada um, o desenho e as
  animações estão em `docs/demonios.md`.
- **Não têm o esqueleto do Matheus:** cada um tem as juntas do próprio corpo (o Assombrado: `quadril`, `corpo`, os três
  olhos, os braços com a `garra`, a perna `coxa` › `canela` › `pe`; a Asa sombria: `corpo`, as quatro pétalas da boca,
  o `nucleo`, as asas com a ponta; o Devora almas: `corpo`, a `mandibula`, os três tentáculos das costas e os seis de trás, de três
  pastas). O nome das pastas é o que o código procura.
- **A Asa sombria e o Devora almas:** a origem é o meio do corpo, não o chão (no Blockbench eles ficam metade abaixo da
  grade). As pétalas da Asa giram pela pasta: o ponto de giro de cada uma é a dobra, na ponta de fora do losango da
  boca. A frente do Devora é +z, como a de todos: a cabeça de tubarão para a frente, os tentáculos para trás.
- **O Devora almas cresce no jogo:** no arquivo ele tem 3,3 m; o jogo o deixa 3 vezes maior (`ESCALA` em
  `src/game/enemies/devora-almas/numeros.ts`). Modele no tamanho do arquivo.
- **As rachaduras das fases do Devora:** as pastas `racha_2` e `racha_3` ficam escondidas e aparecem na fase 2 e na 3.
  Rachadura nova para uma fase: um bloco `luz_` fino dentro da pasta dela.
- **O que balança:** toda pasta `mecha_...` (a ponta do capuz, os pingos de matéria, o manto do Devora) balança com mola,
  presa no `corpo`.
- **O que brilha:** blocos `luz_`, cada um na sua pasta (os olhos do Assombrado, o núcleo da Asa): é a pasta que pisca,
  apaga e cresce.
- **A perna do Assombrado é calculada no jogo:** a dobra que aparece no Blockbench vem do giro das pastas da perna, só
  para o desenho; pode mudar o tamanho da coxa e da canela, o jogo mede no arquivo.
- **Muitos ao mesmo tempo:** o jogo monta o modelo uma vez e faz cópias que dividem a geometria, o material e a
  textura. Mantenha uma textura pequena e poucos blocos `luz_`.

## O que vem depois

1. ✅ **Ligar no jogo** (10/nov): o Testar lê `modelos/agente.bbmodel` e as animações do laboratório (andar, correr,
   esquivar) giram as pastas pelo nome (`src/game/player/modelo.ts`).
2. ✅ **O Matheus detalhado** (10/nov): cabeça de um bloco só com o rosto pintado (nariz e orelhas em sprite) e pescoço curto; cabelo em camadas (topo, coroa,
   nuca, lados, topete) e 7 mechas com física (quatro na nuca até a gola e três na franja; as dos lados saíram em
   10/nov, a pedido); rosto com expressões; mãos com palma, polegar e quatro dedos de duas falanges (luva sem dedos);
   botas com cano, biqueira, salto e sola; gola, lapelas, bolsos, alças, cinto com bolsas, coldre e os frascos da mochila.
3. **Os fantasmas no mesmo estilo:** ✅ a Mãe (o modelo, 10/nov; as animações em etapas) e o Glutão (ver
   "A identidade visual" em `docs/jogo.md`).
4. **Os demônios, os Sombrios** (12/nov): em `modelos/demonios/`, com as pastas de cada um em `docs/demonios.md`.
   ✅ O Assombrado (`assombrado.bbmodel`), a Asa sombria (`asa-sombria.bbmodel`) e o Devora almas (`devora-almas.bbmodel`):
   os modelos de partida, para retocar.
5. **Lara e Nicolas**: ✅ os modelos (11/nov, acima); a lanterna da Lara, as rotas, as falas e as cenas quando a demo Intro for trazida.

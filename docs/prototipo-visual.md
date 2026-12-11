# O protótipo visual: o cemitério à noite

**Decidido em 11/dez.** Um experimento no Modo desenvolvedor (Protótipo visual), **fora do jogo** (não lê mapa nem muda
nada dele): a técnica de luz e de chão do **small-magic** (um jogo de magia no navegador, código MIT) trazida para a noite
do CROS, para ver como ficaria e quanto custa. Se der certo, as peças que funcionarem entram no jogo uma por uma, depois.
É o cemitério do capítulo 2 (`docs/cap2-sombra.md`), montado como nas referências (praça redonda, portão ao sul); no meio,
desde 12/dez, a igreja do Mestre com o jardim em volta (a capela em ruína ao norte saiu).

**O protótipo foi aprovado (11/dez):** roda a 60 quadros por segundo no Médio, com a névoa, o céu, a grama, o relevo
e a lamparina; o visual ficou como ele queria. O próximo passo é levar ao jogo, uma peça de cada vez, o que funcionou
aqui (cada uma como etapa própria, testada antes da seguinte).

O código: `src/screens/Prototipo.tsx` (a tela) e `src/dev/prototipo/` (`ar.ts`: a luz pintada e a névoa;
`cemiterio.ts`: o chão e o bloqueio).

## Como é feito

- **A luz é pintada no shader** (`ar.ts`, como o `air.js` do small-magic): o luar frio, a luz azul do céu aberto (o
  que o luar não pega fica azul, nunca cinza), o contorno do lado da lua e o âmbar de até 4 lampiões feitos na conta.
  A sombra da lua também é pintada (13/dez, `sombra.ts`): ver "A sombra da lua pintada".
- **A névoa** empalidece o longe, clareia olhando para a lua e é mais grossa rente ao chão.
- **O chão é uma malha só**, pintada por uma imagem de tipos (a grama, a terra da praça, a pedra do anel e dos caminhos,
  a terra das covas), com as texturas do jogo em pixel (32 por metro) e a borda serrilhada em pixel.
- **Todo o resto é modelo do Blockbench**: uma malha de cópias por modelo (e outra para o que brilha), cerca de 30
  chamadas de desenho para o cemitério inteiro.

## A névoa "volumétrica" (11/dez, no clima do Silent Hill)

Sem marchar raios (o volumétrico de verdade pesaria no celular): quatro camadas baratas, cada uma ligável no painel, e
dois climas para comparar, a **noite clara** e a **densa** (vê-se uns 20 m). Desde 12/dez o protótipo abre na noite clara
e com os objetos do Blender (a cena espera os arquivos deles carregarem); a densa e os blocos ficam no painel.
- **Os bancos que andam** (`ar.ts`): dois ruídos que andam com o vento mudam a densidade no ponto e no meio do caminho.
  A névoa engrossa e abre enquanto passa. Quatro ruídos por pixel.
- **O halo das lâmpadas** (`ar.ts`): a luz que o ar espalha no caminho do olho, numa conta fechada por lâmpada (a
  integral de uma luz pontual numa névoa uniforme, com dois arco-tangentes). Os lampiões, as velas e, no jogo, a lamparina
  acendem o ar em volta, e o halo some atrás das coisas na profundidade certa.
- **Os planos perto da câmera** (`nevoa.ts`): 26 planos virados para a câmera, com ruído rolando, que se repetem numa
  caixa de 36 m em volta dela: andar dentro da névoa. Uma malha de cópias; o custo é a transparência sobreposta.
- **A névoa no chão** (`ar.ts`, 11/dez, a pedido): uma manta densa colada no chão, que some em poucos palmos de altura
  (na densa, cai a 37% a 42 cm). O trecho do caminho do olho que passa por ela é contado exato (a integral da névoa que
  cai com a altura), com fiapos que andam com o vento. **A bolha da lamparina não tira esta**: a luz dos lampiões e da
  lamparina só pinta a manta de âmbar onde chega. Mais um ruído e a conta das lâmpadas por pixel.
- **O ar do céu** (`nevoa.ts`): uma esfera em volta da câmera cobre o céu baixo com a névoa (senão os pinheiros do fundo
  recortam contra o céu) e leva o halo onde atrás da lâmpada só há céu.

Ainda falta: os planos cortam reto onde cruzam uma lápide (a borda suave pediria a profundidade da cena numa textura); e
medir no celular (no computador fica preso nos 60 quadros, com 28 chamadas de desenho).

**A lamparina sem o halo** (11/dez, a pedido: o âmbar forte tingia tudo): ela fica colada na câmera, então todo raio
de visão passa perto dela e o halo dela pintava o céu, a névoa e o chão inteiros de laranja. Agora só os quatro lampiões
têm halo; a lamparina acende as coisas, o chão e a névoa do chão em volta, num branco quente (`AR.lamparina`, menos
saturado que o âmbar dos lampiões), e erguida vai menos longe e menos forte (`LAMPARINA` em `Passeio.tsx`).

**O que brilha dentro da névoa** (11/dez): os blocos "luz_" (as janelas da capela, as velas) usam `brilho()` (`ar.ts`):
continuam sem luz, mas passam pela mesma névoa; antes apareciam acesos através dela, soltos no céu.

**Aprovado (11/dez):** o ambiente e a luz do protótipo (a névoa, o céu, a lua, as nuvens, a lamparina) ficaram como ele
queria; não mexer neles por enquanto.

## Otimizar para 60 fps no Médio (11/dez, a pedido: a névoa no chão derrubava o fps)

**Como medir:** o fps do painel do navegador não vale (sem foco, a página é freada) e cronometrar pela CPU dá ruído. O que
vale é o relógio da placa de vídeo (`EXT_disjoint_timer_query_webgl2`) numa **rajada**: dezenas de quadros seguidos,
alternando as versões quadro a quadro, e a mediana de cada uma (com intervalos entre as medidas a placa baixa a
frequência e os números pulam). Vista do portão, Médio, 754 × 722 px:

| | antes | depois |
| --- | --- | --- |
| o quadro inteiro | 3,24 ms | 2,5 ms |
| o chão | 1,3 ms | 0,58 ms |
| a névoa no chão (a manta) | ~0,9 ms (medida com ruído) | 0,1 ms |
| os planos de névoa | 1,15–1,4 ms (com ruído) | 0,15–0,3 ms |

O que mudou (o visual é o mesmo):
- **O ruído por textura:** cada `ruido()` lê uma textura de 256 × 256 com os valores da grade, no ponto suavizado (a placa
  mistura os quatro cantos igual à conta à mão), no lugar de quatro senos.
- **As lâmpadas contadas uma vez por pixel:** a manta do chão recalculava as cinco lâmpadas em cada pixel; agora usa a
  luz que a própria coisa já contou (`pintar` passa para `arAfimL`), e os bancos de névoa do ponto também.
- **Os planos de névoa:** a cor, a luz, o ar e os bancos nos vértices (o plano em 8 × 3 pedaços); o pixel só faz a forma e
  o ruído fino, e o quase transparente sai logo.
- **O chão:** a névoa, o halo e a manta nos vértices (`arNoVertice` em `pintado`: a malha tem um vértice por metro e a
  névoa é macia); o pixel fica com a textura e as lâmpadas. E lê só a textura do tipo do ponto (antes, as quatro).

## Medir e otimizar com a igreja e o jardim (12/dez)

Medido na placa daqui (Intel UHD integrada, a janela do app em 756 × 902 px), com a igreja, o interior e o jardim.
**Andando, os três níveis ficam em 60 quadros** nos quatro lugares (o portão, o jardim, dentro da igreja, o meio das covas),
com 1,5 a 1,9 ms de CPU por quadro. Para ver abaixo do teto de 60, a medida que valeu foi **desenhar a cena 15 vezes
seguidas e esperar a placa terminar** (`readPixels` de um pixel), a mediana de 7 a 9 rodadas, com a câmera solta
parada no portão. O relógio da placa (`EXT_disjoint_timer_query_webgl2`) instalado em cada desenho atrasou a própria
medida (deu 15 a 19 ms para a mesma cena de 6 ms): ele serve na rajada de 11/dez, não junto com esta.

| a vista do portão | antes | depois |
| --- | --- | --- |
| o quadro (resolução da janela) | 6,7 ms | 5,9 ms |
| com metade dos pixels | 4,5 ms | 4,6 ms |
| com 1,5 vezes os pixels | 9,8 ms | 8,0 ms |
| chamadas de desenho | 59 | 41 |
| texturas na placa | 83 | 36 |

O custo cresce com os pixels: numa tela de 1080p (três vezes esta janela), a conta dá uns 12 ms antes e 9 ms depois nesta
placa. Por partes (escondendo cada uma): os modelos 3,2 ms, o chão 0,75, o céu 0,5, os raminhos 0,35, a névoa 0,3, a grama
nada.

O que mudou (o visual é o mesmo):
- **O ar dos modelos nos vértices,** como no chão: a névoa, a manta e o halo eram a conta mais cara de cada pixel dos
  modelos; as faces do Blender são cortadas em até 1 m, e o halo das velas do altar continua macio. As lâmpadas seguem no
  pixel. É o que tirou o custo dos pixels (de 2,6 para 1,7 ms a cada tela inteira a mais).
- **Um atlas e um material para todos os objetos do Blender:** cada arquivo trazia a sua cópia da mesma imagem (57) e
  cada modelo o seu material.
- **As peças paradas numa malha por bloco de 16 m** (39 blocos): ficam em cópias a cerca, os pilares e os pinheiros (muito
  repetidos), a tampa, o crucifixo e os vitrais (a cena dos corvos move) e os de shader próprio (a água, as flores). Aqui
  não mudou o tempo da placa (a mesma medida, com e sem: 6,2 e 6,3 ms), mas são 18 chamadas a menos, o que conta na CPU
  fraca do celular.
- **A cerca mais leve** (13/dez, a pedido): era a peça com mais triângulos (190 cópias de 450 = 86 mil). Ficou com 220
  (42 mil), com o mesmo desenho: sem o corte da grade do mundo (`cortar` em `estilo.py`: a face de 1 m pega a célula
  inteira) e sem as faces que ninguém vê (`tirar`: as pontas dentro dos pilares, o pé no chão, as juntas da lança).

## O relevo e a grama (11/dez)

**O relevo em pinceladas** (`PINCELADAS` em `cemiterio.ts`): cada uma é um círculo (o centro, o raio) que sobe ou desce
com a borda suave, somadas. É o formato que o **pincel de relevo** do criador de mapas gravaria (a ideia para depois:
escolher um círculo e, segurando o botão, o chão vai subindo). Dentro da cerca, morros baixos entre as covas (o mais alto,
1,3 m, a oeste) e uma depressão a leste; fora, o barranco ao norte. Os modelos assentam no relevo, e **o Matheus
pisa nele**: `mundo.terreno` (`world/colisao.ts`, uma linha a mais: o térreo segue a altura do terreno, não o 0). O
atalho `provas.ir` procura o chão perto do 0: num morro, o agente nasce dentro dele (andando, sobe normal).

**A grama** (`grama.ts`): tufos em pixel (dois planos cruzados, 32 px por metro, folhas verdes e algumas secas) em
volta da câmera, uma malha de cópias (uma chamada de desenho). Numa grade fixa no mundo, refeita quando a câmera anda 2 m;
a lista é refeita quando a câmera anda 2 m, mas **o que aparece e some é contado no shader a cada quadro**, pela
distância (11/dez, a pedido: a primeira versão rareava a partir de 6 m e de 2 em 2 m, e os tufos saltavam). Cheia até
`perto`; daí até a borda cada tufo encolhe aos poucos até sumir (uns antes, outros depois, pelo sorteio dele; 35% ainda de
pé na borda), e nos últimos 3 m todos somem. O balanço também apaga devagar com a distância: longe, a grama fica
parada. Por nível, até onde vai, até onde é cheia e a distância entre os tufos: Baixo 14 m, 8 m e 0,8 m; Médio 22, 14 e
0,55; Alto 26, 17 e 0,48; Ultra 30, 20 e 0,42. Só nasce onde o chão é grama e assenta no relevo. Balança com o vento da névoa e abre
onde o Matheus pisa, tudo no shader. No painel, **a grama** liga e desliga; o Medir tem a linha "sem grama".
Desde 12/dez, 4 tufos diferentes (o verde cheio, o misturado com seco, o alto com sementes, o baixo e escuro), pintados
na fórmula das texturas dos objetos: cada folha com largura (2 px na base, 1 na ponta), o lado claro e o escuro, as de
trás mais escuras, a base na sombra. O sorteio de cada tufo escolhe qual.

**Medido (11/dez, o relógio da placa de vídeo, `EXT_disjoint_timer_query_webgl2`, vista do portão, 754 × 722 px):** a
primeira grama (a luz pintada em cada pixel das folhas) custava 0,85 ms de 5,4 (16% do quadro, tanto quanto o céu
novo); ele viu o Médio cair de 60 para 40 fps. Agora a luz e a névoa da grama são contadas nos vértices (a cor pintada é
afim na cor-base: o vértice dá base · A + B e o pixel só lê a textura) e o vazio entre as folhas sai logo no começo:
**0,03 ms**. Com a grama até longe (o dobro de tufos), a névoa e a luz passaram a ser contadas uma vez por vértice
(`arAfim` e `luzPintada` em `ar.ts`: o mesmo resultado, a metade da conta): uns 0,6 ms com a colina cheia de grama
na tela. As outras peças na mesma vista: o céu 0,44–0,84 ms, os planos de névoa 1,5 ms, o chão 1,6 ms.

**Para o jogo (depois do lançamento):** o pincel no editor pede uma altura por bloco de 16 × 16 m no mapa (subir o
`FORMATO` e a conversão); serve para o lado de fora (o cemitério do capítulo 2), não para a mansão; a grade de passos da
Mãe é plana (morros suaves passam, barrancos pedem ajuste).

## A sombra da lua pintada (13/dez)

As sombras tinham sumido: a luz do three.js que dava a sombra não projetava nada. Agora a sombra é como a luz pintada do
small-magic: a lua e o cemitério não se mexem, então ela é tirada **uma vez, ao abrir** (`sombra.ts`), vista da lua, e
guardada numa textura de profundidade de 2048 × 2048 (1024 no Baixo; 2 bytes por pixel: 8 MB e 2 MB), que cobre 58 m em
volta do meio. Cada material só lê um pixel dela (`sombraLua` em `ar.ts`): nenhuma sombra refeita por quadro.
- **Em pixel:** o ponto lido fica preso na grade de 32 por metro das texturas, e a leitura não suaviza: a borda da sombra
  anda em degraus, como os pixels pintados.
- **A grama** lê uma vez por tufo (no vértice), e os raminhos dos pinheiros um pouco para fora da copa.
- **O que anda não entra** (o Matheus, os corvos): eles recebem a sombra, mas não fazem.
- **O custo:** 82 ms uma vez, ao abrir; por quadro, uma leitura de textura por pixel, em todos os níveis.
- **Ver de dia** (o botão no painel, a pedido): o sol no lugar da lua, no mesmo ponto do céu, o céu azul sem estrelas
  nem o disco da lua, e o ar limpo (sem a névoa do chão, os planos e o halo), para ver as sombras. Só troca uniforms (`DIA`
  em `ar.ts`).
- **Os quadros:** ele notou uma leve queda logo de início; testando mais, ficou estável (13/dez). Nada a otimizar por ora.

## O céu e a lua (11/dez)

Em 12/dez, a pedido, a lua do protótipo desceu de 38° para 28° acima do horizonte, no mesmo rumo (`DIR_LUA` em `ar.ts`).
A do jogo (`LUA`, `maps/ambientes.ts`) não mudou. O luar vem de lá também, então ficou um pouco mais deitado.

O protótipo tem o céu dele (`ceu.ts`), feito do mesmo jeito que o do jogo (`game/luz/ceu.ts`: uma cúpula, um material,
só nos pixels livres do céu), mais caprichado, para ver se vale levar para o jogo:
- **A lua em pixel com volume** (22 pixels de lado a lado): o lado da sombra, os mares escuros, seis crateras com a borda
  clara, a borda mais escura; em seis tons, como pintada. O disco não passa do branco (senão os tons estouram); a força
  da lua vai para o halo.
- **O halo em camadas:** o brilho colado e o clarão largo (o anel de 22° saiu: não ficou bonito).
- **As nuvens:** um céu nublado e macio, como uma nebulosa (11/dez, a pedido: os fiapos em degraus de pixel ficavam
  soltos demais): os mantos largos e os fiapos por cima, andando com o vento (o mesmo da névoa); azuis, acesas pela lua
  (claras perto dela, no escuro longe dela); a lua e as estrelas aparecem através do véu. O painel tem **as nuvens**
  (quanto do céu cobrem).
- **As nuvens na frente da lua** (11/dez, a pedido: a lua parecia recortada, na frente das nuvens): o lado escuro dela
  mostra o céu de trás (com o halo), a nuvem a apaga pelo miolo e acende por trás, onde a luz atravessa o véu.
- **As estrelas:** duas camadas, pequenas, de tamanhos e cores diferentes (só as raras mais fortes em cruz), cintilando; somem perto da lua, no
  horizonte e atrás das nuvens; e a Via Láctea, uma faixa fraca com mais estrelas.
- O pontilhado no degradê saiu: o ruído dele formava linhas diagonais no céu.

O custo é só nos pixels do céu; as nuvens são o mais caro (oito camadas de ruído por pixel). **Otimizado (11/dez, sem
mudar o visual):** as nuvens só acima do horizonte, as estrelas só onde aparecem (acima do horizonte, longe da lua, fora
do miolo das nuvens), a Via Láctea só na faixa dela. Medido com o céu na tela inteira (754 × 722 px): olhando o
horizonte, de 1,26 para 0,72 ms; olhando para cima, quase igual (1,2 ms: lá as nuvens aparecem de verdade). Testado e
descartado: o sorteio sem seno (o hash do Dave Hoskins) ficou mais lento nesta placa (1,55 ms), o seno é barato nela.

## Os corvos do cenário (12/dez)

Corvos de verdade, não as Gralhas: só compõem o cemitério (`corvos.ts`). O modelo é do Blender (`corvo()` em
`tools/blender/cemiterio.py`, `modelos/lowpoly/corvo.glb`, 938 triângulos), com o bico normal, as penas pretas
assentadas (a textura nova `penas`, a última célula do atlas) e os olhos amarelos acesos. Ele é feito em 11 partes, com
os nomes das pastas da Gralha e a origem onde cada uma gira. O protótipo junta as partes numa malha só com ossos (uma
chamada de desenho por corvo; todos dividem a geometria e o material) e anima com as contas da Gralha: o bater de asas,
planar, pousar e a cabeça aos trancos.
- **Pousados** (16): nas lápides, nas cruzes, nos pilares da cerca, no telhado da igreja, num anjo e no mausoléu (o alto
  de cada um, achado por um raio na geometria). O Matheus a menos de 4,5 m, um tiro a menos de 14 m ou uma bala passando
  a menos de 3 m: ele grasna e voa para longe e para cima, e os vizinhos vão junto. Dá voltas lá e, 20 s depois, volta e
  pousa no mesmo ponto. Se o Matheus ainda estiver perto do poleiro, ele espera mais 5 s no ar.
- **No céu** (5): voltas grandes, entre 20 e 32 m de altura.
- **O tiro:** a bala passa por eles (não para nem solta orbe, porque não são inimigos). Ela mata se vier na linha do corpo,
  contada pela linha e não por uma caixa: o corvo colado no alto de uma estátua ficava dentro da caixa de colisão dela, e
  a bala de baixo batia na estátua antes. O corvo some numa nuvem de penas (os efeitos da Gralha), e o morto não volta.

Medido do portão: 6,4 mil triângulos e uma chamada de desenho por corvo à vista. As penas só são desenhadas enquanto
caem. Os números ficam em `CORVOS`, no começo de `corvos.ts` (pontos de partida).

## O Matheus no cemitério (11/dez)

O protótipo abre com o Matheus do **Testar do criador de mapas**, com tudo: as armas, a lamparina, a Proteluz, a vida,
os kits, a câmera, a primeira pessoa, o HUD e as teclas de teste (`Passeio.tsx`; **Ver de longe**, ou o Esc, volta para a
câmera solta). O Testar roda num mapa vazio e sem a luz do jogo (`semLuz`). O protótipo só soma três coisas:
- **a colisão:** as caixas do cemitério, uma por cópia de modelo (nas árvores, só o tronco), entram no mundo do Testar;
- **a luz:** o que o Testar põe na cena com material do three (o corpo, as armas, a Lara do L) troca pelo material
  pintado, com o mesmo luar, contorno, lampiões e névoa do resto. Por isso o brilho vermelho do golpe e o contorno do
  jogo não aparecem aqui;
- **a lamparina** é a quinta lâmpada do ar: acende o chão e a névoa em volta, mais forte e mais longe erguida (o halo
  dela é mais fraco, porque fica colado na câmera).
- **a lamparina afasta a névoa** (11/dez, a pedido): em volta dela há uma bolha de ar limpo. Na conta da névoa, o trecho
  do caminho do olho que passa dentro da bolha quase não conta, e os planos de névoa somem lá dentro. Na cintura, a bolha
  é pequena (2,5 m, limpa 35%); erguida, cresce (8 m, limpa 90%) junto com a luz. É uma conta por pixel (o cruzamento
  do raio com uma esfera), sem custo que se note.

A conta do chão do Testar é plana: dentro da cerca o chão ondula uns 12 cm, e o pé pode afundar ou flutuar isso.

A música é a `ambiente-mestre` (`public/musica/ambiente-mestre.mp3`, o ambiente do cemitério do Mestre), que toca na
tela do protótipo.

## As etapas

1. ✅ (11/dez) A tela, a luz pintada, a névoa, o céu, o chão por tipos e o bloqueio em cinza; e os primeiros modelos
   (as lápides, as cruzes, a cerca e o portão), cada um uma malha de cópias com a mesma luz pintada; no segundo lote,
   todo o resto (a capela, os mausoléus, os anjos, as árvores, os pinheiros, a cova aberta): o cinza saiu.
2. ✅ (13/dez) As sombras da lua: pintadas, tiradas uma vez ao abrir ("A sombra da lua pintada"), em todos os níveis.
3. A grama em volta da câmera (o ladrilho de folhas que se repete; o vento; rareia ao longe; só no Médio e no Alto).
4. Um modelo de perto (o Mestre, com as Gralhas pousadas nos pilares, os olhos acesos).

## Os modelos (Blockbench, objetos com 32 px por metro)

Ficam em `modelos/cemiterio/` (fora do catálogo de objetos do editor por enquanto: entram quando o mapa do cemitério
existir). Nasceram de um gerador do Claude (blocos com UV por face; a pedra pintada com musgo, líquen e rachaduras; o
ferro com ferrugem), como os objetos de 10/nov: **o ponto de partida para repintar e detalhar à mão**.

**Feitos (11/dez), 27 modelos:**
- As lápides e as cruzes: `lapide-arredondada`, `lapide-reta`, `lapide-quebrada`, `lapide-bruta`, `lapide-corvo`,
  `lapide-cordeiro`, `cruz`, `cruz-celtica`, `cruz-caida`, `cruz-madeira`.
- A cerca: `pilar`, `pilar-lampiao` (o vidro aceso é `luz_`), `grade` (um metro, repetido) e `portao`.
- `capela` (9 × 13 m: a alvenaria, os vitrais e a rosácea acesos, o telhado que caiu atrás e deixa as vigas, a torre do
  sino, as velas; a única com 16 px por metro, por ser grande e vista de longe), `mausoleu` (com as velas acesas),
  `mausoleu-pequeno` e `anjo` (o que chora, com as asas fechadas).
- `arvore-grande` (com o buraco no tronco), `arvore-seca`, `toco` e `pinheiro`.
- `cova-aberta`, `monte-terra`, `caixao`, `pa` e `picareta`.

**O que ficou mais simples que a referência** e pede a mão dele no Blockbench: o anjo (a figura em blocos, sem o rosto
nas mãos), as árvores (galhos retos em gomos, sem curva), o corvo e o cordeiro das lápides (poucos blocos) e a capela
(as janelas góticas são retângulos acesos, sem a ponta do arco).

## Os objetos low poly (Blender, 11/dez)

**Decidido (11/dez):** os objetos seguem para o **low poly**, feitos no Blender por script, **com a textura em pixel
como o cenário** (32 px por metro). No painel do protótipo, "Os objetos" troca os do Blockbench pelos do Blender
(`src/dev/prototipo/lowpoly.ts`, que lê `modelos/lowpoly/<nome>.glb`).

A receita (`tools/blender/estilo.py`), a mesma para todo objeto, é o que mantém o estilo igual:
- **A forma:** peças simples (caixas, tubos, perfis) com as faces chapadas, divididas em facetas e um pouco tortas; as
  quinas lascadas. A árvore é um tubo contínuo que entorta e afina, sem emendas.
- **A textura:** cada família (pedra, pedra com musgo, blocos de pedra, telhas de ardósia, cera, casca, musgo, ferro,
  mármore, terra, madeira, pinho; e a "luz", o que acende) é uma textura de 32 × 32 = 1 m, pintada por código em
  `tools/blender/texturas.py` e gravada em `modelos/lowpoly/texturas/`. **A fórmula é a dos blocos das construções**
  (12/dez, a pedido: nem realista nem pixelizada demais): formas com o tom delas (placas, torrões, tábuas, tufos), o
  relevo pela luz de cima (a borda de cima clara, a de baixo escura), as frestas escuras e as imperfeições planejadas
  (lascas, escorridos da chuva e da ferrugem, musgo nas frestas, nós, pregos); 5 ou 6 tons por material. Todas moram num atlas só (`modelos/lowpoly/atlas.png`): **um material
  para todos os objetos**. Cada face recebe a textura projetada no plano dela, sem esticar (o "para cima" é o do mundo; nos
  galhos, o comprimento). A face maior que 1 m (as paredes) é cortada nos metros inteiros do mundo e cada pedaço usa a
  sua célula: os blocos seguem contínuos de um pedaço para o outro, como no cenário. Nos blocos de pedra, até as
  facetas pequenas são cortadas (uma faceta que atravessa a linha do metro ganhava um pedaço sorteado e fazia uma
  emenda no pilar), e a face quase reta, entortada pelo "torto", é projetada pelo eixo do mundo, para não deslizar da
  vizinha. As pequenas das outras famílias ficam inteiras.
- **1 unidade = 1 metro**, o pé no chão, os mesmos nomes e tamanhos dos do Blockbench.

**Feitos (27 de 27: o cemitério inteiro):**
- o primeiro lote: `lapide-reta` (264 triângulos, 29 KB), `cruz` (288, 31 KB) e `arvore-seca` (1.230, 94 KB);
- o segundo lote, as lápides e as cruzes: `lapide-arredondada` (o topo redondo e a moldura em relevo),
  `lapide-quebrada` (os dentes e os cacos no chão), `lapide-bruta` (a pedra torta, com musgo), `lapide-corvo` (o corvo de
  ferro), `lapide-cordeiro` (o cordeiro de mármore deitado), `cruz-celtica` (o anel), `cruz-caida` (tombada para a
  frente, o toco de pé) e `cruz-madeira` (a tábua e o prego). De 156 a 336 triângulos, de 22 a 34 KB cada (o atlas
  vai dentro de cada um, uns 8 KB).
- o terceiro lote, a cerca, seguindo as referências (pilares de blocos de pedra com a moldura gótica e o topo em
  pirâmide; grade de lanças com ferrugem sobre a mureta; o portão de duas folhas): `pilar` (364 triângulos), `pilar-lampiao`
  (484; o vidro aceso usa o material "luz", que o jogo faz brilhar como o `luz_` do Blockbench), `grade` (354: é a
  mais repetida, 180 cópias, uns 64 mil triângulos no total) e `portao` (1.048: o arco que sobe para o meio, as espirais
  embaixo, as argolas e a cruz celta). A pedra puxou para o cinza arroxeado das referências, e entrou a textura
  `blocos-pedra` (os blocos desencontrados, a quina clara, o musgo no rejunte).
- o quarto lote, os prédios: `mausoleu` (4.390 triângulos: os pilares de canto com pináculos, a porta ogival de ferro
  com as argolas, o frontão, o telhado de ardósia, as janelas góticas dos lados, os degraus e as velas acesas),
  `mausoleu-pequeno` (1.260: a porta de grade, a cruz no frontão), `anjo` (592: o anjo que chora, as mãos no rosto,
  as asas de penas em dente) e `capela` (9.650, uma só no cemitério: a fachada com a porta ogival e a rosácea acesa,
  as torres com as agulhas, os vitrais acesos dos lados, metade de um lado do telhado caída com as vigas à mostra, o
  entulho e as velas). Entraram as texturas `telhas` (a ardósia) e `cera` (as velas escorridas).
- o último lote: `arvore-grande` (1.484: o tronco grosso inclinado, a copa de galhos secos, o galho baixo, o oco e as
  raízes; o galho é o mesmo da seca), `toco` (172: as farpas em cima), `pinheiro` (464: cinco andares de copa em cone com
  a textura nova `pinho`; são 150 em volta, uns 70 mil triângulos: o primeiro a simplificar se o celular pedir),
  `cova-aberta`, `monte-terra`, `caixao` (os seis lados, a tampa, a cruz e as argolas), `pa` e `picareta`.

No Médio, 60 quadros por segundo com eles (uns 315 mil triângulos na vista de longe com os 27, 29 chamadas de desenho), igual aos
do Blockbench (uma chamada de desenho por tipo). O corvo e o cordeiro
são os mais simples (caixas facetadas), como eram no Blockbench.

Gerar de novo (o Blender 5.3 instalado; grava os `.glb`, o atlas e as texturas; com a pasta, as fotos de conferência):

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/cemiterio.py -- <pasta das fotos>
```

- **Os raminhos dos pinheiros** (12/dez, a pedido: folhas que se movem como a grama; `src/dev/prototipo/galhos.ts`): em
  volta da borda de cada andar da copa, raminhos de agulhas (dois planos cruzados, a textura em pixel) que caem para fora
  e balançam com o vento, cada um no seu tempo, no shader. Uns 5 mil raminhos nos 150 pinheiros, numa malha de cópias só
  (uma chamada de desenho, uns 20 mil triângulos); 60 quadros no Médio. Só nos pinheiros do Blender (os andares são os
  dele).
- **A igreja do meio** (12/dez, as referências da igreja: `docs/cap2-sombra.md`, "A igreja no meio"). Em lotes:
  1. **a igreja** (feito): `igreja` (29.500 triângulos, uma só): a nave oca de 9 x 18,8 m com as 4 janelas de cada lado e
     as 3 do fundo, os contrafortes com os pináculos, a fachada com o portal em arcos (as colunetas, o tímpano com o
     quadrifólio, as folhas de madeira abertas para dentro) e a rosácea acesa, as torres das quinas com as agulhas e as
     gárgulas, a torre do sino (o campanário aberto, o sino de bronze, o telhado em pirâmide, a cruz), o telhado de
     ardósia com a crista de ferro; dentro, as colunas e as arcadas, o forro e as vigas, o altar em dois degraus. Os arcos
     são góticos de verdade (`_lanceta`: dois arcos de círculo que se encontram em ponta). Os vitrais são modelos à parte
     (`vitral` e `vitral-quebrado`, que o jogo troca na cena dos corvos), em 10 cópias. Texturas novas: `vitral` (os vidros
     em losango e os chumbos, aceso) e `bronze` (o sino, com a pátina). Dá para entrar: o piso, os degraus e o altar
     (`PISOS` em `cemiterio.ts`) e a colisão nas paredes, colunas e contrafortes (`OCO`). A lâmpada das velas da capela
     foi para as velas da escada da igreja.
  2. **o interior** (feito): peças à parte, cada uma com as suas cópias (a tampa corre e o crucifixo sai na mão):
     `banco-igreja` (666 triângulos, 21 cópias: uns faltando, uns tortos, um caído no corredor do lado; as cabeceiras
     góticas com o trevo e o arquinho), `tumulo` (1.600: oco, com o forro de pano, as pilastras com os pináculos, os três
     arcos com os dois corvos e o quadrifólio, as velas nas quinas), `tumulo-tampa` (a laje com a figura de capuz
     deitada, as mãos cruzadas), `crucifixo` (as pontas em flor e o medalhão com a pedra acesa; deitado no pano dentro do
     túmulo), `estandarte` (o pano rasgado com a flor-de-lis, nas 6 colunas), `arandela` (6, entre as janelas),
     `tapete` (o corredor, com dois buracos), `velas-chao` (10) e `entulho-pedra` (3). Texturas novas: `ouro` (o
     arabesco gravado) e `tecido` (o pano vermelho com as dobras). A lâmpada das velas da escada foi para o altar.
     Dentro da igreja: 53 chamadas de desenho e 406 mil triângulos, 60 quadros no Médio (cada peça é uma ou duas chamadas;
     se pesar no celular, as peças que não se mexem podem entrar na malha da igreja).
  3. **o jardim** (feito): 18 peças, de 48 a 1.200 triângulos: `arbusto`, `arbusto-pequeno` e `arbusto-flores`
     (bolas facetadas de folhas; o de flores, com as flores brancas), `roseira` (os galhos secos e espinhosos e as rosas),
     `canteiro` (a borda de blocos, a terra e os lírios), a cerca viva em peças de 2 m que se encaixam (`cerca-viva`,
     `-arco` com a passagem, `-canto`, `-quebrada` e `-pilar`, na base de pedra), `chafariz` (a bacia de 8 lados,
     a taça e os quatro fios d'água; o anjo pequeno em cima é uma cópia do anjo, a 0,3), `estatua-encapuzada` (sentada,
     chorando), `estatua-santa` (as mãos postas, a auréola), `banco-jardim` (o ferro e as ripas), `bebedouro`,
     `arco-rosas` (a treliça de ferro, a hera e as rosas), `poste-jardim` (a lanterna acesa, sem lâmpada: as 4 vagas
     de luz já estão ocupadas) e `meio-fio` (1 m). Texturas novas: `folhas` e `agua`. Nos dois arcos só os lados
     seguram, o vão passa.
  4. **a montagem** (feita): a capela saiu e a cerca fechou ao norte (o vão dela virou covas, de um sorteio à parte: as
     outras ficaram onde estavam). A praça de terra virou o jardim, em gramado: a calçada de pedra em volta da igreja
     (15 × 25 m); na frente, a pracinha redonda com o chafariz e o anjo pequeno (quem entra pelo portão vê o chafariz e a
     igreja atrás) e os dois postes na entrada; dos lados, o caminho que cruza a sebe (a 15 m do meio) por baixo do arco,
     com os postes e o meio-fio; atrás, o caminho até o anel por baixo do arco de rosas, entre os dois cantos de sebe.
     Cada gramado do lado tem os canteiros junto à parede, a estátua, o banco virado para o caminho, os arbustos e as
     roseiras; os lados se espelham com uma diferença em cada (a santa a leste e a encapuzada a oeste, o bebedouro e a
     roseira, o banco de um lado e do outro do caminho, a sebe falhada a oeste). A terra (`cascalho`) ficou só no pé
     das sebes. Com tudo: até 71 chamadas e 456 mil triângulos (do portão). Os quadros oscilaram de 28 a 52 na mesma
     vista enquanto o computador estava ocupado (sem a grama chegou a dar menos que com ela): a medida de verdade fica
     para um /desempenho com a máquina livre. Os modelos da capela (`capela` no Blender e o do Blockbench) ficaram
     sem uso no protótipo.
     **Os ajustes** (12/dez, a pedido): as pontas da sebe seguem em arco pela borda do gramado, para a frente e para trás
     (4 peças e um pilar em cada ponta), e fecham os cantos sem fechar a passagem do meio; o arco de rosas ganhou um
     capitel de pedra no alto de cada coluna, de onde o arco sai; **a água corre** (no chafariz e no bebedouro: a célula
     da água desliza dentro dela no shader, a parada devagar em duas camadas, os fios descendo depressa); **as flores
     balançam** (as do arbusto, a roseira, os lírios do canteiro, as rosas e a hera do arco: os vértices, pela célula do
     atlas, no shader do modelo; `BALANCA` em `cemiterio.ts`); e **as sebes ganharam os raminhos de folhas** como os
     pinheiros: sorteados na superfície de folhas de cada sebe, na mesma malha dos raminhos (a textura tem as agulhas em
     cima e as folhas embaixo). Nada disso soma chamada de desenho nem conta na CPU por quadro: 71 chamadas e 467 mil
     triângulos (11 mil a mais, dos raminhos), 60 quadros no Médio do portão e do jardim.
- **O mausoléu grande: dá para entrar** (12/dez): refeito pelas referências (6.700 triângulos): oco,
  com o piso de pedra e o forro; a porta de ferro em duas folhas abertas para dentro (as barras, os arabescos, a argola),
  o arco duplo com as pilastras, o tímpano de grade; os pilares de canto com o escudo e o pináculo; o corvo de asas
  abertas no frontão; as janelas góticas dos lados; os degraus entre os blocos das velas; dentro, o sarcófago com a cruz
  e uma vela, e o banco do fundo com mais velas. Esteve no meio da praça e voltou para o lugar de antes (a oeste, de frente
  para a praça: `MAUSOLEU` em `cemiterio.ts`), porque o meio fica para a igreja; o chão embaixo dele é pedra (a grama
  não atravessa o piso, e na frente dos degraus fica o calçamento). A lâmpada das velas da escada alcança o interior (a
  quinta lâmpada é a lamparina). A colisão de um modelo oco (`OCO` em `cemiterio.ts`) são caixas
  nas paredes, nos pilares, nas folhas e nos móveis, no lugar da caixa inteira, e o vão da porta fica livre; o Matheus
  pisa no piso e nos degraus (`piso()`: o chão com o piso do mausoléu).
- **A cerca se liga sozinha** (12/dez, como as grades do Minecraft): entre dois pontos de ligação seguidos (os pilares,
  ou a quina de uma parede), uma reta cheia de grades iguais, esticadas para fechar o vão de face a face
  (`ligarCerca` em `src/dev/prototipo/cemiterio.ts`; cada grade fica entre 0,67 e 1,5 m). É a regra para o criador de
  mapas, quando a cerca chegar nele.

**Falta:** decidir se o low poly substitui os do Blockbench de vez (hoje é a escolha no painel). A hera das referências
ainda não tem vez (folhas soltas pedem transparência), e as fotos de conferência enquadram mal as peças baixas (a cova).
As referências de 11/dez (a cerca, os mausoléus, a capela em ruína, os anjos, as velas e os objetos soltos, as
texturas) guiaram o desenho.

## Medir no celular (11/dez)

O botão **Medir (30 s)** do painel passa sozinho por duas vistas fixas (o portão olhando a igreja; o meio das covas
olhando a praça) e por seis combinações da névoa (tudo, sem os planos, sem o halo, sem os bancos, sem o chão, nenhuma). Mede 3 s de
cada, depois de um aquecimento, e dá a tabela: a média de quadros por segundo e o pior (o 1% mais lento), com o nível, o
tamanho da tela, as chamadas de desenho e os triângulos (`Medicao.tsx`). Assim a medida não depende de toque nem de
teclado, e dá para comparar um aparelho com outro.

No celular, a tela começa com a câmera solta (o toque gira e aproxima; o Matheus pede teclado) e, em pé, o painel fica
embaixo da vista.

**Atenção:** o navegador freia a página sem foco ou com o painel escondido; a medida só vale com a página na frente e a
tela ligada.

## Medir

Com o painel do navegador escondido a página não desenha direito: os quadros por segundo só valem com ele à mostra (F3 dá o
detalhe). O que importa comparar: o Baixo e o Ultra, as chamadas de desenho e os triângulos, a cada etapa.

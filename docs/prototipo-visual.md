# O protótipo visual: o cemitério à noite

**Decidido em 11/dez.** Um experimento no Modo desenvolvedor (Protótipo visual), **fora do jogo** (não lê mapa nem muda
nada dele): a técnica de luz e de chão do **small-magic** (um jogo de magia no navegador, código MIT) trazida para a noite
do CROS, para ver como ficaria e quanto custa. Se der certo, as peças que funcionarem entram no jogo uma por uma, depois.
É o cemitério do capítulo 2 (`docs/cap2-sombra.md`), montado como nas referências (praça redonda, portão ao sul, capela
em ruína ao norte).

**O protótipo foi aprovado (11/dez):** roda a 60 quadros por segundo no Médio, com a névoa, o céu, a grama, o relevo
e a lamparina; o visual ficou como ele queria. O próximo passo é levar ao jogo, uma peça de cada vez, o que funcionou
aqui (cada uma como etapa própria, testada antes da seguinte).

O código: `src/screens/Prototipo.tsx` (a tela) e `src/dev/prototipo/` (`ar.ts`: a luz pintada e a névoa;
`cemiterio.ts`: o chão e o bloqueio).

## Como é feito

- **A luz é pintada no shader** (`ar.ts`, como o `air.js` do small-magic): o luar frio, a luz azul do céu aberto (o
  que o luar não pega fica azul, nunca cinza), o contorno do lado da lua e o âmbar de até 4 lampiões feitos na conta.
  O three.js só dá a sombra: um Lambert com uma luz só (a lua, branca, força π) e a normal trocada pela direção dela.
- **A névoa** empalidece o longe, clareia olhando para a lua e é mais grossa rente ao chão.
- **O chão é uma malha só**, pintada por uma imagem de tipos (a grama, a terra da praça, a pedra do anel e dos caminhos,
  a terra das covas), com as texturas do jogo em pixel (32 por metro) e a borda serrilhada em pixel.
- **Todo o resto é modelo do Blockbench**: uma malha de cópias por modelo (e outra para o que brilha), cerca de 30
  chamadas de desenho para o cemitério inteiro.

## A névoa "volumétrica" (11/dez, no clima do Silent Hill)

Sem marchar raios (o volumétrico de verdade pesaria no celular): quatro camadas baratas, cada uma ligável no painel, e
dois climas para comparar, a **noite clara** e a **densa** (vê-se uns 20 m).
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

## O relevo e a grama (11/dez)

**O relevo em pinceladas** (`PINCELADAS` em `cemiterio.ts`): cada uma é um círculo (o centro, o raio) que sobe ou desce
com a borda suave, somadas. É o formato que o **pincel de relevo** do criador de mapas gravaria (a ideia para depois:
escolher um círculo e, segurando o botão, o chão vai subindo). Dentro da cerca, morros baixos entre as covas (o mais alto,
1,3 m, a oeste) e uma depressão a leste; fora, o barranco atrás da capela. Os modelos assentam no relevo, e **o Matheus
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

## O céu e a lua (11/dez)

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
2. As sombras da lua (o mapa de sombra refeito a cada 1, 2 ou 3 quadros conforme o nível) e os níveis de qualidade.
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

## Medir no celular (11/dez)

O botão **Medir (30 s)** do painel passa sozinho por duas vistas fixas (o portão olhando a capela; o meio das covas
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

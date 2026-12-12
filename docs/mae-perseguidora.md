# A Mãe perseguidora (design, 10/dez)

A etapa 5 do lançamento (`docs/lancamento.md`), repensada em 10/dez junto com o tom da Mãe. Este documento cobre **a
primeira parte: a inteligência** (andar pela casa e caçar pelo som). O modelo e os sons novos são as partes 2 e 3 e
ganham o design delas quando chegar a vez.

**Andamento** (o plano: `docs/planos/mae-perseguidora.md`): **feito em 10/dez: andar pela casa** (a grade de passos, as
portas que ela abre devagar, a escada; `provas.grade()` e `provas.levarMae()`). **Próximo:** os barulhos e o cérebro
(a patrulha, a escuta, a caça pelo som).
**Depois do primeiro teste (10/dez):** o andar estava travado, o ataque demorava e a carga errava fácil. Ficou: o andar
sem trancos (acelera, freia e vira andando; para e gira no lugar só com o alvo quase atrás); a passada alonga na caça (ela
curva para a frente em vez de deslizar com passinhos); vendo o agente a até 6 m, vai direto nele virando enquanto anda e
ataca sem demora (a garrada começa a 1,8 m); **a carga teleguiada** (a pedido): agachada, mira no agente; nos primeiros
0,55 s da corrida ainda vira atrás dele (3,2 rad/s), depois vai reta. Correr não basta: tem que desviar no tempo.
O medo (a aparência e a música) é das partes 2 e 3.
**Parte 2, o modelo (feito em 10/dez, esperando o retorno dele):** a pele pálida, o vestido preto de luto, o rosto novo,
os cantos da boca que rasgam, os dentes, o Luto que escorre e pinga, 2,33 m, os antebraços mais longos (o design abaixo).
**Parte 3, os sons (feito em 10/dez, esperando ele ouvir):** a cantiga saiu; patrulhando, ela chora baixo (soluços em
grupos, um lamento, o ar puxado pelo nariz), sussurra o nome do filho em três sílabas de ar e as lágrimas pingam; quando
acha o agente, o choro corta (volta 4 s depois de perder). Tudo sintetizado (`sons.ts`, os números em `SOM.choro`). Se
não convencer, a saída combinada é trocar só a fonte por gravações (os momentos de cada som ficam). A música
`perseguicao-mae.mp3` ainda usa a cantiga: fica como está até ele decidir (`docs/musicas.md`).
**A perseguição como a do Carniceiro (10/dez, a pedido, depois de comparar com o projeto de referência dele; etapa 1 de
3):** a caça subiu de 2,8 para **4,3 m/s** (o agente corre a 4,6: só escapa quebrando a linha de visão ou fechando uma
porta; **muda a regra do contato abaixo**, que dizia 2,8); caçando ela **corre de forma frenética** (`MOV.corrida`: o
corpo jogado para a frente, os braços esticados unhando o ar, a cabeça tremendo, a boca aberta) e só anda fora da
perseguição; saiu o aproximar aos trancos; **a garra virou bote em movimento** (a 2,4 m ergue o braço já acelerando a
5,6 m/s em cima do agente, seguindo-o, e corta); errou a sequência (ele fugiu), fica 0,8 s parada e arranca de novo. A
carga teleguiada ficou para 6 a 11 m. `provas.mae(null, 2, { anda: 4.3, caca: true })` mostra a corrida.
**Etapa 2 (10/dez): o medo antes de ver.** A música cresce com ela chegando (a sintetizada, abaixo; antes era a
`tensao.mp3` a 16 m); os passos dela correndo tremem a tela de quem
está a menos de 9 m (`PISADA` em `entidades/numeros.ts`).
**A música de terror sintetizada (10/dez, a pedido: no lugar das faixas):** `src/audio/terror.ts`. Não é uma faixa: o
medo cresce com a distância (começa a 28 m, máximo a 3 m; em outro andar, 35%) e a caça põe tudo no máximo. As camadas:
o grave (o chão), as cordas dissonantes que tremem e sobem de tom, o coração (46 a 150 batidas por minuto) e o motor da
caça (golpes graves em colcheias). Sobe depressa, desce devagar. Com a Mãe por perto, a faixa do mapa cala e volta
depois. As faixas `tensao.mp3` e `perseguicao-mae.mp3` ficaram sem tocar (os arquivos continuam em `public/musica/`
até ele decidir apagar). Os números: `TERROR` (lá) e `MUSICA` (`entidades/numeros.ts`). Medido: de 0,03 a 0,12 de RMS,
pico 0,31 na caça, sem estourar.
**O agarrão (10/dez, a pedido; em 4 etapas).** Na perseguição ela não dá mais a carga (a carga e a investida ficam só
para a luta do berçário). Caçando, os braços ficam sempre para a frente, para agarrar. O ataque: grita 1 s abrindo os
braços (o aviso, mirando no agente) e os estica em linha reta até 15 m (30 m/s), na altura das pernas; o rumo trava
quando saem (desviar de lado escapa) e param na primeira parede ou porta fechada. O decidido para as próximas etapas:
quem é pego cai e é puxado pelas pernas; solta-se causando 100 de dano nela (a pistola vale o triplo enquanto puxado),
o que a atordoa; da boca dela saem duas mãos escuras (as do filho); se ela concluir, morte instantânea numa cena em
terceira pessoa, sem violência explícita (some na boca, a tela fecha no preto, volta no checkpoint); a música muda
nesse ataque. A dois: o host decide quem ela agarra; o tiro do parceiro conta.
- [x] Etapa 1: os braços para a frente na caça; o golpe `agarrar` (`GOLPE.agarrar`, `MOV.agarra`, `MAE.agarraDe`);
  por enquanto, pegar só fere 60.
- [x] Etapa 2: pegou, ele cai sentado, virado para ela, e é arrastado pelas pernas (`puxar` no `AgenteNaFase`; a pose em
  `player/animacao.ts`, `puxado`): não anda nem esquiva, mas mira e atira. Ela segura 1 s e puxa a 1,5 m/s (o golpe
  `puxar`: os braços seguem até ele). 100 de dano solta (a pistola vale 3 vezes: a bala agora diz a arma) e ela cai
  atordoada; chegando a 1,4 m dela, por enquanto ele cai (a cena é a etapa 3). Os números: `MAE.puxa`, `puxaEspera`,
  `solta`, `soltaPistola`, `engole`. A dois: só quem joga no host é arrastado; o outro jogador leva 60 de dano (fica
  para quando as demos a dois usarem a Mãe).
- [x] Etapa 3: chegando a 1,4 m, o golpe `engolir` (3 s): ela debruça com a boca escancarada, as mãos do filho (dois
  bracinhos escuros escondidos na boca: as pastas `filho_d/e` do modelo, o braço estica e a mão não) saem e vão aos
  ombros dele, e ele é erguido para a boca; entra no escuro, a tela fecha e ele cai e volta no ponto de volta. A câmera
  sai para o lado da linha entre os dois, em terceira pessoa mesmo na primeira (`DEVORADO` em `player/numeros.ts`;
  `devorar` no `AgenteNaFase`). Para conferir: `provas.agarrao()` no Testar.
- [x] Etapa 4: a música do agarrão (`audio/terror.ts`, o modo do agarrão, `TERROR.agarrao`): pegou, um golpe grave de
  orquestra com um guincho de metal; arrastado, as cordas (semitons colados) sobem sem parar, um golpe grave a cada
  1,6 s e um tique de relógio que acelera; engolindo, tudo dispara e, quando a tela fecha, corta para o silêncio com um
  último golpe grave. Medido: arrastado RMS 0,13 (pico 0,47), engolindo 0,17 (pico 0,65), contra 0,11 da caça.

**Bem mais perigosa (10/dez, a pedido):** a garrada 40 e a carga 60 (a carga depois virou o agarrão; de 100 de vida; eram 25 e 35: três garradas
matam); errou, 0,4 s parada (era 0,8); abre a porta em 1,2 s (era 2,2); desiste depois de 12 s sem ver (era 6); a vida
escondida 500 (era 300: os tiros só a seguram no aperto). Só na perseguição: a luta do berçário não mudou. O risco
anotado: pode ficar injusto para quem joga pela primeira vez enquanto não houver a caça pelo som (esconder-se); testar.
**Etapa 3 (10/dez): a voz grave, com eco.** Todo tom da voz dela desce (`SOM.grave`: 0,62 do que era); o guincho virou
um rugido rasgado com o peito por baixo (`SOM.guinchoGrave`); a voz sai seca e, junto, pelo eco de uma casa vazia (uma
resposta de sala de 2,2 s gerada uma vez: `SOM.eco`); os passos e o Luto não passam pelo eco. Medido: nada estoura
(pico 0,20 caçando, 0,17 no grito, 0,06 na patrulha). Falta ele ouvir. Depois, a caça pelo som (as tarefas 4 a 6 do plano).

## Parte 2: o modelo (design, 10/dez)

**Por quê:** ser vista por ela não dá medo. Nas fotos: o rosto é cinza-escuro e chapado (nem pálido, nem jovem); a boca
do grito é um quadrado preto; as lágrimas são riscos pintados; o vestido creme claro é o que mais aparece no escuro. O
corpo funciona (a altura, os braços, as garras, a saia, o cabelo, as animações).

**A abordagem (escolhida em 10/dez: A):** refazer a cabeça e repintar o resto, mantendo o esqueleto e as animações. (B,
um modelo inteiro novo, perderia as animações afinadas e o vestido armado brigaria com as portas; C, ele modelar no
Blockbench, é trabalho dele e mais lento.) Gerado por script, como os outros modelos; ele retoca no Blockbench se quiser.

**O que muda:**
- **O rosto:** jovem, bonito e triste, **muito pálido** (branco frio, as sombras azuladas): o pescoço e as mãos também.
  Os olhos **turvos**, de quase cega (o branco leitoso que brilha fraco).
- **A boca que rasga:** dois ossos novos nos cantos da boca (`canto_d`, `canto_e`). Quieta, é uma boca normal, pequena.
  Na caça os cantos abrem um pouco; na fúria e no grito eles **rasgam até perto das orelhas** (os cortes escuros nas
  bochechas se abrem) e o queixo despenca além do natural. O rosto (`rosto.ts`) manda nos cantos em cada expressão.
- **As lágrimas:** peças pretas e brilhantes que **escorrem dos olhos** pelo rosto até o queixo (e engrossam no choro e
  na atordoada), e **gotas que pingam** do queixo até o chão (uma malha só para as gotas, poucas, sem luz nova).
- **O vestido de luto:** preto gasto (desbotado para o cinza nas dobras, a barra puída), a gola alta de renda preta; a
  anágua cinza-escura; o Luto escorrendo, preto molhado, com brilho. No escuro, o que aparece primeiro é o rosto e as mãos
  pálidas (o contorno de luz segura o vulto).
- **O tamanho:** um pouco mais alta (de 2,26 para ~2,35 m) e os antebraços um pouco mais longos. Abaixando, a cabeça
  ainda passa embaixo da porta de 2,1 m.

**Fica igual:** o esqueleto e os nomes das pastas, a saia e o cabelo com molas, todas as animações, uma malha e uma
textura (2 chamadas de desenho com os olhos; as gotas, mais uma).

**Como ficou feito:** o modelo saiu de um gerador (descartado), em cima do arquivo de antes: a textura cresceu para
512 × 192 (a faixa nova guarda o rosto e as peças novas); as pastas novas dentro da `cabeca` são `canto_d` e `canto_e`
(giradas 38°: o rasgo cresce pela escala, do canto para a orelha) e `lagrima_d` e `lagrima_e` (engrossam pela escala);
os dentes ficam escondidos dentro do queixo e do maxilar até a boca abrir; a boca por dentro afunila para o queixo. No
código: `rosto.ts` (`rasga` e `lagrima` em cada expressão; o rosto quase não escurece mais no grito: o pálido contra o
preto é o que assusta) e `efeitos.ts` (as gotas que pingam: `EFEITOS.gota`).

**Decisões do Claude (para conferir):** os olhos ficam **brancos leitosos** e não acendem mais vermelho na caça (cega:
o vermelho só no grito e na fúria, mais fraco); o branco frio da pele; os cortes da boca escuros por dentro, sem sangue
(a regra de nada de violência explícita); a altura de 2,35 m.

## Por quê

O desenvolvedor quer o jogo mais assustador, e a Mãe hoje não assusta: o modelo e os sons não passam isso, e a
inteligência não persegue de verdade. Ela anda em linha reta até onde viu o agente, bate na parede quando ele dobra um
canto, não sobe escada (a altura fica presa à do ponto dela) e desiste em 6 s. A mansão tem dois andares, duas escadas
e anéis feitos para despistar (`docs/mansao-cap1.md`): sem uma Mãe que ande pela casa, nada disso funciona.

## A Mãe nova (decidido em 10/dez)

- **A história fica em 1930** (o ano não muda nada no jogo; a mansão já conta 1930). Mudam três coisas em
  `docs/design/historia.md`: o Antônio, de 1 ano, não morre de febre, **o Henrique o queima na lareira** (contado nas
  pistas e nas falas dela, **nunca mostrado**: a regra de nada de violência explícita); **a cegueira vem das lágrimas**,
  de tanto chorar, não da febre; e **ela morre no incêndio** de 23/06/1930 (não no inverno depois). Sai a linha "morta,
  voltou a enxergar": morta, ela continua quase cega.
- **Quase cega:** enxerga só o que está bem perto; o resto ela sente pelo **som** e pela **vibração**.
- **O luto** são lágrimas densas e escuras (combina com o Luto que já existe: a poça, as ondas, os respingos).
- **O modelo** (parte 2): jovem e pálida, vestido longo e antiquado de luto, um pouco mais alta que hoje e deformada, a
  **boca muito estendida**, os **braços longos** continuam; usa a animação de abaixar na porta.
- **Os sons** (parte 3): **choro e sussurro** no lugar da cantiga.
- **As portas:** ela **abre devagar** (rangendo) e abaixa para passar; **a porta fechada abafa o som**.

## Objetivos desta parte

1. **Andar pela casa:** achar o caminho até qualquer ponto, nos dois andares, desviando de paredes e móveis, subindo e
   descendo as duas escadas e passando pelas portas.
2. **Os sentidos:** a visão curta, a audição (o barulho viaja pelo caminho da casa, abafado pelas portas fechadas) e a
   vibração (o agente correndo perto).
3. **O comportamento:** patrulhar, escutar, ir ver, procurar, caçar e atacar, e voltar a patrulhar quando perde o agente.
4. **As portas:** abrir devagar, com a animação de passar pela porta que já existe e nunca era chamada.

## Fora desta parte

- O modelo novo e os sons novos (partes 2 e 3). Feitos em 10/dez (acima).
- A luta do berçário (etapa 6): a inteligência dela lá é outra.
- Agachar, esconder no armário, salas seguras (fora do lançamento).
- A travessia (o parkour simples da etapa 5) é outro trabalho; a única ligação: **a Mãe não usa a travessia** (a grade
  não liga os dois lados dela), e isso precisa continuar verdade quando a travessia entrar.

**Seria um fracasso mesmo funcionando:** se ela travar em parede ou girar no lugar na frente de uma porta; se ela
"souber" onde o agente está sem ter ouvido nada (a cega que trapaceia); se pesar no celular.

## As restrições

- **O formato do mapa não muda.** A grade sai do mapa como ele é (paredes, móveis, portas, escadas, pisos), ao carregar.
- **Desempenho:** a grade é calculada **uma vez** por mapa; o caminho é recalculado só quando o destino muda ou a cada
  ~0,5 s, nunca a cada quadro; nada de raio por quadro para cada barulho.
- **A dois** (`docs/teste-online.md`): só o host pensa; a porta que a Mãe abre vai pela mensagem de porta que já existe,
  e o barulho do convidado (tiro, correr) precisa chegar ao host (o tiro já chega).
- **Os números** num arquivo só (`src/game/entidades/numeros.ts`, MAE e um bloco novo para o som), para ajustar jogando.
- Sem violência explícita; o atordoada e a vida escondida de 18/nov continuam como estão.

## As abordagens (para achar o caminho)

- **A) A grade de passos** (escolhida em 10/dez): cada andar dividido em quadradinhos de 0,5 m, marcados como pisáveis
  ou não a partir da colisão do jogo; o caminho por busca na grade (A*), e o desvio local por cima. Funciona em qualquer
  mapa sem trabalho manual, desvia dos móveis e **dá de quebra a distância que o som anda pela casa**.
- B) O mapa dos cômodos ligados pelas portas: mais simples, mas dentro do cômodo ela anda reto (tropeça nos móveis, se
  perde no salão aberto).
- C) Pontos de patrulha marcados no editor: controle à mão, mas trabalho em cada mapa, quebra quando o mapa muda e ainda
  precisaria de A ou B para a caça.

## Como funciona

### A grade (um arquivo novo em `src/game/world/`, porque serve a qualquer um que ande pela casa depois)

- Célula de 0,5 m. Pisável = no centro, `empurrar` com o raio dela (MAE.raio) não mexe o ponto e `temChao` deixa.
- **A altura de cada célula** vem de `chaoEm` (o andar ou a escada). Duas vizinhas se ligam se a diferença de altura
  cabe num passo (`PASSO`): assim **a escada liga os andares sozinha**, sem caso especial.
- **As portas:** a célula no vão de uma porta guarda o id dela e é pisável **mesmo fechada** (com um custo extra no
  caminho, porque abrir leva tempo). Trancada não é pisável. A parede rachada fechada não é pisável.
- Ligações para os 8 vizinhos (a diagonal só se as duas laterais estão livres: não corta quina).
- **O caminho:** A* da célula dela à do destino; depois ela segue o caminho alisado (pula pontos enquanto o trecho reto
  está livre) e, a cada passo, `rumoLivre` cuida do que a grade não sabe (o agente, outro fantasma).
- **A altura dela** passa a ser a do chão onde está (`chaoEm`), mais a altura que o golpe pede (hoje é fixa na do ponto
  de partida: é por isso que não sobe escada).

### As portas no caminho

Chegando numa porta fechada do caminho: para na frente, a mão vai ao batente, **a porta abre devagar** (mais lenta que a
do agente, com o rangido), e ela passa abaixando (`porta: 0..1` do `animarMae`, que já existe). Porta trancada está
fora da grade (ela não passa). Ela **não fecha** as portas atrás de si.

### Os sentidos

- **A visão:** só de perto (proposta: 3,5 m, sem parede no meio), em qualquer direção (não é olhar, é perceber). Sai a
  vista de 12 m.
- **O barulho:** quem faz barulho chama `ouvir(ponto, alcance)`. O alcance é em metros **pelo caminho da casa**, não em
  linha reta: a grade espalha o som a partir do ponto até o alcance, e **cada porta fechada no caminho corta o alcance
  pela metade**. Ela ouve se a célula dela foi alcançada. Atrás de uma porta, o tiro ainda chega; correr, não.
- **A vibração:** o agente **correndo** perto (proposta: 6 m pelo caminho) faz barulho a cada passo. **Andando, ele é
  silencioso.** (Isso muda a decisão de 9/nov, "o barulho não vem do piso": só a corrida faz vibração, e não precisa de
  agachar.) **A porta fechada bloqueia a vibração de vez** (não é só metade): correr atrás de uma porta fechada, ela não
  sente. Os outros barulhos passam pela porta com o alcance cortado pela metade.
- **Os volumes (pontos de partida, em m de caminho):** tiro da pistola 18, da escopeta 25, da besta 10; quebrar um vaso
  ou caixote 14; derrubar um entulho 16; quebrar a parede rachada 16; o agente abrir ou fechar porta 5; correr 6; a
  lamparina, nada.
- Ela sabe **onde foi o barulho**, não onde o agente está agora. Ouvir de novo atualiza o ponto.

### O comportamento

| Estado | O que ela faz | Sai para |
| --- | --- | --- |
| **Patrulha** | Anda devagar pela casa, sorteando cômodos (prefere os que não visita há tempo), cantando (o choro e o sussurro na parte 3); para às vezes | ouviu → escuta; sentiu de perto → caça |
| **Escuta** | Para de repente, a cabeça vira aos trancos para o lado do som (~1 s) | → vai ver |
| **Vai ver** | Anda até o ponto do barulho pelo caminho, mais depressa que na patrulha; um barulho novo troca o destino | chegou → procura; sentiu de perto → caça |
| **Procura** | Chegou e não há ninguém: vasculha em volta (uns pontos perto, a cabeça procurando) por alguns segundos | nada → patrulha; ouviu → vai ver |
| **Caça** | Sente o agente (vê de perto ou ouve ele correndo perto): o grito na primeira vez, depois vai atrás e ataca com os golpes de hoje (a sequência de garradas, a exausta, a carga em linha reta para onde ouviu) | perdeu (sem sentir por alguns s) → vai ver o último ponto |
| **Atordoada** | Como hoje (a vida escondida zera, cai 6 s, levanta com a vida cheia) | → caça |

- **O contato na caça (a regra que mantém ela justa):** enquanto o agente está a até 3,5 m (a visão) ou correndo a até
  6 m pelo caminho, ela segue **onde ele está agora**; fora disso, segue **o último ponto que sentiu**. As velocidades
  fazem o resto (pontos de partida): o agente anda a 2,4 m/s e corre a 4,6; ela patrulha a 0,95, vai ver a 1,8 e caça a
  **2,8**. Andando, ele não escapa (ela é mais rápida e segue de perto); correndo, ele abre distância, mas ela ouve a
  corrida e vem atrás. **Para despistar é preciso quebrar o contato:** correr até passar dos 6 m e parar, pôr uma porta
  fechada no meio (corta a vibração), usar a escada ou o anel, ou deixá-la atordoada. Aí ela vai ao último ponto e
  procura.
- **Os cômodos da patrulha** saem da grade: ao montar, a grade se divide em regiões separadas pelas portas (cada região
  é um cômodo). Não precisa de marcação nova no mapa.
- **Quando começa:** no Testar, ela patrulha desde que o mapa carrega (o estado "espera" de hoje sai). Ligar, desligar
  e pôr num lugar pelo roteiro do capítulo 1 (os objetos, a chave) fica para a etapa do roteiro; aqui só fica a porta
  aberta para isso (uma função para pôr ela num ponto e num estado).
- **Quando o agente cai e volta no checkpoint:** ela vai para a patrulha num cômodo longe do ponto de volta e fora da
  vista dele (some e aparece lá, sem ninguém ver), para não pegar o agente de novo ao levantar.
- **A dois:** cada jogador faz o próprio barulho e a própria vibração (a corrida do convidado chega ao host numa
  mensagem nova, curta); o foco (`foco.ts`: a distância e o dano levado) continua escolhendo quem ela caça entre os que
  ela sente.
- **Ela não volta para o ponto de partida:** o ponto do mapa é só onde ela começa. Na mansão ela é uma ameaça viva pela
  casa toda (o Mister X de `docs/jogo.md`).
- **A música da perseguição** toca na caça (como hoje), e não na patrulha nem no vai ver.
- **Levar tiro** continua acordando: ela vira para o lado do tiro e caça.
- **Os ataques** são os de hoje; o que muda é quando ela ataca: só sentindo o agente perto. A carga (linha reta) combina
  com a cega: ela dispara para onde ouviu.

## Como conferir

- Os mapas `teste-mae` (a caixa) e `mansao-cap1` no Testar.
- Uma prova nova no console (`window.provas`): o estado de cada Mãe, o destino, o caminho e o último barulho ouvido, e
  um desenho da grade e do caminho no chão para depurar (como o F4 das caixas de acerto).
- O roteiro de teste: atirar num cômodo do outro andar e ver ela subir a escada e abrir as portas até lá; fechar a porta
  e correr (ela não ouve), atirar (ela ouve); andar devagar perto dela sem ser notado; correr e ser pego; dobrar o anel
  das escadas e despistar.

## Decidido pelo desenvolvedor (10/dez)

O tom mais assustador; a história em 1930 com as três mudanças; quase cega, guiada pelo som e pela vibração; a grade de
passos (A); ela abre as portas devagar e a porta fechada abafa o som; a ordem: a inteligência, o modelo, os sons; o
modelo um pouco mais alto, deformado, a boca estendida, os braços longos; choro e sussurro.

## Decisões do Claude (para ele conferir)

A visão de 3,5 m; só correr faz vibração; os volumes da tabela; a porta fechada corta o som pela metade e bloqueia a
vibração de vez; o contato na caça e as velocidades (caça a 2,8 m/s, entre o andar e a corrida do agente); ela não
fecha as portas; não volta ao ponto de partida; a patrulha sorteando cômodos tirados da grade; começa patrulhando (o
"espera" sai); depois do checkpoint ela reaparece longe; a dois, o foco continua; a grade em `src/game/world/` para
servir aos outros depois.

## Fica para quem constrói

O nome dos arquivos, o formato interno da grade, o alisamento do caminho, o tempo de cada estado e o desenho de
depuração.

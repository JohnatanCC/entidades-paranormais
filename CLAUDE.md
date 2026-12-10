# Agentes CROS — instruções para o Claude

Jogo de ação com terror em terceira pessoa, no navegador, em blocos com textura em pixel. Você é Matheus Moura, agente da C.R.O.S.,
e captura entidades. O projeto começou pelo **Modo desenvolvedor → Criador de mapas**; agora o foco é terminar o
capítulo 1 e lançá-lo na web, no itch.io (`docs/lancamento.md`).

## Leia antes de mexer

1. `docs/lancamento.md` — **o foco agora** (17/nov): terminar o capítulo 1 e lançar a versão web no itch.io; as fases e a próxima etapa.
   `docs/criador-de-mapas.md` — o criador de mapas: decisões, o formato dos mapas e as 8 etapas (qual é a próxima).
2. `docs/iluminacao.md` — a luz do jogo: as decisões, as ambientações, os níveis de qualidade e as 4 etapas (qual é a próxima).
   `docs/jogo.md` — o que já foi decidido e jogado (a história do portal, agente, armas, captura, fantasmas, HUD, a demo Intro).
   `docs/demonios.md` — os Sombrios (Assombrado, Asa sombria, Devora almas): o desenho, os modelos, como lutam e as etapas.
   `docs/intro.md` — a Demo · Intro do submundo (as três arenas, as hordas, o chefe): desde 17/nov não é a Intro do jogo, fica para mais tarde.
   `docs/demo-inimigos.md` — a Demo · Inimigos (26/nov): a arena da mansão e as hordas de espectrais; as etapas (qual é a próxima).
   `docs/musicas.md` — as músicas: onde cada uma toca e o que precisa ter (a perseguição da Mãe, para o Suno).
   `docs/plano-visual.md` — o plano da primeira impressão visual (19/nov): medir, a luz, o cenário calmo, o Matheus de costas e o desenho dos personagens, a folha de estilo.
   `docs/direcao-cap0.md` — **a direção do capítulo 0** (19/nov): o que ele é, a sequência, o clima e a ordem de construir (em cinza primeiro).
   `docs/cenas.md` — as cenas (cutscenes) do capítulo 0: como são feitas (no motor, em dados, com legendas) e o storyboard de cada uma.
   `docs/dublagem.md` — as vozes: o roteiro de cada personagem para os testes, como gravar e a voz provisória (a do navegador).
   `docs/cap2-sombra.md` — o capítulo 2 (a Sombra; reformulado em 23/nov para **o cemitério**, com portas que teletransportam e a luta de 4 fases), no papel; e a lamparina, a armadilha reformulada, que vale para o jogo todo.
   `docs/teste-online.md` — o teste online de desenvolvedor (feito em 21/nov) e as demos a dois (o lobby, 26/nov; as etapas): dois jogadores na mansão (o host e o código, PeerJS), o host manda nos fantasmas, o sistema de foco.
   `docs/mansao-cap1.md` — a planta da mansão do capítulo 1 (cômodos, escadas, rota, onde ficam os objetos da Mãe).
   `docs/blockbench.md` — como os personagens são feitos (Blockbench, as regras das juntas, a escala, a exportação).
   `docs/referencias/LEIA-ME.md` — as imagens de referência low poly (23/nov) dos personagens, dos fantasmas e do cemitério: o que cada uma serve e onde difere do jogo (os PNGs ficam só no computador dele, fora do git).
3. `docs/portando-do-laboratorio.md` — onde está cada coisa no laboratório antigo e o que **não** trazer.
4. `docs/design/` — cópias do documento de design (história, mansão, intro). Referência; os docs acima valem quando discordarem.

## Como trabalhar com o desenvolvedor

- **Tudo em português**: conversa, textos da interface, comentários e nomes de arquivos de documentação. Nomes de código (variáveis, funções, tipos) podem ser em inglês ou português, mas siga o que o arquivo já usa.
- **Uma etapa por vez.** Cada etapa termina numa versão que ele testa antes da próxima. Não adiante etapas nem acrescente recursos que ninguém pediu.
- **Limite o escopo e diga o que é viável.** Se um pedido for grande ou arriscado, proponha uma versão menor e diga o que fica para depois.
- **Pergunte antes** quando a decisão mudar o que será construído (formato do mapa, controles, regras). Detalhes de implementação, decida e conte.
- Ele prefere **instruções passo a passo** para o que ele mesmo tem que fazer (rodar, testar, configurar), em vez de você operar o computador dele.
- **Conferir no navegador:** no `npm run dev`, use `window.provas` (`src/dev/provas.ts`) pelo console em vez de montar
  o teste à mão: `provas.mae(golpe, t)` monta a Mãe num instante (`provas.assombrado(acao, t)`, `provas.asaSombria(acao, t)` e `provas.devora(acao, t)`, os demônios; `provas.agente(arma, acao, t)`, o Matheus com a arma: a recarga, o tiro), `provas.fotos([...])` tira fotos de vários ângulos,
  `provas.medidas(c)` dá as mãos, a cabeça e as mechas, `provas.som([...])` mede o volume de cada trecho. Recarregue a
  página antes; o som só liga depois de um clique de verdade; com o painel escondido a página não desenha (as provas
  funcionam mesmo assim).
- Ao terminar uma etapa: rode `npm run build`, teste no navegador, marque a etapa como feita em `docs/criador-de-mapas.md` e diga em poucas linhas o que testar.
- Commits pequenos, com mensagem em português dizendo o que mudou ("Criador de mapas: paredes automáticas").
- **Ao terminar qualquer coisa, revise tudo o que mudou** (pedido em 10/nov): a estrutura de pastas, as regras do jogo, o
  formato do mapa e os docs. **Tire arquivos e código que ficaram sem uso** (nada de sobra "para depois").
- **Otimize sempre**: o jogo precisa rodar em qualquer aparelho atual, celular incluído. Poucas chamadas de desenho (juntar
  malhas, um material por modelo), texturas pequenas, nada recalculado a cada quadro sem precisar, modelos repetidos
  compartilhando geometria e material.
- **Sugira os comandos depois de cada desenvolvimento ou ideia nova** (pedido em 19/nov): no fim da resposta, uma lista
  curta dos comandos que ajudam naquele momento, só como lembrete e sem rodar nenhum (por exemplo `/escopo` para uma
  ideia, `/desempenho` e `/code-review` ao fechar uma etapa, `/teste-de-jogo` depois de jogar, `/lancamento` na fase C,
  o modo de plano com o Fable 5.2 para uma etapa grande, `/simplify` para limpar o que mudou).
- **Avalie toda ideia nova antes de aceitar.** É o maior projeto dele e pode virar produto: para cada ideia, diga se ela
  conflita com alguma mecânica já decidida (agente, armas, captura, chefes), com o formato do mapa ou com o mobile.
  Aponte o conflito e proponha a saída antes de construir. Estabilidade vem antes de recurso novo.

## Regras do conteúdo

- **Sem animação de morte dos fantasmas** nem as animações específicas de cenas do laboratório. O fantasma menor zerado
  (os demônios, os Sombrios) estoura e é destruído; o maior (Glutão, Mãe, chefes) vira poça e é capturado.
- **O agente cai, sem violência explícita** (mudado em 10/nov, a pedido): perde as forças, cai de joelhos e tomba; a tela
  escurece e ele volta no checkpoint. Nada de sangue, ferimento ou corpo machucado.
- **A base é o laboratório v130**: `reference/laboratorio.html`, igual ao publicado em
  https://claude.ai/artifact/BDUaLP6DmvqwsBXhkdJdYw. O link antigo (`2wZHuEXpxxiRrKP9h2J1jM`, com fatia, pé de cabra e
  orbe) está desatualizado: não use como referência.
- Faz parte da base: o agente, as duas armas e a lamparina (a armadilha reformulada, 18/nov), a captura por poça (dos fantasmas maiores), o Glutão, o HUD conceito C,
  Lara e Nicolas (a demo Intro) e **a Mãe com a luta do berçário** (o berço, o tornado, as quatro barras).
- **A Sombra voltou** (17/nov) como o fantasma do capítulo 2, reformulada (`docs/cap2-sombra.md`), só no papel até o lançamento.
- Fora do projeto (eram testes do laboratório): os outros fantasmas do laboratório (Desconhecido, Garota, Mordomo,
  Observador, Reflexo, Amigo), a demo da casa como fase, a demo "O Bando", a fatia, o círculo de velas, o orbe, o pé de cabra.
  O Espectral também saiu (12/nov): no lugar dele, os Sombrios (`docs/demonios.md`).
  Fora agora não quer dizer fora para sempre: se o desenvolvedor trouxer de volta, atualize esta lista.
- **A identidade visual** (decidida em 10/nov): cenário e personagens em **blocos com textura pintada em pixel** (cenário
  com 32 px por metro, personagens com 64 e o rosto com 128), com **proporções quase realistas** (nada de cabeça e mãos grandes). As pessoas e os fantasmas são em **blocos refinados**
  (decidido em 11/nov): muitas peças pequenas, chanfradas e inclinadas, dentro das mesmas juntas. **As pessoas ficam mais limpas** (19/nov, a pedido: os fantasmas estão bons; os humanos tinham quadrados de detalhe demais): detalhadas e bem polidas, mas com menos blocos, o detalhe pequeno pintado na textura, fáceis de animar (`docs/plano-visual.md`, etapa 3). **Os objetos que a câmera mostra de perto também são refinados** (18/nov, a pedido: os móveis do escritório do Victor; molduras, chanfros, gavetas, puxadores, lombadas), sempre uma malha e uma textura por objeto; os outros continuam simples até chegar a vez deles. O terror vem da ambientação: pouca luz,
  fantasmas com formas erradas, olhos que brilham, movimentos travados. O estilo é parecido com o do Hytale, mas os
  personagens são nossos: não copiar os deles. Os Sombrios têm o clima das sombras do Don't Starve, sem copiar o desenho.
- Os modelos dos personagens, dos objetos e (quando chegarem) das armas são feitos no **Blockbench** (o passo a passo
  está em `docs/blockbench.md`): personagens e armas com 64 px por metro, objetos do cenário com 32, com sombra e desgaste
  pintados em pixel.
- A imagem é **limpa**: o filtro PS1 e o "suave" saíram do projeto (11/nov). O clima vem da iluminação (`docs/iluminacao.md`):
  o terror vem do contraste, o âmbar das lâmpadas e o luar frio das janelas contra o escuro. A luz ambiente é baixa (a pedido, 11/nov):
  quem ilumina são as fontes de luz, e o contorno de luz mantém o agente e os fantasmas visíveis.

## Comandos

```bash
npm install        # uma vez
npm run dev        # http://localhost:5173 — o botão Salvar do criador de mapas só funciona aqui
npm run build      # checa os tipos (tsc -b) e gera dist/
npm run typecheck  # só os tipos
```

## A estrutura

```
index.html                 a página (fontes VT323 e IBM Plex Mono)
vite.config.ts             o Vite + o plugin que salva mapas (tools/mapsDevApi.ts)
.claude/skills/            as skills do projeto, chamadas com /nome: /lancamento (pronto para o itch?), /desempenho (medir e
                           achar o gargalo), /teste-de-jogo (o roteiro e o relatório de um teste), /escopo (a ideia cabe no capítulo?),
                           /cena (dirigir uma cutscene: o storyboard, a câmera, a atuação, o ritmo, a revisão)
tools/mapsDevApi.ts        a API dos mapas (só no npm run dev): listar, ler, salvar, apagar em maps/; e salvar o vídeo de uma
                           cena em gravacoes/ (a pasta fica fora do git)
maps/<id>/                 os mapas (JSON). map.json = cabeçalho; chunks/<cx>_<cz>.json = um bloco de 16 × 16 m;
                           maps/intro = a Demo · Intro (o submundo, sem chão: docs/intro.md); maps/demo-inimigos = a Demo · Inimigos (o salão alto da mansão, as hordas: docs/demo-inimigos.md); teste-gralhas, teste-mestre, teste-mae e teste-espectrais (as caixas) = os
                           mapas de teste das entidades (docs/criador-de-mapas.md); maps/instalacao-cap0 = o
                           capítulo 0 (o andar de contenção e, solto, o escritório do Victor: docs/cenas.md; o Palacete
                           real entra solto nele também: docs/direcao-cap0.md)
src/
  main.tsx, App.tsx        as telas (menu → novo jogo → Demo · Intro, Demo · Inimigos | configurações | modo desenvolvedor → criador de mapas, teste online)
  styles.css               a paleta e as telas
  screens/                 MainMenu, NovoJogo (as demos: Intro e Inimigos), Lobby (o lobby de cada demo: começar sozinho, convidar um
                           amigo com o código ou entrar com o código; a dois, o host começa), Jogo (uma fase: o mapa da pasta com o agente do Testar, em
                           tela cheia; Esc abre o menu de pausa: continuar, configurações, sair), SettingsScreen (com PreviaQualidade ao lado: a sala do mapa teste-iluminacao com a
                           qualidade escolhida, ao vivo, e o fps; e TesteDesempenho: a mansão inteira nível por nível, com a
                           média e o mínimo de quadros), DevMenu, VerModelos (o personagem, o fantasma ou o demônio de perto: animação, expressão, mãos, ações, luz),
                           VerCenas (toca uma cena no cenário dela: tocar, pausar, a linha do tempo, pular para um plano),
                           TesteOnline (dois jogadores na mansão: criar a sessão, o código, entrar; docs/teste-online.md)
  settings/settings.ts     configurações no localStorage (useSettings / setSettings): a qualidade da imagem (o nível e os
                           ajustes de cada recurso), os volumes, o mouse
  audio/musica.ts          a trilha: useMusica('menu') toca public/musica/<nome>.mp3 em laço, com o volume das configurações
  audio/sintese.ts         os efeitos sintetizados na hora (do laboratório, sem arquivos): ruído, tom, estalos, a voz com
                           vogais, o grito, o sussurro; liga no primeiro clique; o volume é Geral × Efeitos
  dev/provas.ts            só no npm run dev (window.provas): fotos, medidas e o volume da Mãe (e dos demônios, das armas e do
                           agente: sonsDemonios, sonsAgente), para conferir pelo console;
                           provas.ir(x, z, yaw) leva o agente a um ponto no Testar (dev/ganchos.ts; o criador de mapas e o Ver cenas
                           entregam a cena, o desenhista e a câmera por dev/GanchosDaTela.tsx: provas.cena(), gl(), camera()),
                           provas.gravar() grava a cena aberta no Ver cenas num vídeo, em gravacoes/<id>.webm (dev/gravar.ts: a imagem, as
                           faixas, as legendas, o título e os sons; a voz provisória do navegador não entra), provas.foco() diz quem cada entidade caça (L põe a Lara no Testar), provas.caixas() o que cada caixa de espectrais fez, provas.rede() a conexão do teste online (o ping, as mensagens), provas.qualidade() diz o nível,
                           provas.sombras() conta as lâmpadas com sombra, provas.cena() dá a cena do Testar para inspecionar, provas.fase() o controle do agente (os alvos das balas),
                           provas.passo() mostra um ciclo do andar em 8 quadros (também de lado e de costas), provas.escorrega() mede o pé de apoio
  audio/espaco.ts          o som 3D: a voz sai da boca do personagem, no mundo; o ouvido é a câmera (ouvinte, a cada quadro)
  render/                  qualidade.ts (os níveis Baixo, Médio, Alto e Ultra, os recursos ajustáveis um a um e o automático), passeFinal.ts (a passada de
                           tela cheia do Médio e do Alto: as bordas suaves, bloom, tonemapping, correção de cor, vinheta), contorno.ts (o contorno de luz
                           dos personagens e o brilho do golpe), golpe.ts (quem leva um golpe acende vermelho por um instante; o demônio que
                           prepara um ataque acende âmbar; o aprimorado fica avermelhado com a borda acesa: enfurecer), brilho.ts (os blocos "luz_" mais fortes que o branco quando o bloom está ligado),
                           assada.ts (o cenário e os objetos usam a luz assada, e a luz da lamparina, a única que anda: todas as lâmpadas no Baixo; no Médio e no Alto, as que não fazem
                           sombra), remendos.ts (anota as mudanças de shader de cada material, para a cópia levar junto),
                           sombras.ts (as lâmpadas do mapa são só dados, no jogo e no editor; as poucas luzes de verdade, as das sombras, vão para as mais perto), materiais.ts (nome da textura -> material),
                           relevo.ts (o relevo das texturas do cenário, gerado da imagem: na luz e o de verdade, do Ultra),
                           corte.ts (paredes altas / recortadas / baixas no editor), miniaturas.ts (fotos do catálogo de objetos),
                           bbmodel.ts (lê um modelo do Blockbench: pastas = juntas, blocos e malhas livres = malhas; "luz_" brilha; os
                           personagens viram uma malha só com ossos: vestir; os que se repetem, os demônios, são cópias
                           de um molde que dividem tudo: copiaDoMolde),
                           objetos3d.ts (cada tipo de objeto, porta, janela e arma montado uma vez; o mapa usa cópias que dividem tudo),
                           instancias.ts (no jogo, os objetos repetidos juntados: uma malha de cópias por peça de cada tipo)
  maps/                    types.ts (o formato v3), formato.ts (a conversão dos mapas antigos), ambientes.ts (o catálogo das
                           ambientações e dos momentos de luz: os números de cada uma; a instalacao é a do capítulo 0), luzAssada.ts (a luz de cada lâmpada
                           e de cada janela num ponto, com as paredes bloqueando; o objeto que acende não estoura com a própria luz), loader.ts (o jogo lê a pasta), storage.ts (o editor lê, grava,
                           exporta e importa; o pacote MapBundle), textures.ts (o catálogo: cada nome, o uso e a cor; a imagem é texturas/<nome>.png),
                           objetos.ts (o catálogo de móveis e lâmpadas, em dados: nome, tamanho, apoio; a forma vem do modelo; topoDoMovel: o tampo embaixo de um ponto),
                           entidades.ts (o catálogo das entidades que a aba Entidades põe no mapa: a Mãe, o Mestre, a Gralha, a caixa de espectrais e os números dela: caixaDe; o entulho; o vaso e o caixote, os pequenos com apoio 'movel'),
                           corrimao.ts (o corrimão automático das escadas, calculado do mapa; o editor desenha em editor/corrimaoMesh.ts)
  editor/                  MapEditor (a tela, conceito B), Gaveta (o catálogo embaixo), Icones, Inspetor (a janela flutuante),
                           Medida (a etiqueta ao construir), FerramentaContaGotas, MapManager (o gerenciador de mapas), MapView + wallMesh (desenha;
                           paredes juntadas por textura, cantos fechados, a sombra de canto e a luz assada em cada vértice), EditorCamera, FerramentaParedes,
                           FerramentaPiso, FerramentaPincel, FerramentaAberturas + PainelAbertura, FerramentaEscadas + PainelEscada,
                           FerramentaObjetos + PainelObjeto, FerramentaAmbiente + PainelArea (as áreas de ambientação),
                           FerramentaEntidades (a aba Entidades: pôr, mover, girar e apagar; as marcas no mapa; o raio da caixa) + PainelCaixa (as cargas, a recarga, o máximo, o aprimorado),
                           Objetos (monta o catálogo; a lâmpada acende pela luz assada),
                           Aberturas (portas, janelas) + Luar (feixe macio, brilho, poeira), Paleta, doc.ts (o documento e as operações),
                           historico.ts (desfazer e refazer)
texturas/                  as texturas do cenário: <nome>.png, 32 × 32 px por bloco de 1 m, pintadas em pixel e sem costura
modelos/                   os modelos do Blockbench (.bbmodel), lidos direto pelo jogo: agente.bbmodel, lara.bbmodel,
                           nicolas.bbmodel, victor.bbmodel e leonardo.bbmodel (o mesmo esqueleto do agente), objetos/<tipo>.bbmodel,
                           aberturas/<tipo>.bbmodel (as portas e janelas; a porta da instalação, a de contenção, a do elevador e a janela da instalação, do capítulo 0; a parede rachada), armas/<nome>.bbmodel (pistola, escopeta, besta, lamparina, proteluz; e o cartucho da recarga),
                           fantasmas/<nome>.bbmodel (a Mãe; a Gralha e o Mestre, do capítulo 2, ainda fora do jogo), demonios/<nome>.bbmodel (os Sombrios: o Assombrado, a Asa sombria, o Devora almas),
                           entidades/entulho.bbmodel (o entulho com ectoplasma; e os quebráveis: vaso, vaso-pequeno, caixote, caixote-pequeno), itens/<nome>.bbmodel (os cartuchos e o kit que caem no chão), espectrais/<nome>.bbmodel (o jogo novo: os Sombrios repintados, a Sombra espectral, a Asa espectral e o Devora espectros; o Manto espectral e o Asa do terror; docs/demonios.md)
public/musica/             as músicas do jogo (menu.mp3: o menu e o criador de mapas; batalha.mp3: as hordas e devorador.mp3:
                           o chefe, na Demo · Intro; perseguicao-gralhas.mp3 e perseguicao-mae.mp3: as perseguições; tensao.mp3 e
                           capitulo-0 a 2.mp3: o ambiente e os menus dos capítulos, ainda sem tocar)
reference/                 o laboratório antigo, só para consulta (não importar nada daqui); ost/ = as 4 músicas dele
docs/                      o que está decidido
```

### A estrutura planejada do jogo (criar cada pasta só quando a etapa chegar nela)

Cada coisa do jogo mora na sua pasta; nada de arquivo gigante como o laboratório. Os números (vida, dano, tempos)
ficam num arquivo próprio de cada pasta, para ajustar sem caçar no código.

```
src/game/                  (já existem: Testar.tsx, player/, input/, world/, weapons/, corpo/, luz/, hud/, enemies/mae/, enemies/assombrado/,
                           enemies/asa-sombria/, enemies/devora-almas/, enemies/mestre/, enemies/gralha/ — o resto entra
                           quando a etapa chegar)
  luz/                     a luz do jogo: Iluminacao.tsx (a luz ambiente, o preenchimento, o luar, a neblina, a imagem final; entra
                           em toda cena de jogo), ceu.ts (o céu da noite: a cúpula com o degradê, as estrelas e a lua), luz.ts (a ambientação de onde o agente está, a troca suave, os momentos:
                           momento('mae-chegando'); segurarMomento('alarme') enquanto uma cena pede)
  cenas/                   as cenas (cutscenes, docs/cenas.md): tipos.ts (o formato: a cena é uma lista de planos; o elenco e o que cada ator faz; as portas; a luz do plano; o cenario é o que ela põe no mapa), tocador.ts (a
                           conta: o plano, a câmera, o preto, a legenda), TocarCena.tsx (dentro do Canvas: a câmera e os sons),
                           Moldura.tsx (as faixas de cinema, o preto, a legenda, o título), vozes.ts (as falas lidas pela voz do
                           navegador, provisória: o perfil de cada personagem), atores.ts (a conta do elenco: onde cada ator está, para
                           onde olha, se fala, a postura e o gesto; as portas da cena), gestos.ts (a postura ler e os gestos virar, fechar e
                           bater, por IK), Elenco.tsx (dentro do Canvas: os atores andando, os gestos, a cabeça, a boca, a luz)
                           e catalogo.ts (todas as cenas)
  corpo/                   o que serve a todo personagem: molas.ts (o que pendura e balança: cabelo, saia, manto; com vento e abrindo no giro), sombraDeChao.ts
                           (o círculo escuro embaixo dele)
  entidades/               as entidades do mapa ganhando vida no Testar (a aba Entidades): Entidades.tsx (as Gralhas pousadas que
                           veem o agente e caçam; o Mestre: grita, solta o corvo, persegue e morde; a Mãe: grita, caça, a carga e
                           a sequência de garradas; as músicas das perseguições), foco.ts (com dois jogadores, quem cada uma
                           ataca: a distância e o dano que levou de cada um; docs/teste-online.md), Boneco.tsx (a Lara parada no
                           Testar, tecla L, para testar o foco), Espectrais.tsx (as caixas de espectrais e as hordas de um roteiro, pelo fase.espectrais; a dois, só no host, que manda o retrato e os instantes; EspectraisCopia.tsx, as cópias no convidado; os fantasmas, o Devora espectros, o Manto espectral e o Asa do terror, dividem o fraco e a captura: invocam, caçam, perdem o
                           foco e patrulham em volta da caixa; o Devora espectros: caça, cospe crias, fica fraco e é capturado), Entulhos.tsx (o entulho com ectoplasma: a gosma que pulsa, 50 de vida, quebra, a poça (poca.ts) e o espectral na sorte; a dois, o host decide), Quebraveis.tsx (o vaso e o caixote, grandes e pequenos em cima dos móveis: quebram com tiros, soltam item ou, raramente, um espectral), Rachadas.tsx (a parede rachada: uma porta do tipo rachada que quebra com tiros e fica aberta), luz.ts
                           (quem está no feixe da lamparina: o Mestre recua, a captura começa) e numeros.ts
  Testar.tsx               o Testar do editor: o agente andando no mapa aberto (câmera, colisão, luz do jogo), em tela cheia;
                           numa fase, dá ao roteiro o controle do agente (AgenteNaFase: ferir, engolir, cuspir, a gosma, o ponto de volta)
  tempo.ts                 o relógio da luta: a pausa no impacto e a câmera lenta da esquiva perfeita (escalaAgente, escalaInimigos)
  Desempenho.tsx           o medidor de uma cena de jogo: os quadros por segundo e, com F3, o detalhe (desenhos, triângulos,
                           memória da placa, nível, lâmpadas)
  player/                  o agente: modelo.ts (liga modelos/agente.bbmodel no esqueleto), animacao.ts, maos.ts (os dedos),
                           arma.ts (a arma na mão; a escopeta com as duas mãos ou no ombro; a besta com as duas mãos, a travessa de luz armando no trilho; o frasco
                           da pistola com o calor; a principal e a secundária: o Q alterna, a roda de armas escolhe), lamparina.ts (na cintura, acesa; o C ergue e baixa: a mão esquerda, o feixe), proteluz.ts (os braceletes nos
                           punhos; o X defende: a guarda, a onda de luz do parry perfeito; empunhada pela roda, a mão que conjura), mira.ts (mirar: a pose, o coice, a bomba depois do tiro),
                           recarga.ts (a recarga da escopeta: a bolsa, o cartucho, as balas puxadas pela arma), queda.ts (cair sem violência), dano.ts (o tranco de um golpe,
                           machucado), vida.ts (a vida, a invulnerabilidade, os kits, curar ao capturar), parado.ts (a respiração, o
                           peso e os gestos de parado), alcancar.ts (o braço alcança um ponto: IK de dois ossos; a mão esquerda na maçaneta ao abrir a porta),
                           rosto.ts (as expressões; as das cenas: preocupado, desconfiado, fechado, vencido), passada.ts (as curvas de uma passada de verdade: andar e correr),
                           pes.ts (o pé de apoio preso no chão, em qualquer direção: IK da perna), controle.ts
                           (andar, correr, esquivar; preso e lento), tremor.ts (o tremor da tela: quem causa chama tremerDe;
                           o Testar aplica na câmera), sons.ts (ouvirAgente: os passos, a cambalhota, o golpe,
                           a queda, o kit e os sons das armas no momento da animação), numeros.ts
  weapons/                 tiro.ts (o gatilho e a cadência), clarao.ts (o clarão no cano), municao.ts (as 4 balas, a reserva de cartuchos de Demantino e a
                           recarga da escopeta, a sobrecarga da pistola, a munição espectral da besta, o contador simples), bala.ts (a bala: a mira de verdade, o voo, bater e
                           acertar os alvos; o que a bala atravessa: o Mestre), impacto.ts (as faíscas e a marca), orbes.ts (as orbes de energia espectral que cada acerto solta e o agente absorve), luz.ts (o tiro carregado da Proteluz: a bola de luz e a explosão em área), granada.ts (a granada de luz: o voo pesado, o quique, o pavio), sons.ts (o Sino da pistola, o Ferro que
                           canta da escopeta, a corda de luz da besta, a recarga, a lamparina, onde a bala bate), numeros.ts
  enemies/<nome>/          um inimigo por pasta (mae/, glutao/, assombrado/, asa-sombria/, devora-almas/): IA, ataques, modelo, números; a Mãe já tem
                           modelo.ts (monta o modelo, a saia e o cabelo com molas), pose.ts (as molas da pose, do
                           laboratório), animacao.ts (parada, andar, passar pela porta), rosto.ts (as expressões, os
                           tiques e o brilho dos olhos), efeitos.ts (o rosto que escurece, as ondas do grito, a fase 4
                           preta com partículas), sons.ts (a voz dela: a cantiga, a caça, a de cada golpe e estado; e quando
                           cada som toca), ruidos.ts (o corpo e o Luto: passos, estalos, garras, bolhas), golpes.ts (os ataques e os movimentos do Luto), estados.ts
                           (grito, exausta, atordoada, cambaleio, enfraquecida, capturada), luto.ts (a poça, as ondas,
                           os respingos, o aviso) e numeros.ts; o Assombrado tem modelo.ts (o molde e as cópias que dividem
                           tudo), animacao.ts (o joão-bobo, os pulos, o ataque, o dano, estourar; a perna por IK) e numeros.ts;
                           a Asa sombria tem modelo.ts, animacao.ts (voar, planar, cuspir, desviar, o dano, estourar),
                           projetil.ts (a bola de matéria com o núcleo e o rastro, uma malha só para todas) e numeros.ts;
                           o Devora almas tem modelo.ts, animacao.ts (os modos: mergulhar, nadar, emergir, a marca, o salto,
                           exposto, engolindo, o cuspe, a investida, a chuva, a ninhada, atordoado, rastejando; as fases,
                           que são as 3 barras de vida, e arrancar; a curva no corpo), nado.ts (o rumo com transição:
                           acelera, freia, a curva com raio; a inteligência usa), efeitos.ts
                           (no chão: a mancha, os espinhos, a gosma, a marca de mordida, o aviso e o rasgo da investida, os
                           círculos e os tentáculos da chuva e das poças), tremor.ts (o que faz a tela tremer) e numeros.ts
                           (ESCALA: ele é 3 vezes o modelo)
  enemies/devora-espectros/ o Devora espectros (o jogo novo, docs/demonios.md): modelo.ts, animacao.ts (flutuar, o bote, a
                           mordida, cuspir uma Sombra ou uma Asa espectral, o tranco do tiro, fraco), ia.ts (caçar e escolher o golpe),
                           sons.ts (o fantasma: gemidos com ar, o brilho de vidro, o chiado, o estalo) e numeros.ts
  enemies/manto-espectral/ o Manto espectral (o jogo novo, docs/demonios.md: o chapéu em espiral, a capa, o manto em tiras, o corpo em gota, os braços longos de garra), no Ver
                           modelos e nas hordas: modelo.ts, animacao.ts (parado, andar, agarrar, o combo de socos, o golpe giratório, atordoado,
                           o tiro, fraco), ia.ts (caçar, escolher o golpe pela distância e pela vida, o acerto), tornado.ts (os anéis de luz do
                           golpe giratório, como o giro do Crash; uma malha só), sons.ts e numeros.ts
  enemies/asa-terror/      o Asa do terror (o jogo novo, docs/demonios.md: a Asa espectral maior: o capuz facetado com o pano em tiras, o corpo em bola, o bico e as
                           mandíbulas poligonais, dois pares de asas e três tentáculos), no Ver modelos e nas hordas: modelo.ts, animacao.ts (voar, o tiro carregado,
                           a rajada, o teletransporte, o tiro que leva, fraco), efeitos.ts (a bola de luz da carga, a bomba que gruda,
                           pisca e explode, os cubos e os anéis do teletransporte; duas malhas), ia.ts (longe do agente, a bomba, o teletransporte),
                           sons.ts e numeros.ts
  enemies/mestre/          o Mestre, do capítulo 2 (docs/cap2-sombra.md), só no Ver modelos por enquanto: modelo.ts (o manto e as
                           partes soltas nas molas), animacao.ts (levita: as pernas pendem, deita com a velocidade; a cabeça vira
                           de uma vez; a brisa e o arrasto no manto; o grito: o manto abre e a tela treme; a corrida, a mordida com o bico, cobrir-se
                           da luz e recuar), corvo.ts (o corvo gigante de
                           sombra que sai no grito, explode e solta 3 Gralhas), disfarce.ts (a entrada: um corvo pousado que cresce e
                           se revela), glitch.ts (o tiro passa por ele e ele falha: pula, estica, some, chia), fumaca.ts (a fumaça escura dentro do manto,
                           uma malha só), sons.ts (a respiração, o osso, o manto, o grito, o corvo) e numeros.ts
  enemies/gralha/          a Gralha, do capítulo 2, só no Ver modelos por enquanto: modelo.ts, animacao.ts (voar, planar, pousada, o
                           ataque: mergulho e bicada; o tiro e estourar), efeitos.ts (as penas que caem e o estouro em fumaça), ia.ts (perseguir: rodear o agente e mergulhar nele), sons.ts (as asas, o grasnado) e numeros.ts
  enemies/nuvens.ts        as nuvens de fumaça de pixel (uma malha só, viradas para a câmera no shader): a fumaça do Mestre e o
                           estouro da Gralha
  enemies/aura.ts          a aura vermelha do inimigo aprimorado (um sprite atrás do corpo, todos com o mesmo material)
  enemies/estouro.ts       o estouro dos Sombrios (os cubos de matéria e a mancha que seca), um estoque só para todos
  enemies/luta.ts          o que a inteligência dos Sombrios divide: o alvo (o agente), andar no mundo, virar, desviar dos
                           obstáculos (rumoLivre), separar o bando;
                           cada um pensa no ia.ts da pasta dele (o Assombrado, a Asa sombria, o Devora almas)
  enemies/depurar.ts       a vista de depuração da luta (só no npm run dev): F2 as barras de vida, F4 as caixas de acerto
  enemies/sons.ts          o que os sons dos Sombrios dividem: a voz de cada um no espaço, o som num ponto do chão, a bolha
                           e o respingo; os sons de cada um no sons.ts da pasta dele (o Lamento do Assombrado, o Morcego da
                           Asa sombria, o Abismo do Devora almas: ouvirX, depois de animarX, toca cada som no momento da animação)
  enemies/pastas.ts        achar as pastas de uma cópia de modelo pelo nome (avisa se faltar) e as mecha_ que balançam
  itens/                   (já existe) os itens que caem no chão (10/dez, no estilo do Resident Evil): Itens.tsx (a caixinha de cartuchos de
                           Demantino e o kit médico: caem dos inimigos, giram e acendem; no chão pega passando por cima, no alto com E;
                           a dois, o host decide o que cai: fase.itens) e numeros.ts (ITENS, e SOLTA: quem solta o quê)
  capture/                 (já existe) a captura pela lamparina (o jogo novo, docs/demonios.md): captura.ts (a força, o tiro, soltar,
                           romper; os números em CAPTURA) e sinal.ts (o ícone da lamparina e a barra de força em cima do fantasma)
  allies/                  Lara e Nicolas
  rede/                    o teste online e as demos a dois (docs/teste-online.md): conexao.ts (o PeerJS: criar e entrar com o código, o ping, a
                           queda), numeros.ts (o ritmo das mensagens, a queda, o deslizar), mensagens.ts (o que vai e volta: a pose, o tiro, a porta, o acerto, a ferida, o retrato do
                           mundo e os instantes das entidades) e Remoto.tsx (o outro jogador, movido pelas poses)
  hud/                     Hud.tsx + hud.css: o HUD conceito C (a vida e o fôlego, os kits, a arma, as barras do chefe); o jogo
                           conta a cada quadro (EstadoHud) e ele só muda o que mudou; a roda de armas (a rodinha do mouse); as legendas vêm depois
  input/                   acoes.ts: ações do jogador (teclado e mouse; depois controle e toque): o jogo lê ações, nunca teclas
  world/                   colisao.ts (paredes, portas, móveis, corrimão, chão, escadas, braço da câmera, a beirada do mapa sem chão, os bloqueios do roteiro), portas.ts (abrir e fechar
                           com E, o estado vivo das portas, onde fica a maçaneta); depois carregar por blocos
src/chapters/cap0/         (já existe) o capítulo 0: cenas/ (escritorio.ts, a cena 1; instalacao.ts, a cena 2, com o alarme; comum.ts, o
                           tempo das falas), sons.ts (os sons da instalação e das cenas) ectoplasma.tsx (a poça que escorre debaixo da porta de contenção) e pasta.tsx (a
                           pasta do Matheus na mesa do Victor: a capa e as folhas seguem os gestos dele)
src/chapters/cap1/         o roteiro do capítulo: qual mapa, gatilhos, cenas, chefe
src/chapters/demo-inimigos/ (já existe) o roteiro da Demo · Inimigos: Roteiro.tsx (as hordas fixas pelo fase.espectrais, o kit, recomeçar
                           ao cair, a tecla H de teste) e numeros.ts (as hordas, os tempos, onde surgem)
src/chapters/intro/        (já existe) o roteiro da Demo · Intro: Roteiro.tsx (as arenas, as ondas, o chefe, a tecla H de teste),
                           tornado.ts (fecha a arena), sons.ts (o ambiente do submundo, o vento do tornado), numeros.ts
```

O jogo vai para o **celular** depois: por isso a camada `input/` desde o início, e cuidado com o peso das cenas
(chamadas de desenho). O editor de mapas é só para PC.

## A stack

Vite 5 · React 18 · TypeScript 5 (strict) · three 0.169 · @react-three/fiber 8 · @react-three/drei 9 · peerjs 1.5.4 (só o teste online).
Versões fixas no `package.json`; não atualize sem pedir.

## Convenções de código

- O estado das configurações fica em `src/settings/settings.ts`; telas leem com `useSettings()`.
- Toda cena de jogo leva `<Iluminacao />` (`src/game/luz`): nada de luz ambiente solta na cena. O `<Canvas>` dela recebe
  `canvasDoNivel(nivel)` (a resolução e as sombras): o fiber repõe as duas a cada redesenho, não mexa nelas por dentro da cena. Os números de cada lugar ficam em
  `src/maps/ambientes.ts`; o que muda por nível de qualidade, em `src/render/qualidade.ts`. Tudo o que for de tela cheia
  mora numa passada só (`src/render/passeFinal.ts`): no celular o que pesa é preencher a tela.
- O mapa é dado puro (JSON, tipos em `src/maps/types.ts`). O editor muda o dado; a vista desenha a partir dele. Nada de estado escondido nos objetos 3D.
- Mudou o formato do mapa? Suba `FORMATO` (`src/maps/types.ts`) e escreva a conversão em `src/maps/formato.ts`. Nunca quebre um mapa salvo.
- Textura, objeto e ambientação são referenciados por **nome** no mapa (`"papel-verde"`, `"lampada-teto"`, `"corredor"`), nunca por caminho de arquivo.
- Comentários curtos explicando o porquê, em português, no estilo do laboratório.

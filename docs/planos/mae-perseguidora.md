# A Mãe perseguidora — plano de execução

> **Para quem executa:** use superpowers:subagent-driven-development ou superpowers:executing-plans, tarefa por tarefa.
> Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** a Mãe anda pela casa por uma grade de passos (escadas, móveis, portas abertas devagar) e caça guiada pelo
som e pela vibração, quase cega.

**Arquitetura:** a grade é montada uma vez do `Mundo` da colisão (`src/game/world/grade.ts`) e responde a duas perguntas:
o caminho (A*) e até onde um som chega (espalhar pela grade, com as portas fechadas abafando). Os barulhos entram numa
lista na fase (`src/game/world/barulho.ts`), que o cérebro da Mãe (`src/game/enemies/mae/ia.ts`) lê a cada quadro.
`Entidades.tsx` fica só montando, chamando o cérebro e cuidando da rede.

**Stack:** TypeScript 5 strict, three 0.169, @react-three/fiber 8. Sem dependência nova.

**Design:** `docs/mae-perseguidora.md` (aprovado em 10/dez). Leia antes; os números de lá valem.

## Restrições gerais

- Tudo em português: comentários, textos, docs. Comentários curtos explicando o porquê, no estilo do arquivo.
- O formato do mapa **não muda** (`FORMATO` fica como está).
- Desempenho: a grade é montada uma vez por mapa; o caminho é recalculado só quando o destino muda ou a cada 0,5 s; o
  som é espalhado uma vez por barulho, nunca a cada quadro.
- A dois, só o host pensa; o convidado copia (como hoje).
- Os números em `src/game/entidades/numeros.ts` (MAE e o bloco novo SOM).
- O projeto não tem testes automáticos: a conferência é `npm run typecheck`, `npm run build` e as provas no console
  (`window.provas`, no `npm run dev`, depois de recarregar a página). Não acrescente biblioteca de teste.
- Commits pequenos, em português; **só quando o desenvolvedor pedir** ("Faça o commit"). Os passos de commit abaixo
  marcam onde cabe um.

## O que revisar com atenção (os casos que nenhum passo testa)

1. **A Mãe no meio de uma porta que o agente fecha:** a porta não pode fechar em cima dela (ela trava dentro da parede).
   Teste: em `Testar.tsx`, `usarPorta` também recusa fechar com a Mãe no vão (tarefa 2).
2. **Destino fora da grade** (o agente em cima de um móvel, no vão de uma escada, numa célula não pisável): o caminho vai
   para a célula pisável mais perto, nunca devolve null em silêncio com ela parada (tarefa 1, `celulaPerto`).
3. **O mapa de uma sala só, sem portas** (`teste-mae`): a grade tem uma região, a patrulha sorteia pontos dentro dela
   (tarefa 5).
4. **Barulho em outro andar logo acima dela:** o som anda pelo caminho (pela escada), não atravessa o teto (tarefa 1,
   `espalharSom`).
5. **O agente caído e a Mãe em cima do ponto de volta:** ela some e reaparece longe antes de ele levantar (tarefa 5).

## Decisões tomadas na execução (10/dez)

- Os números do andar ficaram em `enemies/mae/numeros.ts` (NAVEGA), a pasta do modelo, e não em MAE.
- `abrirPorta` não recebe o mundo: quem libera a passagem é `animarPortas(v, dt, mundo)`, quando a folha passa da metade.
- `AgenteNaFase.ocupaPorta` (no lugar de `noVaoDeAlguem`): as entidades dizem se uma Mãe está no vão.
- Sem `rumoLivre` no andar: a grade já sabe dos móveis; o vaso grande (que não está na grade) ela contorna escorregando e,
  presa, refaz o caminho.
- O "chegou" compara com o ponto da grade do destino, com a altura (o destino em cima da escada parava ela no meio).
- A dois, o convidado vê a porta que a Mãe abriu abrir na velocidade normal (a mensagem de porta não leva o tempo).

---

### Tarefa 1: A grade de passos

**Arquivos:**
- Criar: `src/game/world/grade.ts`
- Mudar: `src/game/world/colisao.ts` (exportar `alturaNaEscada`)
- Mudar: `src/dev/provas.ts`, `src/dev/ganchos.ts` (a prova `provas.grade()`)

**Interfaces que produz:**
```ts
export interface No { x: number; z: number; h: number; level: number; porta: string | null; regiao: number }
export interface Grade { nos: No[]; viz: Int32Array[]; regioes: number[][]; /* + o índice por (level, ix, iz) */ }
export function montarGrade(m: Mundo, chunks: Chunk[], raio: number): Grade
export function celulaPerto(g: Grade, x: number, y: number, z: number): number      // -1 só se a grade está vazia
export function caminho(g: Grade, m: Mundo, de: number, para: number): number[] | null // índices de nós; null = não há
export function espalharSom(g: Grade, m: Mundo, de: number, alcance: number, vibracao: boolean): Map<number, number> // nó -> alcance que sobrou
```

- [x] **Passo 1: exportar `alturaNaEscada`** de `colisao.ts` (só acrescentar `export`).
- [x] **Passo 2: `montarGrade`.** Célula de 0,5 m (`GRADE.celula` num `const` no topo do arquivo). Os limites vêm dos
  blocos (`cx`, `cz` × 16 m). Para cada andar L e cada célula: um nó de chão se `L === 0` ou o piso `L_x_z` existe, com
  `h = L * LEVEL_H`; e um nó de escada para cada célula dentro de uma escada do andar L, com `h = alturaNaEscada(...)`.
  O nó é pisável se `empurrar(m, ponto, h, raio)` não mexe o ponto (> 0,02 m) com **todas as portas tratadas como
  abertas** e `temChao`. A célula no vão de uma porta (`noVao`) guarda `porta = id`; porta com `estado === 'trancada'`
  ou `door === 'rachada'` fechada não deixa pisar. Dois nós vizinhos (8 direções) se ligam se `|Δh| <= PASSO` e o ponto
  do meio também é pisável; a diagonal só com as duas laterais livres.
  Depois, as regiões: busca em largura que **não atravessa nó com porta** (cada região é um cômodo); nós de porta ficam
  com `regiao = -1`.
- [x] **Passo 3: `celulaPerto`** procura o nó do andar de `y` (`andarDe`) na célula de (x, z) e, se não houver, em anéis
  crescentes até 3 m; depois disso, o mais perto de todos.
- [x] **Passo 4: `caminho`** — A* com custo = a distância, mais `GRADE.custoPorta` (1,5) em nó de porta fechada agora
  (`!m.abertas.has(porta)`); heurística = distância em linha reta (com a altura).
- [x] **Passo 5: `espalharSom`** — Dijkstra a partir de `de` até gastar `alcance`; ao passar por um nó de porta fechada,
  o que sobra cai pela metade (`SOM.porta`, 0,5); com `vibracao`, a porta fechada para a propagação.
- [x] **Passo 6: `provas.grade()`** — no Testar, devolve `{ nos, regioes, ms }` (o tempo de montar) e, com
  `provas.grade(true)`, desenha os nós no chão (pontos verdes; porta amarela; escada azul) numa malha só, para ver;
  `provas.grade(false)` apaga. A grade montada fica em `ganchos.grade`.
- [x] **Passo 7: conferir.** `npm run typecheck` sem erros. No `npm run dev`, a mansão (`mansao-cap1`) no Testar:
  `provas.grade()` dá alguns milhares de nós e algumas dezenas de regiões em < 100 ms; `provas.grade(true)` mostra as
  duas escadas ligadas aos dois andares e nada pisável dentro de paredes ou móveis.
- [x] **Passo 8: commit** — "Mãe perseguidora: a grade de passos".

### Tarefa 2: As portas que abrem devagar

**Arquivos:**
- Mudar: `src/game/world/portas.ts`
- Mudar: `src/game/Testar.tsx` (passar `portas` para `<Entidades>`; não fechar a porta com a Mãe no vão)
- Mudar: `src/game/entidades/Entidades.tsx` (receber `portas: PortasVivas`)

**Interfaces que produz:**
```ts
// PortaViva ganha: tempo?: number  (s para abrir; sem ele, PORTA.tempo)
export function abrirPorta(m: Mundo, v: PortasVivas, o: Opening, x: number, z: number, tempo?: number): boolean // false = trancada
// Entidades ganha a prop portas e expõe para o Testar: noVaoDeAlguem(o: Opening): boolean (alguma Mãe no vão)
```

- [x] **Passo 1:** `abrirPorta` abre para longe de (x, z), como `usarPorta`, com o `tempo` dado (a Mãe:
  `MAE.portaAbre`, 2,2 s). `animarPortas` usa `p.tempo ?? PORTA.tempo`; a porta que fecha volta ao tempo normal.
  **A colisão da porta só libera quando a folha passou da metade** (`ang > 0,5`): hoje ela libera na hora, e com 2,2 s a
  Mãe atravessaria a folha.
- [x] **Passo 2:** em `Testar.tsx`, o E não fecha a porta se uma Mãe estiver no vão dela (o caso 1 da revisão).
- [x] **Passo 3: conferir** `npm run typecheck`; no Testar, o agente abre e fecha portas como antes.

### Tarefa 3: Andar pela casa (a primeira versão para o desenvolvedor testar)

**Arquivos:**
- Criar: `src/game/enemies/mae/navegar.ts`
- Mudar: `src/game/entidades/Entidades.tsx` (montar a grade; trocar o andar em linha reta da caça e da volta pelo
  `navegar`; a altura pelo chão)
- Mudar: `src/game/entidades/numeros.ts` (MAE)
- Mudar: `src/dev/provas.ts` (`provas.levarMae(x, z, andar?)`)

**Interfaces que produz:**
```ts
export interface Rota { destino: THREE.Vector3; nos: number[]; i: number; refaz: number; porta: { id: string; t: number } | null }
export const novaRota = (): Rota
/** Anda um quadro na direção do destino pela grade. Devolve 'andando' | 'porta' (parada abrindo) | 'chegou' | 'sem-caminho'
 *  e o quanto ela está passando pela porta (0..1, para o animarMae). */
export function navegar(r: THREE.Object3D, rota: Rota, g: Grade, m: Mundo, portas: PortasVivas, vel: number, dt: number): { como: string; porta: number }
```

- [x] **Passo 1:** em `numeros.ts`, MAE ganha `patrulha: 0.95, vai: 1.8, caca: 2.8, portaAbre: 2.2, refaz: 0.5, chegou: 0.6`
  e perde `anda` (vira `caca`) e `volta`.
- [x] **Passo 2: `navegar`.** Refaz o caminho quando o destino mudou de célula ou `refaz` acabou. Alisa: mira no nó mais
  adiante do caminho cujo trecho reto está livre (testando com `empurrar` em 3 pontos, como `livre` em `luta.ts`),
  sem pular nó de porta. Gira (`girarPara`, MAE.vira) e anda (`andarNoMundo` com `y` = a altura dela), passando o resultado
  por `rumoLivre` só quando o próximo nó está a menos de 2 m (o desvio do que a grade não sabe). Chegando a 0,8 m de um
  nó de porta fechada: para, vira para a porta, chama `abrirPorta(..., MAE.portaAbre)` e espera a folha passar de 0,5.
  A passagem pela porta (`porta`) sobe de 0 a 1 perto do vão e desce depois dele.
- [x] **Passo 3: em `Entidades.tsx`:** `montarGrade` no `useMemo` das listas (com `MAE.raio`); cada Mãe ganha `rota`;
  na caça e na volta, `navegar` no lugar de `girarPara` + `andarNoMundo`; `animarMae` recebe `porta`; a altura passa a
  ser `chaoEm(mundo, x, z, y + 0.3) + s.y` em vez de `casa.y + s.y`; `andarNoMundo` dos golpes também recebe o `y`.
- [x] **Passo 4: `provas.levarMae(x, z, andar = 0)`:** a primeira Mãe para de pensar e vai até lá pela grade (as outras
  continuam); `provas.levarMae(null)` devolve ela ao cérebro.
- [x] **Passo 5: conferir.** `npm run build` sem erros. Na mansão: `provas.grade(true)`; pôr a Mãe no térreo e
  `provas.levarMae(...)` para um quarto do andar de cima atrás de duas portas fechadas: ela desvia dos móveis, para em
  cada porta, abre devagar, abaixa para passar e sobe a escada sem flutuar nem afundar. Fotos com `provas.fotos`.
- [x] **Passo 6:** marcar no `docs/mae-perseguidora.md` "feito: andar pela casa"; aplicar as três mudanças da história
  em `docs/design/historia.md` (o Henrique e a lareira, contado e nunca mostrado; a cegueira pelas lágrimas; ela morre
  no incêndio; sai "morta, voltou a enxergar"); **parar aqui e passar ao desenvolvedor o que testar.**
- [x] **Passo 7: commit** (quando ele pedir) — "Mãe perseguidora: andar pela casa".

### Tarefa 4: Os barulhos

**Arquivos:**
- Criar: `src/game/world/barulho.ts`
- Mudar: `src/game/Testar.tsx` (`AgenteNaFase.barulhos`; o tiro; o agente abrir e fechar porta; `correndo` no jogador)
- Mudar: `src/game/entidades/foco.ts` (`Jogador.correndo?: () => boolean`)
- Mudar: `src/game/rede/Remoto.tsx` (o tiro do outro faz barulho no host; `correndo` = `pose.cor > 0.5`)
- Mudar: `src/game/entidades/Quebraveis.tsx`, `Entulhos.tsx`, `Rachadas.tsx` (o barulho ao quebrar, em `quebrar`)
- Mudar: `src/game/entidades/numeros.ts` (SOM)

**Interfaces que produz:**
```ts
export type TipoBarulho = 'pistola' | 'escopeta' | 'besta' | 'vaso' | 'entulho' | 'rachada' | 'porta'
export interface Barulho { x: number; y: number; z: number; alcance: number }
export function fazerBarulho(fase: AgenteNaFase, p: { x: number; y: number; z: number }, tipo: TipoBarulho): void
// AgenteNaFase ganha: barulhos: Barulho[]  (quem faz empurra; Entidades esvazia a cada quadro, no host e no convidado)
```

- [ ] **Passo 1:** em `numeros.ts`, `SOM = { pistola: 18, escopeta: 25, besta: 10, vaso: 14, entulho: 16, rachada: 16, porta: 5, correr: 6, porta_abafa: 0.5 }`
  (m de caminho; o comentário explica cada um, como o resto do arquivo). Os caixotes usam `vaso`.
- [ ] **Passo 2:** `fazerBarulho` empurra `{ ...p, alcance: SOM[tipo] }` em `fase.barulhos`; chamar nos pontos acima. A
  corrida **não** passa por aqui: o cérebro lê `jogador.correndo()` (tarefa 5). Não precisa de mensagem nova na rede: a
  pose já leva `cor`, e o tiro do convidado já chega ao host.
- [ ] **Passo 3: conferir** `npm run typecheck`; no Testar, `provas.fase().barulhos` mostra o barulho depois de um tiro
  e de quebrar um vaso (antes de a Mãe esvaziar: conferir sem Mãe no mapa).

### Tarefa 5: O cérebro: os sentidos e o comportamento

**Arquivos:**
- Criar: `src/game/enemies/mae/ia.ts`
- Mudar: `src/game/entidades/Entidades.tsx` (o bloco "as Mães" de `pensar` vira uma chamada a `pensarMae`; o estado `espera`
  e `volta` saem; o retrato da rede leva os estados novos)
- Mudar: `src/game/Testar.tsx` (`AgenteNaFase.voltas: number`, somado onde chama `aoVoltar`)
- Mudar: `src/game/entidades/numeros.ts` (MAE e VISTA)
- Mudar: `src/dev/provas.ts`, `src/dev/ganchos.ts` (`provas.maeIA()`)

**Interfaces que produz:**
```ts
export type EstadoMaeIA = 'patrulha' | 'escuta' | 'vai' | 'procura' | 'grito' | 'caca'
export interface CerebroMae { estado: EstadoMaeIA; t: number; ouvido: THREE.Vector3 | null; contato: boolean; semSentir: number; visitadas: Map<number, number>; voltas: number }
export const novoCerebro = (): CerebroMae
/** Um quadro: lê os barulhos e os jogadores, escolhe o estado, chama navegar e os golpes. Devolve se está caçando (a música). */
export function pensarMae(M: MaeViva, c: ContextoMae, dt: number): boolean
// ContextoMae: { fase, grade, portas, barulhos: Barulho[], golpe: (nome) => void, cortar: () => void } (MaeViva passa a ser exportada de Entidades ou movida para ia.ts)
```

- [ ] **Passo 1:** MAE ganha `vista: 3.5, vibracao: 6, escuta: 1, procura: [5, 8], pontosProcura: 3, perdeContato: 3, pausaPatrulha: [2, 5], longeDaVolta: 15`
  (s ou m, comentados); `VISTA.mae` sai (a visão é `MAE.vista`).
- [ ] **Passo 2: os sentidos.** `sente(j)`: a até `MAE.vista` sem parede no meio (o `ve` de hoje, sem olhar a direção),
  ou `j.correndo?.()` com o nó dela dentro de `espalharSom(nó do jogador, MAE.vibracao, true)` — esse espalhar é feito
  no máximo a cada 0,25 s por jogador. `ouviu`: para cada barulho da lista, `espalharSom(nó do barulho, alcance, false)`
  alcança o nó dela.
- [ ] **Passo 3: os estados**, como a tabela do design: patrulha (sorteia uma região pela mais antiga em `visitadas`,
  um nó dela ao acaso, anda a `MAE.patrulha`, pausa `pausaPatrulha`); escuta (para, a cabeça vira para o som, `escuta` s);
  vai (navega até `ouvido` a `MAE.vai`, um barulho novo troca o destino); procura (`pontosProcura` nós a até 3 m,
  por `procura` s); grito (o golpe 'grito' só na primeira caça desde a patrulha; depois vai direto à caça); caça (com
  contato, o destino é o jogador agora; sem contato, `ouvido` = o último ponto sentido e, depois de `perdeContato` s,
  vai). A escolha do golpe da caça é a de hoje (sequência, aproximar, carga), com `vendo` = `sente`. Levar tiro: `ouvido`
  = onde o atirador está, e caça. Atordoada: como hoje.
- [ ] **Passo 4: a volta do agente.** Quando `fase.voltas` mudou: a Mãe vai para um nó de outra região a mais de
  `longeDaVolta` m do agente e fora da vista dele (a mais longe se nenhuma servir), entra em patrulha.
- [ ] **Passo 5: a dois.** O foco continua escolhendo entre os jogadores que ela sente; a porta que ela abre manda
  `{ t: 'porta', ... }` (o host); o retrato manda o estado novo (o convidado copia e anima como hoje).
- [ ] **Passo 6: `provas.maeIA()`** devolve, por Mãe: o estado, o destino, o último barulho ouvido, se tem contato e há
  quanto tempo sem sentir. O `provas.foco()` continua funcionando.
- [ ] **Passo 7: conferir.** `npm run build` sem erros. Na mansão, o roteiro do design: atirar no outro andar → ela sobe
  e abre as portas até lá; correr com a porta fechada → não ouve; atirar com a porta fechada → ouve; andar devagar a 5 m
  → não nota; correr perto → caça; despistar pelo anel das escadas → procura e volta a patrulhar; cair → ela reaparece
  longe. E o `teste-mae` (uma sala só) patrulha sem travar.

### Tarefa 6: Revisão e docs

**Arquivos:** `docs/mae-perseguidora.md`, `docs/lancamento.md` (etapa 5: o que ficou feito), `docs/jogo.md` (o barulho
do piso: só a corrida; a Mãe quase cega), `CLAUDE.md` (a estrutura: `world/grade.ts`, `world/barulho.ts`,
`enemies/mae/ia.ts` e `navegar.ts`; as provas novas), o cabeçalho de `Entidades.tsx` (a descrição da Mãe).

- [ ] **Passo 1:** atualizar os docs acima; tirar o que ficou sem uso (o estado `espera`/`volta`, `VISTA.mae`, `MAE.anda`/`volta`).
- [ ] **Passo 2:** `npm run build`; rodar `/desempenho` na mansão (a grade e o som não podem aparecer no tempo por quadro).
- [ ] **Passo 3:** dizer ao desenvolvedor em poucas linhas o que testar; commit quando ele pedir — "Mãe perseguidora: a caça pelo som".

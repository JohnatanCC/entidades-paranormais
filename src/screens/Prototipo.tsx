// O protótipo visual (Modo desenvolvedor, 11/dez): o cemitério do capítulo 2 à noite, com a técnica de luz e de chão do
// small-magic, para ver como ficaria no CROS e quanto custa. Fora do jogo: não lê mapa nem muda nada dele. As etapas:
// 1 a luz pintada, a névoa e o chão por tipos; 2 as sombras da lua e os níveis; 3 a grama; 4 um modelo de perto.
// No painel, a névoa (11/dez): o clima (a noite clara ou a densa, no clima do Silent Hill) e as três camadas, para ver o
// que cada uma soma e quanto custa.
// Os elementos do cemitério são modelos do Blockbench (modelos/cemiterio/), feitos por um gerador para repintar à mão.
// O Matheus é o do Testar do criador de mapas, com tudo (dev/prototipo/Passeio.tsx); por cima, o HUD e as dicas do teste.
// O botão Medir passa por vistas fixas e pelas combinações da névoa e dá a tabela (dev/prototipo/Medicao.tsx): é o
// teste do celular, que começa com a câmera solta (o toque gira e aproxima; o Matheus pede teclado).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { Go } from '../App'
import { aplicarNevoa, DIA, DIR_LUA, NEVOAS, novoAr, type Camadas, type Nevoa } from '../dev/prototipo/ar'
import { montarNevoa } from '../dev/prototipo/nevoa'
import { Passeio, type Tela } from '../dev/prototipo/Passeio'
import { Hud, type EstadoHud } from '../game/hud/Hud'
import { ControlesToque } from '../game/input/ControlesToque'
import { ehToque } from '../game/input/acoes'
import { Medicao, type Resultado } from '../dev/prototipo/Medicao'
import { altura, animarLampadas, montarCemiterio, piso } from '../dev/prototipo/cemiterio'
import { carregarLowpoly, nomesLowpoly } from '../dev/prototipo/lowpoly'
import { montarGrama } from '../dev/prototipo/grama'
import { montarGalhos } from '../dev/prototipo/galhos'
import { montarCorvos } from '../dev/prototipo/corvos'
import { assarSombra, LADO_SOMBRA } from '../dev/prototipo/sombra'
import { descartarCeuProto, novoCeuProto } from '../dev/prototipo/ceu'
import { Desempenho } from '../game/Desempenho'
import { RelatorioDesempenho } from '../game/RelatorioDesempenho'
import { GanchosDaTela } from '../dev/GanchosDaTela'
import { canvasDoNivel, NIVEIS, nivelAtual, useDefinicao, type Qualidade } from '../render/qualidade'
import { setSettings, useSettings } from '../settings/settings'

type Medir = { onPasso: (t: string) => void; onFim: (r: Resultado[], info: string) => void }

type Estilo = 'blocos' | 'lowpoly'

function Cena({ nevoa, camadas, nuvens, tela, medir, estilo, dia, igreja, gralhas, floresta }: { nevoa: Nevoa; camadas: Camadas; nuvens: number; tela: Tela | null; medir: Medir | null; estilo: Estilo; dia: boolean; igreja: boolean; gralhas: boolean; floresta: boolean }) {
  const gl = useThree((s) => s.gl)
  const { ar, cemiterio, grama, galhos, corvos, ceu, lua, ares, sombra } = useMemo(() => {
    const ar = novoAr()
    const ceu = novoCeuProto(ar.u.uVento.value as THREE.Vector2) // o céu do protótipo: a lua com volume, o halo, as nuvens (dev/prototipo/ceu.ts)
    // a lua: a única luz do three.js na cena, branca e com força π (os materiais pintados não usam: a sombra é a de sombra.ts)
    const lua = new THREE.DirectionalLight('#ffffff', Math.PI)
    lua.position.copy(DIR_LUA).multiplyScalar(80)
    const cemiterio = montarCemiterio(ar, estilo), grama = montarGrama(ar, cemiterio.ehGrama, altura)
    ar.grama = grama.malha
    // os raminhos que balançam nos pinheiros e nas sebes: só nos do Blender (os andares da copa são os dele)
    const galhos = estilo === 'lowpoly' ? montarGalhos(ar, cemiterio.pinheiros, cemiterio.sebes) : null
    // os corvos pousados e os do céu (dev/prototipo/corvos.ts): o modelo é o do Blender
    const corvos = estilo === 'lowpoly' ? montarCorvos(ar, cemiterio, piso) : null
    // a sombra da lua, tirada uma vez (dev/prototipo/sombra.ts): o cemitério não se mexe
    const sombra = assarSombra(gl, ar, cemiterio.grupo, DIR_LUA, nivelAtual() === 'baixo' ? LADO_SOMBRA.baixo : LADO_SOMBRA.outros)
    return { ar, cemiterio, grama, galhos, corvos, ceu, lua, ares: montarNevoa(ar), sombra }
  }, [estilo, gl])
  useEffect(() => () => { cemiterio.descartar(); grama.descartar(); galhos?.descartar(); corvos?.descartar(); ares.descartar(); sombra.descartar(); descartarCeuProto(ceu); (ar.u.tRuido.value as THREE.Texture).dispose() }, [ar, cemiterio, grama, galhos, corvos, ares, ceu, sombra])
  // o clima e as camadas: o horizonte do céu acompanha a cor da névoa
  useEffect(() => {
    aplicarNevoa(ar, nevoa, camadas, dia)
    ceu.horizonte.copy(dia ? DIA.nevoa : NEVOAS[nevoa].nevoa); ceu.zenite.set(dia ? DIA.zenite : '#030817')
    ceu.u.uEstrelas.value = dia ? 0 : 1; ceu.u.uForcaLua.value = dia ? 0 : 1.6 // de dia, sem estrelas e sem o disco da lua
  }, [ar, ceu, nevoa, camadas, dia])
  useEffect(() => { ceu.u.uNuvens.value = nuvens }, [ceu, nuvens])
  // o teste do celular (13/dez): esconder a igreja (o bloco dela: a igreja e o que ficou junto, os bancos, a cerca viva; e os
  // vitrais) para ver o quanto ela pesa; a colisão fica
  useEffect(() => {
    for (const o of cemiterio.grupo.children) if (o.name.startsWith('bloco 0,0,') || o.name.startsWith('vitral')) o.visible = igreja
  }, [cemiterio, igreja])
  // e a floresta de planos (floresta.ts): o recorte de cada pixel pesa na placa do celular
  useEffect(() => { const f = cemiterio.grupo.getObjectByName('floresta'); if (f) f.visible = floresta }, [cemiterio, floresta])
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime
    corvos?.passo(dt)
    ar.u.uT.value = t; ceu.u.uT.value = t
    animarLampadas(ar, t)
    grama.atualizar(s.camera.position) // refaz a grade só quando a câmera anda 2 m
  })
  return (
    <>
      <primitive object={lua} />
      <primitive object={cemiterio.grupo} />
      <primitive object={ceu.malha} />
      <primitive object={ares.grupo} />
      <primitive object={grama.malha} />
      {galhos && <primitive object={galhos.malha} />}
      {corvos && <primitive object={corvos.grupo} />}
      {medir && <Medicao ar={ar} nevoa={nevoa} camadas={camadas} onPasso={medir.onPasso} onFim={medir.onFim} />}
      {tela && <Passeio key={gralhas ? 'com' : 'sem'} gralhas={gralhas} ar={ar} caixas={cemiterio.caixas} terreno={piso} corvos={corvos} pular={[cemiterio.grupo, ceu.malha, ares.grupo, lua, grama.malha, ...(galhos ? [galhos.malha] : []), ...(corvos ? [corvos.grupo] : [])]} tela={tela} />}
    </>
  )
}

export function Prototipo({ go }: { go: Go }) {
  const definicao = useDefinicao()
  const qualidade = useSettings().qualidade
  const [medida, setMedida] = useState('')
  const [nevoa, setNevoa] = useState<Nevoa>('noite') // o padrão (12/dez, a pedido): a noite clara
  const [dia, setDia] = useState(false) // de dia (13/dez): para ver as sombras
  const [nuvens, setNuvens] = useState(0.6) // quanto do céu as nuvens cobrem (0..1)
  // os objetos: os do Blockbench ou os low poly do Blender (o teste do estilo, dev/prototipo/lowpoly.ts); carrega antes de trocar
  // o padrão (12/dez, a pedido): os objetos do Blender; a cena espera os arquivos deles carregarem
  const [estilo, setEstilo] = useState<Estilo>('lowpoly')
  const [carregado, setCarregado] = useState(false)
  useEffect(() => { let vivo = true; carregarLowpoly().then(() => vivo && setCarregado(true)); return () => { vivo = false } }, [])
  const trocarEstilo = (e: Estilo) => { if (e === 'blocos') setEstilo(e); else carregarLowpoly().then(() => setEstilo(e)) }
  // o Matheus andando (a câmera do jogo) ou a câmera solta, de longe; no toque, andando ocupa a tela inteira, com os
  // controles na tela (a pausa volta para a câmera solta e o painel)
  const [andar, setAndar] = useState(true), toque = ehToque()
  const [medindo, setMedindo] = useState(false)
  const [passo, setPasso] = useState('')
  const [tabela, setTabela] = useState<{ r: Resultado[]; info: string } | null>(null)
  const medir = useMemo<Medir>(() => ({ onPasso: setPasso, onFim: (r, info) => { setTabela({ r, info }); setMedindo(false); setPasso('') } }), [])
  const comecarMedir = () => { setAndar(false); setTabela(null); setMedindo(true) }
  // o teste do celular: a igreja, as Gralhas e a floresta, de ligar e desligar (trocar as Gralhas recomeça o passeio no portão)
  const [igreja, setIgreja] = useState(true), [gralhas, setGralhas] = useState(true), [floresta, setFloresta] = useState(true)
  const [camadas, setCamadas] = useState<Camadas>({ bancos: true, halo: true, planos: true, chao: true, grama: true })
  // o teste do criador de mapas: o mouse travado, a dica, a mira, o escuro da queda e o HUD
  const [travado, setTravado] = useState(false)
  const [dica, setDica] = useState<string | null>(null)
  const [mirando, setMirando] = useState(false)
  const [escuro, setEscuro] = useState(0)
  const hud = useRef<((e: EstadoHud) => void) | null>(null)
  const hudToque = useRef<((e: EstadoHud) => void) | null>(null)
  const onHud = useCallback((e: EstadoHud) => { hud.current?.(e); hudToque.current?.(e) }, [])
  const sair = useCallback(() => { setAndar(false); setTravado(false); setDica(null); setMirando(false); setEscuro(0) }, [])
  const tela = useMemo<Tela>(() => ({ onTravado: setTravado, onDica: setDica, onMira: setMirando, onEscuro: setEscuro, onHud, onSair: sair }), [onHud, sair])
  const marca = (k: keyof Camadas, nome: string) => (
    <label><input type="checkbox" checked={camadas[k]} onChange={(ev) => setCamadas({ ...camadas, [k]: ev.target.checked })} /> {nome}</label>
  )
  return (
    <div className={toque && andar ? 'vermodelo prototipo-tela cheia' : 'vermodelo prototipo-tela'}>
      <header className="topo">
        <span className="titulo">Protótipo visual</span>
        <span className="nome">O cemitério à noite · a luz e o chão do small-magic no CROS (os modelos: modelos/cemiterio/)</span>
        <span className="espaco" />
        <button className="bt" onClick={() => go('dev')}>Voltar</button>
      </header>
      <div className="vista prototipo">
        <Canvas camera={{ position: [0, 9, 50], fov: 50, near: 0.1, far: 400 }} {...canvasDoNivel(definicao)}>
          {(estilo === 'blocos' || carregado) && <Cena nevoa={nevoa} camadas={camadas} nuvens={nuvens} tela={andar && !medindo ? tela : null} medir={medindo ? medir : null} estilo={estilo} dia={dia} igreja={igreja} gralhas={gralhas} floresta={floresta} />}
          <Desempenho onTexto={setMedida} />
          {!andar && <GanchosDaTela />}
          {!andar && !medindo && <OrbitControls makeDefault target={[0, 1, -8]} maxPolarAngle={1.5} minDistance={2} maxDistance={80} />}
        </Canvas>
        {andar && dica && <div className="dica-teste">{dica}</div>}
        {andar && mirando && <div className="mira-ponto" />}
        {andar && <div className={escuro >= 1 ? 'escuro-teste ligado' : 'escuro-teste'} style={{ opacity: escuro }} />}
        {andar && <Hud painel={hud} />}
        {andar && toque && <ControlesToque painel={hudToque} usar={!!dica} />}
        {andar && toque && <pre className="fps-toque">{medida}</pre>}
        <div className="ajuda">{andar
          ? (travado
            ? 'WASD anda · Shift corre · Espaço esquiva · Q troca a arma · rodinha: a roda de armas · R recarrega · direito mira, esquerdo atira · C a lamparina · X defende (a Proteluz) · V ombro ou primeira pessoa · J dano, F kit, K cai, L a Lara · Esc sai'
            : 'Clique na vista para jogar (as teclas do Testar do criador de mapas) · Esc volta para a câmera solta')
          : 'Botão esquerdo gira · direito move · rodinha aproxima · F3 o detalhe'}</div>
      </div>
      <aside className="painel">
        <section>
          <b>Qualidade</b>
          <select className="escolha" value={qualidade} onChange={(ev) => setSettings({ qualidade: ev.target.value as Qualidade })}>
            <option value="auto">Automático</option>
            {Object.entries(NIVEIS).map(([k, n]) => <option key={k} value={k}>{n.nome}</option>)}
          </select>
        </section>
        <section>
          <b>Os objetos</b>
          <select className="escolha" value={estilo} onChange={(ev) => trocarEstilo(ev.target.value as Estilo)}>
            <option value="blocos">Blocos (Blockbench)</option>
            <option value="lowpoly" disabled={!nomesLowpoly().length}>Low poly (Blender): {nomesLowpoly().length} objetos</option>
          </select>
        </section>
        <section>
          <b>A câmera</b>
          <button className="bt" onClick={() => setAndar(!andar)}>{andar ? 'Ver de longe' : 'Andar com o Matheus'}</button>
        </section>
        <section>
          <b>A névoa</b>
          <button className="bt" onClick={() => setDia(!dia)}>{dia ? 'Ver de noite' : 'Ver de dia'}</button>
          <select className="escolha" value={nevoa} onChange={(ev) => setNevoa(ev.target.value as Nevoa)}>
            {Object.entries(NEVOAS).map(([k, n]) => <option key={k} value={k}>{n.nome}</option>)}
          </select>
          {marca('bancos', 'os bancos que andam')}
          {marca('halo', 'o halo das lâmpadas')}
          {marca('planos', 'os planos perto da câmera')}
          {marca('chao', 'a névoa no chão')}
          {marca('grama', 'a grama')}
          <label><input type="checkbox" checked={igreja} onChange={(ev) => setIgreja(ev.target.checked)} /> a igreja</label>
          <label><input type="checkbox" checked={gralhas} onChange={(ev) => setGralhas(ev.target.checked)} /> as Gralhas (recomeça no portão)</label>
          <label><input type="checkbox" checked={floresta} onChange={(ev) => setFloresta(ev.target.checked)} /> a floresta</label>
          <label>as nuvens <input type="range" min={0} max={1} step={0.05} value={nuvens} onChange={(ev) => setNuvens(Number(ev.target.value))} /></label>
        </section>
        <section>
          <b>Desempenho</b>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{medida}</pre>
          <button className="bt" disabled={medindo} onClick={comecarMedir}>{medindo ? 'Medindo…' : 'Medir (30 s)'}</button>
          {passo && <span>{passo}</span>}
          <RelatorioDesempenho />
          {tabela && <>
            <span>{NIVEIS[nivelAtual()].nome} · {nevoa === 'densa' ? 'névoa densa' : 'noite clara'} · {tabela.info}</span>
            <table className="medicao">
              <thead><tr><th>vista</th><th>camadas</th><th>média</th><th>pior</th></tr></thead>
              <tbody>{tabela.r.map((x) => <tr key={x.vista + x.variante}><td>{x.vista}</td><td>{x.variante}</td><td>{Math.round(x.media)}</td><td>{Math.round(x.pior)}</td></tr>)}</tbody>
            </table>
          </>}
        </section>
        <section>
          <b>As etapas</b>
          <span>1 · a luz pintada, a névoa e o chão ✓</span>
          <span>2 · as sombras da lua e os níveis</span>
          <span>3 · o relevo e a grama em volta da câmera ✓</span>
          <span>4 · um modelo de perto</span>
        </section>
      </aside>
    </div>
  )
}

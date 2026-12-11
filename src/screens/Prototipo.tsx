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
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { Go } from '../App'
import { aplicarNevoa, DIR_LUA, NEVOAS, novoAr, type Camadas, type Nevoa } from '../dev/prototipo/ar'
import { montarNevoa } from '../dev/prototipo/nevoa'
import { Passeio, type Tela } from '../dev/prototipo/Passeio'
import { Hud, type EstadoHud } from '../game/hud/Hud'
import { Medicao, type Resultado } from '../dev/prototipo/Medicao'
import { altura, animarLampadas, montarCemiterio } from '../dev/prototipo/cemiterio'
import { montarGrama } from '../dev/prototipo/grama'
import { descartarCeuProto, novoCeuProto } from '../dev/prototipo/ceu'
import { Desempenho } from '../game/Desempenho'
import { GanchosDaTela } from '../dev/GanchosDaTela'
import { canvasDoNivel, NIVEIS, nivelAtual, useDefinicao, type Qualidade } from '../render/qualidade'
import { setSettings, useSettings } from '../settings/settings'

type Medir = { onPasso: (t: string) => void; onFim: (r: Resultado[], info: string) => void }

function Cena({ nevoa, camadas, nuvens, tela, medir }: { nevoa: Nevoa; camadas: Camadas; nuvens: number; tela: Tela | null; medir: Medir | null }) {
  const { ar, cemiterio, grama, ceu, lua, ares } = useMemo(() => {
    const ar = novoAr()
    const ceu = novoCeuProto(ar.u.uVento.value as THREE.Vector2) // o céu do protótipo: a lua com volume, o halo, as nuvens (dev/prototipo/ceu.ts)
    ceu.zenite.set('#030817')
    // a lua: a única luz do three.js na cena, branca e com força π (ar.ts: o que ela dá é a sombra, de 0 a 1)
    const lua = new THREE.DirectionalLight('#ffffff', Math.PI)
    lua.position.copy(DIR_LUA).multiplyScalar(80)
    const cemiterio = montarCemiterio(ar), grama = montarGrama(ar, cemiterio.ehGrama, altura)
    ar.grama = grama.malha
    return { ar, cemiterio, grama, ceu, lua, ares: montarNevoa(ar) }
  }, [])
  useEffect(() => () => { cemiterio.descartar(); grama.descartar(); ares.descartar(); descartarCeuProto(ceu); (ar.u.tRuido.value as THREE.Texture).dispose() }, [ar, cemiterio, grama, ares, ceu])
  // o clima e as camadas: o horizonte do céu acompanha a cor da névoa
  useEffect(() => { aplicarNevoa(ar, nevoa, camadas); ceu.horizonte.copy(NEVOAS[nevoa].nevoa) }, [ar, ceu, nevoa, camadas])
  useEffect(() => { ceu.u.uNuvens.value = nuvens }, [ceu, nuvens])
  useFrame((s) => {
    const t = s.clock.elapsedTime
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
      {medir && <Medicao ar={ar} nevoa={nevoa} camadas={camadas} onPasso={medir.onPasso} onFim={medir.onFim} />}
      {tela && <Passeio ar={ar} caixas={cemiterio.caixas} terreno={altura} pular={[cemiterio.grupo, ceu.malha, ares.grupo, lua, grama.malha]} tela={tela} />}
    </>
  )
}

export function Prototipo({ go }: { go: Go }) {
  const definicao = useDefinicao()
  const qualidade = useSettings().qualidade
  const [medida, setMedida] = useState('')
  const [nevoa, setNevoa] = useState<Nevoa>('densa')
  const [nuvens, setNuvens] = useState(0.6) // quanto do céu as nuvens cobrem (0..1)
  // o Matheus andando (a câmera do jogo) ou a câmera solta, de longe; no celular começa solta (o Matheus pede teclado)
  const [andar, setAndar] = useState(() => !window.matchMedia('(pointer: coarse)').matches)
  const [medindo, setMedindo] = useState(false)
  const [passo, setPasso] = useState('')
  const [tabela, setTabela] = useState<{ r: Resultado[]; info: string } | null>(null)
  const medir = useMemo<Medir>(() => ({ onPasso: setPasso, onFim: (r, info) => { setTabela({ r, info }); setMedindo(false); setPasso('') } }), [])
  const comecarMedir = () => { setAndar(false); setTabela(null); setMedindo(true) }
  const [camadas, setCamadas] = useState<Camadas>({ bancos: true, halo: true, planos: true, chao: true, grama: true })
  // o teste do criador de mapas: o mouse travado, a dica, a mira, o escuro da queda e o HUD
  const [travado, setTravado] = useState(false)
  const [dica, setDica] = useState<string | null>(null)
  const [mirando, setMirando] = useState(false)
  const [escuro, setEscuro] = useState(0)
  const hud = useRef<((e: EstadoHud) => void) | null>(null)
  const onHud = useCallback((e: EstadoHud) => hud.current?.(e), [])
  const sair = useCallback(() => { setAndar(false); setTravado(false); setDica(null); setMirando(false); setEscuro(0) }, [])
  const tela = useMemo<Tela>(() => ({ onTravado: setTravado, onDica: setDica, onMira: setMirando, onEscuro: setEscuro, onHud, onSair: sair }), [onHud, sair])
  const marca = (k: keyof Camadas, nome: string) => (
    <label><input type="checkbox" checked={camadas[k]} onChange={(ev) => setCamadas({ ...camadas, [k]: ev.target.checked })} /> {nome}</label>
  )
  return (
    <div className="vermodelo prototipo-tela">
      <header className="topo">
        <span className="titulo">Protótipo visual</span>
        <span className="nome">O cemitério à noite · a luz e o chão do small-magic no CROS (os modelos: modelos/cemiterio/)</span>
        <span className="espaco" />
        <button className="bt" onClick={() => go('dev')}>Voltar</button>
      </header>
      <div className="vista prototipo">
        <Canvas camera={{ position: [0, 9, 50], fov: 50, near: 0.1, far: 400 }} {...canvasDoNivel(definicao)}>
          <Cena nevoa={nevoa} camadas={camadas} nuvens={nuvens} tela={andar && !medindo ? tela : null} medir={medindo ? medir : null} />
          <Desempenho onTexto={setMedida} />
          {!andar && <GanchosDaTela />}
          {!andar && !medindo && <OrbitControls makeDefault target={[0, 1, -8]} maxPolarAngle={1.5} minDistance={2} maxDistance={80} />}
        </Canvas>
        {andar && dica && <div className="dica-teste">{dica}</div>}
        {andar && mirando && <div className="mira-ponto" />}
        {andar && <div className={escuro >= 1 ? 'escuro-teste ligado' : 'escuro-teste'} style={{ opacity: escuro }} />}
        {andar && <Hud painel={hud} />}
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
          <b>A câmera</b>
          <button className="bt" onClick={() => setAndar(!andar)}>{andar ? 'Ver de longe' : 'Andar com o Matheus'}</button>
        </section>
        <section>
          <b>A névoa</b>
          <select className="escolha" value={nevoa} onChange={(ev) => setNevoa(ev.target.value as Nevoa)}>
            {Object.entries(NEVOAS).map(([k, n]) => <option key={k} value={k}>{n.nome}</option>)}
          </select>
          {marca('bancos', 'os bancos que andam')}
          {marca('halo', 'o halo das lâmpadas')}
          {marca('planos', 'os planos perto da câmera')}
          {marca('chao', 'a névoa no chão')}
          {marca('grama', 'a grama')}
          <label>as nuvens <input type="range" min={0} max={1} step={0.05} value={nuvens} onChange={(ev) => setNuvens(Number(ev.target.value))} /></label>
        </section>
        <section>
          <b>Desempenho</b>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{medida}</pre>
          <button className="bt" disabled={medindo} onClick={comecarMedir}>{medindo ? 'Medindo…' : 'Medir (30 s)'}</button>
          {passo && <span>{passo}</span>}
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

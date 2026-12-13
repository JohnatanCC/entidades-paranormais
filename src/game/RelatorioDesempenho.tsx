// O relatório do gravador de desempenho (gravador.ts) numa tela: o gráfico dos quadros por segundo (a linha da queda
// marcada), as quedas com o que estava na vista, e os botões de copiar (para colar na conversa) e de limpar.
import { useEffect, useState } from 'react'
import { aoMudar, GRAVADOR, limparRegistro, registro, relatorio } from './gravador'

const ALTO = 70 // fps no topo do gráfico

export function RelatorioDesempenho() {
  const [, setN] = useState(0), [copiado, setCopiado] = useState(false)
  useEffect(() => aoMudar(() => setN((n) => n + 1)), [])
  const r = registro(), f = r.fps.slice(-240) // os últimos 2 minutos
  const pontos = f.map((v, i) => `${(i / Math.max(1, f.length - 1)) * 240},${44 - (Math.min(v, ALTO) / ALTO) * 44}`).join(' ')
  const linha = 44 - (GRAVADOR.queda / ALTO) * 44
  const copiar = () => { navigator.clipboard?.writeText(relatorio()).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1500) }).catch(() => {}) }
  return (
    <div className="gravador">
      <b>O gravador</b>
      <svg viewBox="0 0 240 44" preserveAspectRatio="none">
        <line x1="0" x2="240" y1={linha} y2={linha} stroke="#c2453a" strokeDasharray="3 3" strokeWidth="1" />
        {f.length > 1 && <polyline points={pontos} fill="none" stroke="#e8b765" strokeWidth="1.5" />}
      </svg>
      <pre>{relatorio()}</pre>
      <div className="linha">
        <button className="bt" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar o relatório'}</button>
        <button className="bt" onClick={limparRegistro}>Limpar</button>
      </div>
    </div>
  )
}

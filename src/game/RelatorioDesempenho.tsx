// O relatório do gravador de desempenho (gravador.ts) numa tela: o gráfico dos quadros por segundo (a linha da queda
// marcada), as quedas com o que estava na vista, e os botões de copiar (para colar na conversa) e de limpar.
// Copiar: a área de transferência do navegador só existe em página segura (https ou localhost); o celular pelo Wi-Fi abre
// por http, então copia pelo jeito antigo (um campo escondido e o comando de copiar); se nem isso der, mostra o texto
// num campo já selecionado, para copiar com o dedo.
import { useEffect, useRef, useState } from 'react'
import { aoMudar, GRAVADOR, limparRegistro, registro, relatorio } from './gravador'

const ALTO = 70 // fps no topo do gráfico

/** Copia pelo jeito antigo: um campo escondido, selecionado, e o comando de copiar. Devolve se deu. */
function copiarAntigo(texto: string) {
  const t = document.createElement('textarea')
  t.value = texto; t.readOnly = true; t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
  document.body.appendChild(t); t.select(); t.setSelectionRange(0, texto.length)
  let deu = false
  try { deu = document.execCommand('copy') } catch { /* não deu */ }
  t.remove()
  return deu
}

export function RelatorioDesempenho() {
  const [, setN] = useState(0), [copiado, setCopiado] = useState<'' | 'sim' | 'mao'>(''), campo = useRef<HTMLTextAreaElement>(null)
  useEffect(() => aoMudar(() => setN((n) => n + 1)), [])
  const r = registro(), f = r.fps.slice(-240) // os últimos 2 minutos
  const pontos = f.map((v, i) => `${(i / Math.max(1, f.length - 1)) * 240},${44 - (Math.min(v, ALTO) / ALTO) * 44}`).join(' ')
  const linha = 44 - (GRAVADOR.queda / ALTO) * 44
  const copiar = () => {
    const texto = relatorio(), deu = () => { setCopiado('sim'); setTimeout(() => setCopiado(''), 1500) }
    const antigo = () => { if (copiarAntigo(texto)) deu(); else setCopiado('mao') }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(deu, antigo)
    else antigo()
  }
  // sem copiar sozinho: o texto num campo, selecionado (segurar o dedo e copiar)
  useEffect(() => { if (copiado === 'mao') { campo.current?.focus(); campo.current?.select() } }, [copiado])
  return (
    <div className="gravador">
      <b>O gravador</b>
      <svg viewBox="0 0 240 44" preserveAspectRatio="none">
        <line x1="0" x2="240" y1={linha} y2={linha} stroke="#c2453a" strokeDasharray="3 3" strokeWidth="1" />
        {f.length > 1 && <polyline points={pontos} fill="none" stroke="#e8b765" strokeWidth="1.5" />}
      </svg>
      {copiado === 'mao'
        ? <textarea ref={campo} className="gravador-texto" readOnly value={relatorio()} onBlur={() => setCopiado('')} />
        : <pre>{relatorio()}</pre>}
      <div className="linha">
        <button className="bt" onClick={copiar}>{copiado === 'sim' ? 'Copiado' : copiado === 'mao' ? 'Segure o texto e copie' : 'Copiar o relatório'}</button>
        <button className="bt" onClick={limparRegistro}>Limpar</button>
      </div>
    </div>
  )
}

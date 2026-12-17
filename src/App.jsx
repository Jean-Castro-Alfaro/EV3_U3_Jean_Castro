import { useEffect, useRef, useState } from 'react'
import './App.css'

const LEDS = [
  { id: 1, pin: 2, name: 'LED uno', color: 'coral' },
  { id: 2, pin: 3, name: 'LED dos', color: 'amber' },
  { id: 3, pin: 4, name: 'LED tres', color: 'mint' },
  { id: 4, pin: 5, name: 'LED cuatro', color: 'blue' },
]

function App() {
  const [connected, setConnected] = useState(false)
  const [ledStates, setLedStates] = useState([false, false, false, false])
  const [pending, setPending] = useState([false, false, false, false])
  const [message, setMessage] = useState('')
  const portRef = useRef(null)
  const readerRef = useRef(null)
  const readerTaskRef = useRef(null)
  const writerRef = useRef(null)

  useEffect(() => {
    return () => {
      readerRef.current?.cancel().catch((error) => console.error('Error al cancelar la lectura serial:', error))
      writerRef.current?.releaseLock()
      portRef.current?.close().catch((error) => console.error('Error al cerrar el puerto serial:', error))
    }
  }, [])

  const handleSerialLine = (line) => {
    const parts = line.trim().split(',')
    const [type, idText, stateText] = parts
    const id = Number(idText)
    if (type !== 'OK' || parts.length !== 3 || !Number.isInteger(id) || id < 1 || id > LEDS.length || !['0', '1'].includes(stateText)) {
      if (line.trim()) setMessage(`Respuesta de Arduino no reconocida: ${line.trim()}`)
      return
    }

    const index = id - 1
    setLedStates((current) => current.map((state, item) => item === index ? stateText === '1' : state))
    setPending((current) => current.map((state, item) => item === index ? false : state))
  }

  const readSerial = async (reader) => {
    const decoder = new TextDecoder()
    let buffer = ''
    let readError = ''

    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop() ?? ''
        lines.forEach(handleSerialLine)
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        readError = `Se perdió la lectura del puerto: ${error.message}`
      }
    } finally {
      reader.releaseLock()
      readerTaskRef.current = null
      if (readerRef.current === reader) {
        readerRef.current = null
        setConnected(false)
        setLedStates([false, false, false, false])
        setPending([false, false, false, false])
        setMessage(readError || 'La conexión con Arduino se cerró.')
        const writer = writerRef.current
        writerRef.current = null
        writer?.releaseLock()
        const port = portRef.current
        portRef.current = null
        if (port) {
          port.close().catch((error) => {
            setMessage(`No se pudo cerrar el puerto: ${error.message}`)
          })
        }
      }
    }
  }

  const connect = async () => {
    if (!('serial' in navigator)) {
      setMessage('Tu navegador no admite Web Serial. Usa Chrome o Edge en un equipo de escritorio.')
      return
    }

    let selectedPort
    let writer
    let reader
    try {
      selectedPort = await navigator.serial.requestPort()
      await selectedPort.open({ baudRate: 9600 })
      writer = selectedPort.writable.getWriter()
      reader = selectedPort.readable.getReader()

      portRef.current = selectedPort
      writerRef.current = writer
      readerRef.current = reader
      setLedStates([false, false, false, false])
      setPending([false, false, false, false])
      setMessage('Arduino conectado. Elige un LED para cambiar su estado.')
      setConnected(true)
      readerTaskRef.current = readSerial(reader)
    } catch (error) {
      reader?.releaseLock()
      writer?.releaseLock()
      if (selectedPort?.readable || selectedPort?.writable) {
        await selectedPort.close().catch(() => {})
      }
      setMessage(error.name === 'NotFoundError'
        ? 'No se seleccionó ningún puerto. Vuelve a intentarlo.'
        : `No se pudo conectar: ${error.message}`)
      setConnected(false)
    }
  }

  const disconnect = async () => {
    const port = portRef.current
    if (!port) return

    const reader = readerRef.current
    const readerTask = readerTaskRef.current
    const writer = writerRef.current
    portRef.current = null
    readerRef.current = null
    writerRef.current = null
    setConnected(false)
    setLedStates([false, false, false, false])
    setPending([false, false, false, false])

    try {
      await reader?.cancel()
      await readerTask
      writer?.releaseLock()
      await port.close()
      setMessage('Arduino desconectado.')
    } catch (error) {
      setMessage(`No se pudo cerrar el puerto: ${error.message}`)
    }
  }

  const toggleLed = async (led) => {
    const index = led.id - 1
    if (!writerRef.current || pending[index]) return

    const nextState = !ledStates[index]
    setPending((current) => current.map((state, item) => item === index ? true : state))
    setMessage('')

    try {
      await writerRef.current.write(new TextEncoder().encode(`LED,${led.id},${nextState ? 1 : 0}\n`))
    } catch (error) {
      setPending((current) => current.map((state, item) => item === index ? false : state))
      setMessage(`No se pudo enviar el comando: ${error.message}`)
    }
  }

  const activeCount = ledStates.filter(Boolean).length

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Panel LED, inicio">
          <span className="brand-mark"><span /></span>
          <span>taller<span className="brand-accent">.</span>io</span>
        </a>
        <div className="project-label"><span className="breadcrumb-muted">Proyectos</span><span className="breadcrumb-slash">/</span>Control de LEDs</div>
        <div className="topbar-right"><span className="live-dot" /> Panel de control</div>
      </header>

      <div className="page-content">
        <section className="intro">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> ELECTRÓNICA INTERACTIVA <span className="eyebrow-id">PROYECTO 001</span></div>
            <h1>Control de <span>LEDs</span></h1>
            <p className="intro-copy">Un pequeño panel para controlar cuatro luces, directamente desde tu navegador.</p>
          </div>
          <button className={`connection-button ${connected ? 'is-connected' : ''}`} onClick={connected ? disconnect : connect}>
            <span className={`connection-indicator ${connected ? 'online' : ''}`} />
            {connected ? 'Desconectar Arduino' : 'Conectar Arduino'}
            {!connected && <span className="button-arrow">↗</span>}
          </button>
        </section>

        <section className="status-bar" aria-live="polite">
          <div className="status-left">
            <span className={`status-light ${connected ? 'online' : ''}`} />
            <span className="status-title">{connected ? 'Arduino conectado' : 'Arduino desconectado'}</span>
            <span className="status-divider" />
            <span className="status-detail">{connected ? 'Puerto serial listo' : 'Conecta tu placa para comenzar'}</span>
          </div>
          <div className="active-summary"><span className="summary-number">{String(activeCount).padStart(2, '0')}</span><span> / 04<br /><small>ENCENDIDOS</small></span></div>
        </section>

        {message && (
          <div className={`notice ${message.startsWith('Arduino conectado') ? 'notice-success' : ''}`} role="status">
            <span className="notice-icon">{message.startsWith('Arduino conectado') ? '✓' : 'i'}</span>
            <span>{message}</span>
            {!connected && message.startsWith('No se pudo') && <button className="notice-close" onClick={() => setMessage('')} aria-label="Cerrar aviso">×</button>}
          </div>
        )}

        <section className="led-grid" aria-label="Controles de los LEDs">
          {LEDS.map((led, index) => {
            const isOn = ledStates[index]
            return (
              <article className={`led-card led-${led.color} ${isOn ? 'led-is-on' : ''}`} key={led.id}>
                <div className="card-topline"><span className="led-index">0{led.id} <span>/ 04</span></span><span className={`led-state ${isOn ? 'state-on' : ''}`}><i />{isOn ? 'ENCENDIDO' : 'APAGADO'}</span></div>
                <div className="led-visual" aria-hidden="true">
                  <span className="led-glow" />
                  <span className="led-bulb"><span className="bulb-shine" /></span>
                  <span className="led-leg led-leg-left" /><span className="led-leg led-leg-right" />
                </div>
                <div className="card-info">
                  <div><h2>{led.name}</h2><p>Salida digital <span>D{led.pin}</span></p></div>
                  <button
                    className={`toggle-button ${isOn ? 'toggle-on' : ''}`}
                    onClick={() => toggleLed(led)}
                    disabled={!connected || pending[index]}
                    aria-label={`${isOn ? 'Apagar' : 'Encender'} ${led.name}`}
                    aria-pressed={isOn}
                  >
                    {pending[index] ? <span className="spinner" /> : <span className="toggle-icon">{isOn ? '−' : '+'}</span>}
                    <span>{pending[index] ? 'Enviando' : isOn ? 'Apagar' : 'Encender'}</span>
                  </button>
                </div>
              </article>
            )
          })}
        </section>

        <section className="bottom-grid">
          <article className="wiring-panel">
            <div className="section-heading"><div><span className="section-kicker">01 — CONEXIÓN</span><h2>Un circuito simple.</h2></div><span className="panel-icon">⌁</span></div>
            <p className="panel-description">Cada LED se conecta en serie con su resistencia para limitar la corriente.</p>
            <div className="wiring-diagram" aria-label="Esquema: pin digital, LED, resistencia de 220 ohmios y tierra">
              {LEDS.map((led) => (
                <div className="wire-row" key={led.id}>
                  <span className="wire-pin">D{led.pin}</span><span className="wire-line" /><span className={`wire-led wire-${led.color}`} /><span className="wire-line" /><span className="resistor"><span /></span><span className="wire-line" /><span className="ground-symbol">GND</span>
                </div>
              ))}
            </div>
            <div className="wiring-legend"><span><i className="legend-led" /> LED</span><span><i className="legend-resistor" /> Resistencia 220 Ω</span></div>
          </article>

          <article className="setup-panel">
            <div className="section-heading"><div><span className="section-kicker">02 — INICIO RÁPIDO</span><h2>Listo en tres pasos.</h2></div><span className="setup-count">03</span></div>
            <ol className="steps-list">
              <li><span className="step-number">01</span><span>Conecta los LEDs a los pines <b>D2–D5</b> con una resistencia de <b>220 Ω</b> hacia GND.</span></li>
              <li><span className="step-number">02</span><span>Sube el sketch <code>ControlLEDs.ino</code> a tu Arduino.</span></li>
              <li><span className="step-number">03</span><span>Conecta el USB y pulsa <b>Conectar Arduino</b>.</span></li>
            </ol>
            <div className="browser-note"><span>ⓘ</span> Requiere Chrome o Edge en un contexto seguro (localhost).</div>
          </article>
        </section>

        <footer className="footer"><span>HECHO PARA APRENDER <span className="footer-star">✳</span> Y EXPERIMENTAR</span><span>BAUD RATE <b>9600</b></span></footer>
      </div>
    </main>
  )
}

export default App

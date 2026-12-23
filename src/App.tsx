import { useEffect, useRef, useState } from 'react'
import { Application, Container, Graphics, Text } from 'pixi.js'
import './App.css'

type Drop = { view: Container; x: number; y: number; speed: number; width: number }
const technologies = [
  { name: 'Vue', color: '#42b883' },
  { name: 'Python', color: '#3776ab' },
  { name: 'React', color: '#149eca' },
  { name: 'Svelte', color: '#ff5d36' },
  { name: 'Angular', color: '#dd0031' },
  { name: 'PixiJS', color: '#e72264' },
  { name: 'WebGL', color: '#8b5cf6' },
  { name: 'WebGPU', color: '#f08c35' },
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'Node.js', color: '#5fa04e' },
]

function App() {
  const gameRef = useRef<HTMLDivElement>(null)
  const [score, setScore] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [best, setBest] = useState(() => Number(localStorage.getItem('tech-catcher-best') ?? 0))
  const playingRef = useRef(false)
  const startRef = useRef<() => void>(() => {})

  useEffect(() => {
    const host = gameRef.current
    if (!host) return
    const app = new Application()
    let disposed = false
    let initialized = false
    let drops: Drop[] = []
    let scoreNow = 0
    let elapsed = 0
    let spawnIn = 0
    let catcherX = 360
    let pointerX: number | null = null
    const keys = new Set<string>()

    const world = new Container()
    const backdrop = new Graphics()
    const catcher = new Graphics()
    const scoreLabel = new Text({ text: '', style: { fill: '#d7e5ff', fontFamily: 'Arial', fontSize: 13, fontWeight: '600' } })

    const drawBackdrop = (width: number, height: number) => {
      backdrop.clear().rect(0, 0, width, height).fill('#11182b')
      for (let i = 0; i < 44; i++) {
        const x = ((i * 137.5) % width)
        const y = ((i * 83 + 29) % height)
        const radius = i % 5 === 0 ? 1.8 : 1
        backdrop.circle(x, y, radius).fill({ color: '#91a9df', alpha: i % 3 ? 0.34 : 0.58 })
      }
      backdrop.roundRect(12, height - 40, width - 24, 1, 1).fill({ color: '#8098d6', alpha: 0.18 })
    }

    const drawCatcher = () => {
      catcher.clear()
      catcher.roundRect(-53, -11, 106, 26, 8).fill('#8776ff')
      catcher.roundRect(-44, -6, 88, 12, 6).fill('#b0a5ff')
      catcher.roundRect(-37, 9, 74, 5, 2).fill('#5e50cb')
      catcher.x = catcherX
    }

    const endGame = () => {
      playingRef.current = false
      setPlaying(false)
      setBest((previous) => {
        const next = Math.max(previous, scoreNow)
        localStorage.setItem('tech-catcher-best', String(next))
        return next
      })
    }

    const resetGame = () => {
      scoreNow = 0
      elapsed = 0
      spawnIn = 0.25
      drops.forEach((drop) => drop.view.destroy())
      drops = []
      scoreLabel.text = 'დარჩა 30 წმ'
      playingRef.current = true
      setScore(0)
      setPlaying(true)
    }
    startRef.current = resetGame

    const onKeyDown = (event: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'a', 'd', ' '].includes(event.key)) event.preventDefault()
      keys.add(event.key.toLowerCase())
      if (event.key === ' ' && !playingRef.current) startRef.current()
    }
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase())
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    void app.init({ background: '#11182b', resizeTo: host, antialias: true }).then(() => {
      initialized = true
      if (disposed) { app.destroy(true); return }
      host.appendChild(app.canvas)
      app.canvas.setAttribute('aria-label', 'პროგრამირების ტექნოლოგიების დაჭერის თამაში')
      app.canvas.style.touchAction = 'none'
      world.addChild(backdrop, catcher, scoreLabel)
      app.stage.addChild(world)
      app.canvas.addEventListener('pointermove', (event) => {
        const bounds = app.canvas.getBoundingClientRect()
        pointerX = (event.clientX - bounds.left) * (app.screen.width / bounds.width)
      })
      app.canvas.addEventListener('pointerleave', () => { pointerX = null })
      app.renderer.on('resize', (width: number, height: number) => {
        drawBackdrop(width, height)
        catcher.y = height - 58
        catcherX = Math.max(48, Math.min(width - 48, catcherX))
        scoreLabel.x = 22
        scoreLabel.y = 18
        drawCatcher()
      })
      drawBackdrop(app.screen.width, app.screen.height)
      catcher.y = app.screen.height - 58
      scoreLabel.x = 22
      scoreLabel.y = 18
      scoreLabel.text = 'დაიწყე თამაში!'
      drawCatcher()

      app.ticker.add((ticker) => {
        if (!playingRef.current) return
        const dt = Math.min(ticker.deltaTime / 60, 0.05)
        elapsed += dt
        spawnIn -= dt
        const width = app.screen.width
        const height = app.screen.height
        if (keys.has('arrowleft') || keys.has('a')) catcherX -= 390 * dt
        if (keys.has('arrowright') || keys.has('d')) catcherX += 390 * dt
        if (pointerX !== null) catcherX += (pointerX - catcherX) * Math.min(1, dt * 12)
        catcherX = Math.max(48, Math.min(width - 48, catcherX))
        drawCatcher()

        if (spawnIn <= 0) {
          const technology = technologies[Math.floor(Math.random() * technologies.length)]
          const badgeWidth = Math.max(72, technology.name.length * 8 + 20)
          const view = new Container()
          const badge = new Graphics().roundRect(-badgeWidth / 2, -17, badgeWidth, 34, 9).fill(technology.color)
          badge.stroke({ color: '#ffffff', alpha: 0.34, width: 1 })
          const label = new Text({ text: technology.name, style: { fill: '#ffffff', fontFamily: 'Arial', fontSize: 13, fontWeight: '700' } })
          label.anchor.set(0.5)
          view.addChild(badge, label)
          const x = badgeWidth / 2 + 8 + Math.random() * Math.max(1, width - badgeWidth - 16)
          view.x = x
          view.y = -20
          world.addChild(view)
          drops.push({ view, x, y: -20, speed: 115 + Math.random() * 90, width: badgeWidth })
          spawnIn = Math.max(0.24, 0.72 - scoreNow * 0.018) * (0.7 + Math.random() * 0.6)
        }

        drops = drops.filter((drop) => {
          drop.y += drop.speed * dt
          drop.view.y = drop.y
          drop.view.rotation = Math.sin(elapsed * 2 + drop.x) * 0.08
          if (drop.y > height - 75 && drop.y < height - 35 && Math.abs(drop.x - catcherX) < 53 + drop.width / 2) {
            drop.view.destroy()
            scoreNow++
            setScore(scoreNow)
            return false
          }
          if (drop.y > height + 30) { drop.view.destroy(); return false }
          return true
        })
        scoreLabel.text = `დარჩა ${Math.max(0, Math.ceil(30 - elapsed))} წმ`
        if (elapsed >= 30) endGame()
      })
    })

    return () => {
      disposed = true
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      if (initialized) app.destroy(true)
    }
  }, [])

  return (
    <main className="page">
      <header className="topbar"><a className="brand" href="#home"><span className="brand-mark">✳</span> PIXEL PLAY</a><span className="top-note">კოდი, თამაში და კარგი განწყობა</span></header>
      <section className="game-layout" id="home">
        <div className="intro">
          <h1>ტექნოლოგიებზე<br /><em>მონადირე</em></h1>
          <p className="description">დაიჭირე პროგრამირების ტექნოლოგიების ნიშნები, სანამ დრო ამოიწურება.</p>
          <div className="score-row">
            <div className="score-card"><span className="score-icon">{'</>'}</span><div><small>შენი ქულა</small><strong>{String(score).padStart(2, '0')}</strong></div></div>
            <div className="best-card"><span>რეკორდი</span><strong>{String(best).padStart(2, '0')}</strong></div>
          </div>
          <button className="play-button" onClick={() => startRef.current()}>{playing ? 'თავიდან დაწყება' : 'თამაშის დაწყება'}<span>↗</span></button>
          <p className="tip"><span>✦</span> დაიჭირე Pixi, Vue, React, Python და სხვები</p>
        </div>

        <div className="arcade-card">
          <div className="card-top"><div className="live-label"><span className={playing ? 'live-dot active' : 'live-dot'} /> {playing ? 'თამაში მიმდინარეობს' : 'მზად ხარ სათამაშოდ?'}</div><span className="game-number">01 / 03</span></div>
          <div className="canvas-wrap"><div className="canvas-frame" ref={gameRef} />{!playing && <div className="game-overlay"><div className="overlay-icon">{'</>'}</div><p>{score > 0 ? 'კარგი თამაში!' : 'მოემზადე!'}</p><span>30 წამი · დაიჭირე ტექნოლოგიები</span></div>}</div>
          <div className="card-bottom"><span>კონტროლი</span><div className="controls"><kbd>←</kbd><kbd>→</kbd><span>ან მაუსით გადაადგილდი</span></div><span className="powered">POWERED BY <b>PIXI.JS</b></span></div>
        </div>
      </section>

    </main>
  )
}

export default App

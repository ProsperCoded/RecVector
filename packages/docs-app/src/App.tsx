import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import DocsPage from './pages/DocsPage'
import CommandPalette from './components/CommandPalette'

function App() {
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setPaletteOpen(o => !o)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <BrowserRouter>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Routes>
        <Route path="/" element={<HomePage onSearch={() => setPaletteOpen(true)} />} />
        <Route path="/docs" element={<DocsPage onSearch={() => setPaletteOpen(true)} />} />
        <Route path="/docs/:section" element={<DocsPage onSearch={() => setPaletteOpen(true)} />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

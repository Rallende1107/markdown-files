import { createRoot } from 'react-dom/client'
import './tokens.css'
import './app.css'
import { App } from './App'
import { iniciarAtajos } from './atajos'
import { iniciarTema } from './tema'

iniciarTema()
iniciarAtajos()

createRoot(document.getElementById('root')!).render(<App />)

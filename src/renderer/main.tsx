import { createRoot } from 'react-dom/client'
import './tokens.css'
import './app.css'
import { App } from './App'
import { iniciarTema } from './tema'

iniciarTema()

createRoot(document.getElementById('root')!).render(<App />)

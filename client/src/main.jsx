import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import 'katex/dist/katex.min.css'
import App from './App.jsx'
import { MachineDesignProvider } from './context/MachineDesignContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MachineDesignProvider>
      <App />
    </MachineDesignProvider>
  </StrictMode>,
)

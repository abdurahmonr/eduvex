import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

const PICKER_INPUT_TYPES = new Set(['date', 'month', 'time', 'datetime-local']);

// Sana/oy inputining istalgan joyiga bosilganda kalendarni ochish
document.addEventListener('click', (event) => {
  const target = event.target;
  if (
    target instanceof HTMLInputElement &&
    PICKER_INPUT_TYPES.has(target.type) &&
    !target.disabled &&
    !target.readOnly
  ) {
    try {
      target.showPicker?.();
    } catch {
      // showPicker() qo'llab-quvvatlanmasa e'tiborsiz qoldiramiz
    }
  }
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)

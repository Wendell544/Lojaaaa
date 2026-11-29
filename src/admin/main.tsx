/**
 * Painel administrativo da loja (/admin)
 * Login e dados no Supabase (ou modo demonstração, sem Supabase configurado).
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './admin.css'
import { AdminApp } from './AdminApp'
import { AuthProvider } from './state'
import { ConfirmProvider, ToastProvider } from './ui/feedback'

createRoot(document.getElementById('admin')!).render(
  <StrictMode>
    <HashRouter>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <AdminApp />
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </HashRouter>
  </StrictMode>,
)

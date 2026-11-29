import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './AdminLayout'
import { CategoriesPage } from './pages/CategoriesPage'
import { DashboardPage } from './pages/DashboardPage'
import { HomeEditPage } from './pages/HomeEditPage'
import { LoginPage, NewPasswordPage } from './pages/LoginPage'
import { PagesEditPage } from './pages/PagesEditPage'
import { ProductEditPage } from './pages/ProductEditPage'
import { ProductsPage } from './pages/ProductsPage'
import { SettingsPage } from './pages/SettingsPage'
import { StoragePage } from './pages/StoragePage'
import { DataProvider, useAuth, useData } from './state'

function Center({ children }: { children: ReactNode }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f4f1ed] px-4 text-center">{children}</main>
}

function DataGate({ children }: { children: ReactNode }) {
  const { rows, error, reload } = useData()
  if (error)
    return (
      <Center>
        <div className="a-card max-w-md">
          <p className="font-serif text-2xl">Não foi possível carregar a loja</p>
          <p className="mt-3 text-[0.9rem] text-stone-ink">
            {/relation .* does not exist|schema cache|loja_/i.test(error)
              ? 'As tabelas ainda não existem no Supabase. Rode o arquivo supabase/schema.sql no SQL Editor (passo 3 do README).'
              : error}
          </p>
          <button type="button" className="a-btn a-btn-primary mt-5" onClick={() => void reload()}>
            Tentar de novo
          </button>
        </div>
      </Center>
    )
  if (!rows)
    return (
      <Center>
        <p className="eyebrow animate-pulse text-stone-ink">Carregando a loja…</p>
      </Center>
    )
  return <>{children}</>
}

export function AdminApp() {
  const { status, user, signOut } = useAuth()
  if (status === 'loading')
    return (
      <Center>
        <p className="eyebrow animate-pulse text-stone-ink">Carregando…</p>
      </Center>
    )
  if (status === 'recovery') return <NewPasswordPage />
  if (status === 'signed-out' || !user) return <LoginPage />
  if (!user.isAdmin)
    return (
      <Center>
        <div className="a-card max-w-md">
          <p className="font-serif text-2xl">Quase lá!</p>
          <p className="mt-3 text-[0.9rem] text-stone-ink">
            O login de <strong>{user.email}</strong> funcionou, mas ele ainda não é administrador da loja. Rode no Supabase o comando do passo “Criar o
            login” do README e entre de novo.
          </p>
          <button type="button" className="a-btn a-btn-primary mt-5" onClick={() => void signOut()}>
            Sair
          </button>
        </div>
      </Center>
    )
  return (
    <DataProvider>
      <DataGate>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="produtos" element={<ProductsPage />} />
            <Route path="produtos/novo" element={<ProductEditPage />} />
            <Route path="produtos/:id" element={<ProductEditPage />} />
            <Route path="categorias" element={<CategoriesPage />} />
            <Route path="pagina-inicial" element={<HomeEditPage />} />
            <Route path="paginas" element={<PagesEditPage />} />
            <Route path="configuracoes" element={<SettingsPage />} />
            <Route path="fotos" element={<StoragePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </DataGate>
    </DataProvider>
  )
}

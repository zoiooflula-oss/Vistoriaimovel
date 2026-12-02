import { NavLink, Outlet } from 'react-router-dom'
import {
  ClipboardPlus,
  GitCompareArrows,
  LayoutDashboard,
  Settings,
  Building2,
} from 'lucide-react'

const itensNav = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/cadastros', label: 'Cadastros', icon: Building2, end: false },
  { to: '/vistoria/nova', label: 'Nova vistoria', icon: ClipboardPlus, end: false },
  { to: '/comparar', label: 'Comparar', icon: GitCompareArrows, end: false },
  { to: '/configuracoes', label: 'Ajustes', icon: Settings, end: false },
]

function classesNav({ isActive }: { isActive: boolean }): string {
  return `flex flex-col items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:flex-row sm:gap-3 sm:px-4 sm:text-sm ${
    isActive
      ? 'bg-brand-50 text-brand-700'
      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
  }`
}

export default function Layout() {
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-slate-200 bg-white p-4 sm:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white">
            <ClipboardPlus size={22} />
          </div>
          <div>
            <p className="font-bold text-slate-900">Vistoria Fácil</p>
            <p className="text-xs text-slate-500">Entrada e saída</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">
          {itensNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={classesNav}>
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <p className="mt-auto px-2 text-xs text-slate-400">Dados salvos neste dispositivo</p>
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:hidden">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white">
          <ClipboardPlus size={18} />
        </div>
        <p className="font-bold text-slate-900">Vistoria Fácil</p>
      </header>

      <main className="px-4 pb-28 pt-6 sm:ml-60 sm:pb-10 sm:pt-10">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-slate-200 bg-white px-1 pb-[env(safe-area-inset-bottom)] pt-1 sm:hidden">
        {itensNav.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={classesNav}>
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

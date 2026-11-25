import React, { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Calendar,
  Car,
  Users,
  FileText,
  BadgeDollarSign,
  ShieldCheck,
  ClipboardCheck,
  Wrench,
  AlertTriangle,
  Landmark,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  User,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

interface NavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const navItems: NavItem[] = [
  { name: '1. Dashboard', href: '/', icon: LayoutDashboard },
  { name: '2. Agenda semanal', href: '/agenda', icon: Calendar },
  { name: '3. Veículos', href: '/veiculos', icon: Car },
  { name: '4. Clientes', href: '/clientes', icon: Users },
  { name: '5. Contratos', href: '/contratos', icon: FileText },
  { name: '6. Recebimentos', href: '/recebimentos', icon: BadgeDollarSign },
  { name: '7. Cauções', href: '/caucoes', icon: ShieldCheck },
  { name: '8. Vistorias', href: '/vistorias', icon: ClipboardCheck },
  { name: '9. Manutenções', href: '/manutencoes', icon: Wrench },
  { name: '10. Multas', href: '/multas', icon: AlertTriangle },
  { name: '11. Financeiro', href: '/financeiro', icon: Landmark },
  { name: '12. Relatórios', href: '/relatorios', icon: BarChart3 },
  { name: '13. Configurações', href: '/configuracoes', icon: Settings },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Fechar menu mobile ao trocar de rota
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-dvh flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased">
      {/* Backdrop Mobile */}
      {isMobileMenuOpen && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Fechar menu"
          onClick={() => setIsMobileMenuOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || e.key === 'Enter') setIsMobileMenuOpen(false)
          }}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden transition-opacity cursor-pointer"
        />
      )}

      {/* Sidebar Desktop & Mobile */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-[#0b192c] text-white border-r border-[#1e2f47] transition-all duration-300 ease-in-out',
          isCollapsed ? 'w-20' : 'w-64',
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* Topo do Menu / Logomarca */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#1e2f47]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 font-bold text-white shadow-md shadow-blue-500/20">
              <Car className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate">
                <span className="font-bold text-sm leading-tight text-white tracking-wide">
                  AutoLocadora
                </span>
                <span className="text-[11px] text-slate-400">Gestão de Veículos</span>
              </div>
            )}
          </div>

          {/* Botão de Fechar no Mobile */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
            aria-label="Fechar menu de navegação"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Botão de Recolher no Desktop */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label={isCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Lista de Navegação (13 itens oficiais) */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin scrollbar-thumb-slate-700">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              item.href === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.href)

            return (
              <NavLink
                key={item.href}
                to={item.href}
                title={isCollapsed ? item.name : undefined}
                className={({ isActive: linkActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors group relative',
                    linkActive || isActive
                      ? 'bg-blue-600 text-white font-semibold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-[#15253b]',
                    isCollapsed && 'justify-center px-2',
                  )
                }
              >
                <Icon
                  className={cn(
                    'w-4 h-4 shrink-0 transition-transform group-hover:scale-105',
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200',
                  )}
                />
                {!isCollapsed && <span className="truncate">{item.name}</span>}
              </NavLink>
            )
          })}
        </nav>

        {/* Rodapé da Sidebar: Usuário Autenticado */}
        <div className="p-3 border-t border-[#1e2f47] bg-[#091424]">
          <div
            className={cn(
              'flex items-center gap-3',
              isCollapsed ? 'justify-center' : 'justify-between',
            )}
          >
            {!isCollapsed && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                  {user?.name?.slice(0, 1)?.toUpperCase() || 'A'}
                </div>
                <div className="truncate text-left">
                  <p className="text-xs font-semibold text-white truncate leading-tight">
                    {user?.name || 'Administrador'}
                  </p>
                  <p className="text-[10px] text-slate-400 capitalize">{user?.role || 'admin'}</p>
                </div>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 h-8 w-8 shrink-0"
              title="Sair do sistema"
              aria-label="Sair da conta"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out',
          isCollapsed ? 'lg:pl-20' : 'lg:pl-64',
        )}
      >
        {/* Barra Superior Mobile e Header de Apoio */}
        <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Abrir menu lateral"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-xs font-medium text-slate-500 hidden sm:inline-block">
              Gestão de Locação de Veículos • BRL (R$)
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <NavLink
              to="/rentabilidade"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition font-medium text-[11px]"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Rentabilidade da Frota</span>
              <span className="sm:hidden">ROI</span>
            </NavLink>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

            <div className="flex items-center gap-2">
              <span className="hidden md:inline font-mono text-[11px] text-slate-500">
                {user?.email || 'parhadmrh@gmail.com'}
              </span>
              <Badge
                variant="outline"
                className="text-[10px] capitalize bg-slate-50 border-blue-300 text-blue-800"
              >
                {user?.role || 'administrador'}
              </Badge>
            </div>
          </div>
        </header>

        {/* Área Principal de Exibição das Páginas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

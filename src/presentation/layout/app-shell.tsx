import { Aperture, ChevronRight, FlaskConical, Inbox, Menu, Moon, PanelLeftClose, PanelLeftOpen, Plus, Sun } from 'lucide-react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { readStoredValue, writeStoredValue } from '../../shared/storage'
import { Dialog } from '../shared/dialog'
import { Loading } from '../shared/feedback'
import { RouteErrorBoundary } from '../shared/route-error-boundary'
import { Tooltip } from '../shared/tooltip'
import { useRequestServices } from '../support-requests/request-context'
import { DemoDialog } from './demo-dialog'

type Theme = 'light' | 'dark'
const themeKey = 'nexora.theme.v1'

function SidebarContent({ demo, openDemo, closeMenu }: {
  demo: boolean
  openDemo: () => void
  closeMenu?: () => void
}) {
  return (
    <>
      <Link to="/solicitudes" className="brand-link" aria-label="NEXORA, solicitudes" onClick={closeMenu}>
        <span className="brand-mark"><Aperture size={24} strokeWidth={1.75} aria-hidden="true" /></span>
        <span className="brand-text"><strong>NEXORA</strong><small>Service Operations</small></span>
      </Link>
      <nav aria-label="Navegación principal" className="sidebar-nav">
        <NavLink to="/solicitudes" end onClick={closeMenu} title="Solicitudes" aria-label="Solicitudes">
          <Inbox size={19} aria-hidden="true" /><span>Solicitudes</span>
        </NavLink>
        <NavLink to="/solicitudes/nueva" onClick={closeMenu} title="Nueva solicitud" aria-label="Nueva solicitud">
          <Plus size={19} aria-hidden="true" /><span>Nueva solicitud</span>
        </NavLink>
      </nav>
      {demo && (
        <div className="sidebar-bottom">
          <button type="button" className="sidebar-demo" onClick={openDemo} aria-label="Simulación de API" title="Simulación de API">
            <FlaskConical size={18} aria-hidden="true" /><span>Modo demostración</span>
          </button>
        </div>
      )}
    </>
  )
}

export function AppShell() {
  const { demo } = useRequestServices()
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>(() => readStoredValue(themeKey) === 'dark' ? 'dark' : 'light')
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)
  const isList = pathname === '/solicitudes'
  const page = pathname === '/solicitudes/nueva' ? 'Nueva solicitud' : 'Detalle'
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const themeLabel = theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'
  const collapseLabel = collapsed ? 'Expandir menú' : 'Plegar menú'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    writeStoredValue(themeKey, theme)
  }, [theme])

  useEffect(() => {
    if (pathname !== previousPath.current) {
      main.current?.focus()
      previousPath.current = pathname
    }
  }, [pathname])

  function openDemo() {
    setMenuOpen(false)
    setDemoOpen(true)
  }

  return (
    <div className={'app-layout' + (collapsed ? ' app-layout--collapsed' : '')}>
      <a className="skip-link" href="#main-content">Saltar al contenido</a>
      <aside className="sidebar" id="desktop-sidebar">
        <SidebarContent demo={Boolean(demo)} openDemo={openDemo} />
      </aside>
      <div className="app-workspace">
        <header className="topbar">
          <Tooltip label={collapseLabel}>
            <button type="button" className="icon-button sidebar-toggle"
              aria-label={collapseLabel} aria-expanded={!collapsed} aria-controls="desktop-sidebar"
              onClick={() => setCollapsed(!collapsed)}>
              <CollapseIcon size={20} aria-hidden="true" />
            </button>
          </Tooltip>
          <button type="button" className="icon-button mobile-toggle" aria-label="Abrir navegación"
            aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Menu size={21} aria-hidden="true" />
          </button>
          <nav className="breadcrumbs" aria-label="Ruta actual">
            <span className="breadcrumb-root">Operaciones</span>
            <ChevronRight size={14} aria-hidden="true" className="breadcrumb-root" />
            {isList ? <span aria-current="page">Solicitudes</span> : (
              <>
                <Link to="/solicitudes">Solicitudes</Link>
                <ChevronRight size={14} aria-hidden="true" />
                <span aria-current="page">{page}</span>
              </>
            )}
          </nav>
          <Tooltip label={themeLabel}>
            <button type="button" className="icon-button theme-toggle" aria-label={themeLabel}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              <ThemeIcon size={19} aria-hidden="true" />
            </button>
          </Tooltip>
        </header>
        <main className="workspace-content" id="main-content" tabIndex={-1} ref={main}>
          <RouteErrorBoundary key={pathname}>
            <Suspense fallback={<Loading>Cargando página…</Loading>}>
              <Outlet />
            </Suspense>
          </RouteErrorBoundary>
        </main>
      </div>
      {menuOpen && (
        <Dialog title="Navegación" onClose={() => setMenuOpen(false)}>
          <div className="mobile-sidebar">
            <SidebarContent demo={Boolean(demo)} openDemo={openDemo} closeMenu={() => setMenuOpen(false)} />
          </div>
        </Dialog>
      )}
      {demoOpen && demo && <DemoDialog demo={demo} onClose={() => setDemoOpen(false)} />}
    </div>
  )
}

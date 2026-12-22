import { useState } from 'react'
import PlantsPage from './pages/PlantsPage'
import PlanningPage from './pages/PlanningPage'

type AppPage = 'planning' | 'plants'

function App() {
  const [activePage, setActivePage] = useState<AppPage>('planning')

  return (
    <div className={`app-layout ${activePage === 'planning' ? 'planning-layout' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">J</span>
          <div>
            <p className="brand-name">Mon jardin</p>
            <p className="brand-caption">Planificateur</p>
          </div>
        </div>

        <nav className="primary-nav" aria-label="Navigation principale">
          <button
            className={`nav-item ${activePage === 'planning' ? 'active' : ''}`}
            type="button"
            aria-current={activePage === 'planning' ? 'page' : undefined}
            onClick={() => setActivePage('planning')}
          >
            Planification
          </button>
          <button
            className={`nav-item ${activePage === 'plants' ? 'active' : ''}`}
            type="button"
            aria-current={activePage === 'plants' ? 'page' : undefined}
            onClick={() => setActivePage('plants')}
          >
            Plantes
          </button>
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" />
          Données stockées sur cet appareil
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <span>Planificateur de jardin</span>
        </header>

        {activePage === 'plants' ? (
          <PlantsPage />
        ) : (
          <PlanningPage />
        )}
      </div>
    </div>
  )
}

export default App

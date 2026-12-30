import { useEffect, useState } from 'react'
import type { UpdaterStatus } from '../../shared/updater'
import ParcelMapPage from './pages/ParcelMapPage'
import PlantsPage from './pages/PlantsPage'
import PlanningPage from './pages/PlanningPage'

type AppPage = 'planning' | 'plants' | 'parcels'

function getUpdaterStatusMessage(status: UpdaterStatus | null): string | null {
  if (!status) return null

  switch (status.state) {
    case 'checking':
      return 'Recherche de mises à jour…'
    case 'up-to-date':
      return `Application à jour (v${status.version})`
    case 'available':
      return `Mise à jour v${status.version} détectée, téléchargement…`
    case 'downloading':
      return `Téléchargement de v${status.version} : ${status.percent} %`
    case 'downloaded':
      return `Mise à jour v${status.version} prête, fermez l’application pour l’installer.`
    case 'error':
      return 'Vérification des mises à jour impossible.'
  }
}

function App() {
  const [activePage, setActivePage] = useState<AppPage>('planning')
  const [updaterStatus, setUpdaterStatus] = useState<UpdaterStatus | null>(null)

  useEffect(() => {
    let receivedStatusEvent = false
    const unsubscribe = window.gardenApi.onUpdaterStatus((status) => {
      receivedStatusEvent = true
      setUpdaterStatus(status)
    })

    void window.gardenApi.getUpdaterStatus()
      .then((status) => {
        if (!receivedStatusEvent) setUpdaterStatus(status)
      })
      .catch((error: unknown) => {
        console.error('Impossible de récupérer le statut des mises à jour.', error)
      })

    return unsubscribe
  }, [])

  const updaterStatusMessage = getUpdaterStatusMessage(updaterStatus)

  return (
    <div
      className={`app-layout ${
        activePage === 'planning'
          ? 'planning-layout'
          : activePage === 'parcels'
            ? 'garden-map-layout'
            : ''
      }`}
    >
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
          <button
            className={`nav-item ${activePage === 'parcels' ? 'active' : ''}`}
            type="button"
            aria-current={activePage === 'parcels' ? 'page' : undefined}
            onClick={() => setActivePage('parcels')}
          >
            Plan du jardin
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
          {updaterStatusMessage && (
            <div
              className={`update-status update-status-${updaterStatus?.state ?? 'idle'}`}
              role="status"
              aria-live="polite"
            >
              <span className="update-status-dot" aria-hidden="true" />
              <span className="update-status-label">{updaterStatusMessage}</span>
            </div>
          )}
        </header>

        {activePage === 'plants' ? (
          <PlantsPage />
        ) : activePage === 'parcels' ? (
          <ParcelMapPage />
        ) : (
          <PlanningPage />
        )}
      </div>
    </div>
  )
}

export default App

import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import type { NewParcel, Parcel, ParcelMapPosition } from '../../../shared/parcels'
import { gardenMapGroups, gardenMapSize } from '../../../shared/garden-layout'

type ParcelFormValues = {
  group: string
  name: string
  description: string
}

type EditorMode = 'view' | 'edit' | 'create'

const mapZones = [
  { group: 'Jardin des simples', label: 'Carré des simples', x: 77, y: 24, width: 142, height: 190, labelX: 148, labelY: 52, labelAnchor: 'middle' },
  { group: '2', label: 'Groupe 2', x: 225, y: 24, width: 278, height: 220, labelX: 364, labelY: 17, labelAnchor: 'middle' },
  { group: '3', label: 'Groupe 3', x: 69, y: 270, width: 436, height: 195, labelX: 12, labelY: 376, labelAnchor: 'start' },
  { group: '4', label: 'Groupe 4', x: 69, y: 485, width: 436, height: 255, labelX: 12, labelY: 620, labelAnchor: 'start' },
  { group: '1', label: 'Groupe 1', x: 515, y: 24, width: 236, height: 676, labelX: 633, labelY: 731, labelAnchor: 'middle' },
]

function getNextMapPosition(parcels: Parcel[]): ParcelMapPosition {
  const lastParcelBottom = parcels.reduce<number>(
    (bottom, parcel) => Math.max(bottom, parcel.mapY + parcel.mapHeight),
    gardenMapSize.height,
  )

  return {
    mapX: 145,
    mapY: Math.max(gardenMapSize.height + 20, lastParcelBottom + 20),
    mapWidth: 180,
    mapHeight: 18,
  }
}

function getParcelLabel(parcel: Parcel) {
  return parcel.group === 'Jardin des simples'
    ? parcel.name
    : `Groupe ${parcel.group} · ${parcel.name}`
}

function ParcelMapPage() {
  const [parcels, setParcels] = useState<Parcel[]>([])
  const [selectedParcelId, setSelectedParcelId] = useState<number | null>(null)
  const [editorMode, setEditorMode] = useState<EditorMode>('view')
  const [form, setForm] = useState<ParcelFormValues>({ group: '1', name: '', description: '' })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [busyParcelId, setBusyParcelId] = useState<number | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    window.gardenApi.listParcels()
      .then((loadedParcels) => {
        if (!cancelled) setParcels(loadedParcels)
      })
      .catch((cause: unknown) => {
        console.error('Erreur lors du chargement des planches', cause)
        if (!cancelled) {
          setPageError(cause instanceof Error ? cause.message : 'Impossible de charger les planches.')
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const groups = useMemo(
    () => Array.from(new Set([...gardenMapGroups, ...parcels.map((parcel) => parcel.group)])),
    [parcels],
  )
  const selectedParcel = parcels.find((parcel) => parcel.id === selectedParcelId) ?? null
  const mapHeight = Math.max(
    gardenMapSize.height,
    ...parcels.map((parcel) => parcel.mapY + parcel.mapHeight + 20),
  )
  const extensionParcels = parcels.filter((parcel) => parcel.mapY >= gardenMapSize.height)

  function selectParcel(parcel: Parcel) {
    setSelectedParcelId(parcel.id)
    setEditorMode('view')
    setActionError(null)
  }

  function startCreate() {
    setSelectedParcelId(null)
    setEditorMode('create')
    setForm({ group: groups[0] ?? '1', name: '', description: '' })
    setActionError(null)
  }

  function startEdit() {
    if (!selectedParcel) return
    setForm({
      group: selectedParcel.group,
      name: selectedParcel.name,
      description: selectedParcel.description ?? '',
    })
    setEditorMode('edit')
    setActionError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving) return

    const parcelToUpdate = editorMode === 'edit' ? selectedParcel : null
    if (editorMode === 'edit' && !parcelToUpdate) return

    setActionError(null)
    setIsSaving(true)
    try {
      const position = parcelToUpdate && parcelToUpdate.group === form.group
        ? {
            mapX: parcelToUpdate.mapX,
            mapY: parcelToUpdate.mapY,
            mapWidth: parcelToUpdate.mapWidth,
            mapHeight: parcelToUpdate.mapHeight,
          }
        : getNextMapPosition(parcels)
      const input: NewParcel = {
        group: form.group,
        name: form.name,
        description: form.description.trim() || null,
        ...position,
      }

      const savedParcel = parcelToUpdate
        ? await window.gardenApi.updateParcel(parcelToUpdate.id, input)
        : await window.gardenApi.createParcel(input)

      setParcels((current) =>
        parcelToUpdate
          ? current.map((parcel) => parcel.id === savedParcel.id ? savedParcel : parcel)
          : [...current, savedParcel],
      )
      setSelectedParcelId(savedParcel.id)
      setEditorMode('view')
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'Impossible d’enregistrer cette planche.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!selectedParcel || busyParcelId !== null) return
    const confirmed = window.confirm(
      `Supprimer la planche ${selectedParcel.name} du groupe ${selectedParcel.group} ?`,
    )
    if (!confirmed) return

    setActionError(null)
    setBusyParcelId(selectedParcel.id)
    try {
      await window.gardenApi.deleteParcel(selectedParcel.id)
      setParcels((current) => current.filter((parcel) => parcel.id !== selectedParcel.id))
      setSelectedParcelId(null)
      setEditorMode('view')
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'Impossible de supprimer cette planche.',
      )
    } finally {
      setBusyParcelId(null)
    }
  }

  function handleParcelKeyDown(event: KeyboardEvent<SVGGElement>, parcel: Parcel) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectParcel(parcel)
    }
  }

  function cancelEditing() {
    setEditorMode('view')
    setActionError(null)
  }

  return (
    <main className="page-content parcel-map-page">
      <div className="parcel-map-toolbar">
        <span>{parcels.length} planche{parcels.length !== 1 ? 's' : ''}</span>
        <button className="primary-button" type="button" onClick={startCreate} disabled={isLoading}>
          Ajouter une planche
        </button>
      </div>

      {pageError && <p className="error-message" role="alert">{pageError}</p>}

      <div className="parcel-map-layout">
        <section className="parcel-map-panel" aria-label="Plan interactif du jardin">
          {isLoading ? (
            <p className="empty-state">Chargement du plan…</p>
          ) : pageError ? (
            <p className="empty-state">Le plan n’est pas disponible.</p>
          ) : (
            <div className="parcel-map-scroll">
              <svg
                className="garden-map"
                viewBox={`0 0 ${gardenMapSize.width} ${mapHeight}`}
                role="group"
                aria-label="Plan interactif des planches du jardin"
              >
                <rect
                  className="garden-map-background"
                  x="0"
                  y="0"
                  width={gardenMapSize.width}
                  height={mapHeight}
                  rx="12"
                />
                {mapZones.map((zone) => (
                  <g key={zone.group} aria-hidden="true">
                    <rect
                      className="garden-map-zone"
                      x={zone.x}
                      y={zone.y}
                      width={zone.width}
                      height={zone.height}
                      rx="5"
                    />
                    <text
                      className={`garden-map-zone-label ${zone.labelAnchor === 'start' ? 'outside' : ''}`}
                      x={zone.labelX}
                      y={zone.labelY}
                    >
                      {zone.label}
                    </text>
                  </g>
                ))}
                {extensionParcels.length > 0 && (
                  <g aria-hidden="true">
                    <line
                      className="garden-map-extension-rule"
                      x1="20"
                      y1={gardenMapSize.height}
                      x2={gardenMapSize.width - 20}
                      y2={gardenMapSize.height}
                    />
                    <text className="garden-map-extension-label" x="22" y={gardenMapSize.height + 15}>
                      Ajouts
                    </text>
                  </g>
                )}
                {parcels.map((parcel) => {
                  const selected = parcel.id === selectedParcelId
                  const fontSize = Math.min(13, Math.max(9, parcel.mapWidth * 0.55))
                  const label = parcel.mapY >= gardenMapSize.height
                    ? `${parcel.group} · ${parcel.name}`
                    : parcel.name
                  return (
                    <g
                      className={`garden-map-parcel ${selected ? 'selected' : ''}`}
                      key={parcel.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${getParcelLabel(parcel)}${parcel.description ? ` : ${parcel.description}` : ''}`}
                      aria-pressed={selected}
                      onClick={() => selectParcel(parcel)}
                      onKeyDown={(event) => handleParcelKeyDown(event, parcel)}
                    >
                      <title>{getParcelLabel(parcel)}</title>
                      <rect
                        x={parcel.mapX}
                        y={parcel.mapY}
                        width={parcel.mapWidth}
                        height={parcel.mapHeight}
                        rx="2"
                      />
                      <text
                        x={parcel.mapX + parcel.mapWidth / 2}
                        y={parcel.mapY + parcel.mapHeight / 2}
                        fontSize={fontSize}
                      >
                        {label}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          )}
        </section>

        <aside className="parcel-editor-panel" aria-label="Détails de la planche">
          {editorMode === 'create' || editorMode === 'edit' ? (
            <form className="parcel-editor-form" onSubmit={(event) => void handleSubmit(event)}>
              <h2>{editorMode === 'create' ? 'Nouvelle planche' : 'Modifier la planche'}</h2>
              <label>
                Groupe
                <select
                  required
                  value={form.group}
                  onChange={(event) => setForm((current) => ({ ...current, group: event.target.value }))}
                >
                  {groups.map((group) => (
                    <option key={group} value={group}>
                      {group === 'Jardin des simples' ? 'Carré des simples' : `Groupe ${group}`}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Nom de la planche
                <input
                  autoFocus
                  required
                  maxLength={60}
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label>
                Description <span className="optional">Facultatif</span>
                <textarea
                  maxLength={500}
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                />
              </label>
              {editorMode === 'create' && (
                <p className="parcel-editor-hint">
                  La nouvelle planche sera ajoutée dans la zone d’extension du plan.
                </p>
              )}
              {editorMode === 'edit' && selectedParcel && form.group !== selectedParcel.group && (
                <p className="parcel-editor-hint">
                  Changer de groupe déplacera la planche dans la zone d’extension du plan.
                </p>
              )}
              {actionError && <p className="error-message" role="alert">{actionError}</p>}
              <div className="parcel-editor-actions">
                <button className="secondary-button" type="button" onClick={cancelEditing}>
                  Annuler
                </button>
                <button className="primary-button" type="submit" disabled={isSaving}>
                  {isSaving ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          ) : selectedParcel ? (
            <div className="parcel-details">
              <p className="eyebrow">
                {selectedParcel.group === 'Jardin des simples'
                  ? 'CARRÉ DES SIMPLES'
                  : `GROUPE ${selectedParcel.group}`}
              </p>
              <h2>{selectedParcel.name}</h2>
              <p>{selectedParcel.description || 'Aucune description.'}</p>
              {actionError && <p className="error-message" role="alert">{actionError}</p>}
              <div className="parcel-editor-actions">
                <button className="secondary-button" type="button" onClick={startEdit}>
                  Modifier
                </button>
                <button
                  className="parcel-delete-button"
                  type="button"
                  disabled={busyParcelId === selectedParcel.id}
                  onClick={() => void handleDelete()}
                >
                  {busyParcelId === selectedParcel.id ? 'Suppression…' : 'Supprimer'}
                </button>
              </div>
            </div>
          ) : (
            <div className="parcel-editor-empty">
              <h2>Choisissez une planche</h2>
              <p>
                Cliquez sur une forme du plan pour afficher ses détails, ou ajoutez une nouvelle planche.
              </p>
              {actionError && <p className="error-message" role="alert">{actionError}</p>}
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}

export default ParcelMapPage

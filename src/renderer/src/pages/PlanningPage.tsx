import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Parcel } from '../../../main/parcel-ipc'
import type { Plant } from '../../../main/plant-ipc'
import type { Planting } from '../../../shared/plantings'
import {
  getCurrentWeekStart,
  getWeekEndDateForWeek,
  getWeekSpan,
  getWeeksForYearWindow,
  getWeekStartForDate,
} from '../lib/weeks'

type PlantingFertilization = {
  fumier: boolean
  broyat: boolean
  autre: boolean
  autreDetails: string
}

type PlantingFormValues = {
  plantId: string
  parcelId: string
  startDate: string
  endDate: string
  quantity: string
  fertilization: PlantingFertilization
}

type DisplayPlanting = {
  planting: Planting
  parcel: Parcel
  plant: Plant
}

type DisplayPlantingRow = {
  plant: Plant
  plantings: DisplayPlanting[]
  lastWeekEnd: string
}

const yearCount = 3
const weekColumnWidth = 36
const labelColumnWidth = 190

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const monthYearFormatter = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00.000Z`))
}

function parseFertilization(value: string | null): PlantingFertilization {
  const parts = value?.split(';').map((part) => part.trim()).filter(Boolean) ?? []
  const normalizedParts = parts.map((part) => part.toLocaleLowerCase('fr-FR'))
  const otherPrefix = /^autre\s*:\s*/i
  const explicitOther = parts.find((part) => otherPrefix.test(part))
  const legacyOtherParts = parts.filter((_, index) =>
    normalizedParts[index] !== 'engrais'
    && normalizedParts[index] !== 'fumier'
    && normalizedParts[index] !== 'broyat'
    && normalizedParts[index] !== 'autre'
    && !otherPrefix.test(parts[index]),
  )
  const otherDetails = [
    ...(explicitOther ? [explicitOther.replace(otherPrefix, '')] : []),
    ...legacyOtherParts,
  ].filter(Boolean)

  return {
    fumier: normalizedParts.includes('fumier') || normalizedParts.includes('engrais'),
    broyat: normalizedParts.includes('broyat'),
    autre: Boolean(explicitOther) || normalizedParts.includes('autre') || legacyOtherParts.length > 0,
    autreDetails: otherDetails.join('; '),
  }
}

function serializeFertilization(fertilization: PlantingFertilization) {
  return [
    ...(fertilization.fumier ? ['Fumier'] : []),
    ...(fertilization.broyat ? ['Broyat'] : []),
    ...(fertilization.autre ? [`Autre : ${fertilization.autreDetails.trim()}`] : []),
  ].join('; ')
}

function PlanningPage() {
  const [startYear, setStartYear] = useState(2025)
  const [parcels, setParcels] = useState<Parcel[]>([])
  const [plants, setPlants] = useState<Plant[]>([])
  const [plantings, setPlantings] = useState<Planting[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedGroups, setSelectedGroups] = useState<Set<string> | null>(null)
  const [selectedParcelIds, setSelectedParcelIds] = useState<Set<number> | null>(null)
  const [parcelSearch, setParcelSearch] = useState('')
  const [editingPlanting, setEditingPlanting] = useState<Planting | null>(null)
  const [isPlantingDialogOpen, setIsPlantingDialogOpen] = useState(false)
  const [isSavingPlanting, setIsSavingPlanting] = useState(false)
  const [isDeletingPlanting, setIsDeletingPlanting] = useState(false)
  const [plantingDialogError, setPlantingDialogError] = useState<string | null>(null)
  const [plantingForm, setPlantingForm] = useState<PlantingFormValues>({
    plantId: '',
    parcelId: '',
    startDate: '',
    endDate: '',
    quantity: '',
    fertilization: { fumier: false, broyat: false, autre: false, autreDetails: '' },
  })
  const dialogRef = useRef<HTMLDialogElement>(null)
  const parcelFilterRef = useRef<HTMLDetailsElement>(null)
  const timelineScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([
      window.gardenApi.listParcels(),
      window.gardenApi.listPlants(),
      window.gardenApi.listPlantings(),
    ])
      .then(([loadedParcels, loadedPlants, loadedPlantings]) => {
        if (cancelled) return
        setParcels(loadedParcels)
        setPlants(loadedPlants)
        setPlantings(loadedPlantings)
      })
      .catch((cause: unknown) => {
        console.error('Erreur lors du chargement du planning', cause)
        if (cancelled) return
        setError(cause instanceof Error ? cause.message : 'Impossible de charger le planning.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const weeks = useMemo(() => getWeeksForYearWindow(startYear, yearCount), [startYear])
  const currentWeekStart = getCurrentWeekStart()

  useEffect(() => {
    const dialog = dialogRef.current
    if (isPlantingDialogOpen && dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [isPlantingDialogOpen])

  useEffect(() => {
    function closeParcelFilterOnOutsidePointerDown(event: PointerEvent) {
      const filter = parcelFilterRef.current
      if (filter?.open && event.target instanceof Node && !filter.contains(event.target)) {
        filter.open = false
      }
    }

    document.addEventListener('pointerdown', closeParcelFilterOnOutsidePointerDown)
    return () => {
      document.removeEventListener('pointerdown', closeParcelFilterOnOutsidePointerDown)
    }
  }, [])

  const groupNames = useMemo(
    () => Array.from(new Set(parcels.map((parcel) => parcel.group))),
    [parcels],
  )
  const groupFilteredParcels = useMemo(
    () => parcels.filter((parcel) => selectedGroups === null || selectedGroups.has(parcel.group)),
    [parcels, selectedGroups],
  )
  const visibleParcels = useMemo(
    () =>
      groupFilteredParcels.filter(
        (parcel) => selectedParcelIds === null || selectedParcelIds.has(parcel.id),
      ),
    [groupFilteredParcels, selectedParcelIds],
  )
  const periodPlantings = useMemo(() => {
    const plantsById = new Map(plants.map((plant) => [plant.id, plant]))
    const parcelsById = new Map(parcels.map((parcel) => [parcel.id, parcel]))

    return plantings.flatMap((planting): DisplayPlanting[] => {
      if (!getWeekSpan(weeks, planting.weekStart, planting.weekEnd)) return []

      const plant = plantsById.get(planting.plantId)
      const parcel = parcelsById.get(planting.parcelId)
      return plant && parcel ? [{ planting, plant, parcel }] : []
    })
  }, [parcels, plants, plantings, weeks])

  const visibleGroups = useMemo(
    () =>
      groupNames
        .filter((group) => selectedGroups === null || selectedGroups.has(group))
        .map((group) => ({
          name: group,
          rows: visibleParcels
            .filter((parcel) => parcel.group === group)
            .map((parcel) => {
              const parcelPlantings = periodPlantings
                .filter((item) => item.parcel.id === parcel.id)
                .sort((a, b) => a.planting.weekStart.localeCompare(b.planting.weekStart))
              const plantingRows: DisplayPlantingRow[] = []

              for (const item of parcelPlantings) {
                const row = plantingRows.find(
                  (candidate) =>
                    candidate.plant.id === item.plant.id
                    && candidate.lastWeekEnd < item.planting.weekStart,
                )

                if (row) {
                  row.plantings.push(item)
                  row.lastWeekEnd = item.planting.weekEnd
                } else {
                  plantingRows.push({
                    plant: item.plant,
                    plantings: [item],
                    lastWeekEnd: item.planting.weekEnd,
                  })
                }
              }

              return { parcel, plantingRows }
            })
            .filter((row) => row.plantingRows.length > 0),
        }))
        .filter((group) => group.rows.length > 0),
    [groupNames, periodPlantings, selectedGroups, visibleParcels],
  )

  const parcelSearchResults = useMemo(() => {
    const query = parcelSearch.trim().toLocaleLowerCase('fr-FR')
    return groupFilteredParcels.filter((parcel) => {
      const label = `${parcel.group} ${parcel.name} ${parcel.description ?? ''}`
      return label.toLocaleLowerCase('fr-FR').includes(query)
    })
  }, [groupFilteredParcels, parcelSearch])

  const monthGroups = useMemo(() => {
    const groups: { key: string; label: string; weekCount: number }[] = []
    for (const week of weeks) {
      const key = week.start.slice(0, 7)
      const currentGroup = groups[groups.length - 1]

      if (currentGroup?.key === key) {
        currentGroup.weekCount += 1
      } else {
        groups.push({
          key,
          label: monthYearFormatter.format(new Date(`${week.start}T00:00:00.000Z`)),
          weekCount: 1,
        })
      }
    }
    return groups
  }, [weeks])

  function toggleGroup(group: string) {
    setSelectedGroups((current) => {
      if (current === null) {
        return groupNames.length === 1 ? null : new Set([group])
      }

      const next = new Set(current)
      if (next.has(group)) next.delete(group)
      else next.add(group)
      return next.size === groupNames.length ? null : next
    })
  }

  function toggleParcel(parcelId: number) {
    setSelectedParcelIds((current) => {
      const next = new Set(current ?? parcels.map((parcel) => parcel.id))
      if (next.has(parcelId)) next.delete(parcelId)
      else next.add(parcelId)
      return next.size === parcels.length ? null : next
    })
  }

  function scrollToNextPlanting(plantingIds: number[]) {
    const timeline = timelineScrollRef.current
    if (!timeline) return

    const plantingButtons = Array.from(
      timeline.querySelectorAll<HTMLButtonElement>('.planting-bar'),
    )
      .filter((button) => plantingIds.includes(Number(button.dataset.plantingId)))
      .sort((a, b) => (a.dataset.weekStart ?? '').localeCompare(b.dataset.weekStart ?? ''))
    const timelineBounds = timeline.getBoundingClientRect()
    const visibleRight = timelineBounds.left + timeline.clientLeft + timeline.clientWidth
    const nextPlanting = plantingButtons.find(
      (button) => button.getBoundingClientRect().left >= visibleRight,
    ) ?? plantingButtons[0]

    if (!nextPlanting) return

    const plantingLeft = timeline.scrollLeft
      + nextPlanting.getBoundingClientRect().left
      - timelineBounds.left
      - timeline.clientLeft
    timeline.scrollTo({
      left: Math.max(0, plantingLeft - labelColumnWidth - 12),
      behavior: 'smooth',
    })
  }

  function openCreateDialog() {
    const initialWeek = weeks.find((week) => week.start === currentWeekStart) ?? weeks[0]
    if (!initialWeek) {
      return
    }

    setEditingPlanting(null)
    setPlantingForm({
      plantId: '',
      parcelId: '',
      startDate: initialWeek.start,
      endDate: getWeekEndDateForWeek(initialWeek.start),
      quantity: '',
      fertilization: { fumier: false, broyat: false, autre: false, autreDetails: '' },
    })
    setPlantingDialogError(null)
    setIsPlantingDialogOpen(true)
  }

  function openEditDialog(planting: Planting) {
    setEditingPlanting(planting)
    setPlantingForm({
      plantId: String(planting.plantId),
      parcelId: String(planting.parcelId),
      startDate: planting.weekStart,
      endDate: getWeekEndDateForWeek(planting.weekEnd),
      quantity: planting.quantity?.toString() ?? '',
      fertilization: parseFertilization(planting.fertilization),
    })
    setPlantingDialogError(null)
    setIsPlantingDialogOpen(true)
  }

  function closePlantingDialog() {
    const dialog = dialogRef.current
    if (dialog?.open) {
      dialog.close()
    } else {
      setIsPlantingDialogOpen(false)
    }
  }

  async function handleSavePlanting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSavingPlanting) return

    if (
      !plantingForm.startDate
      || !plantingForm.endDate
      || plantingForm.endDate < plantingForm.startDate
    ) {
      setPlantingDialogError('La date de fin doit être égale ou postérieure à la date de début.')
      return
    }

    const quantity = plantingForm.quantity.trim()
      ? Number(plantingForm.quantity)
      : undefined
    if (quantity !== undefined && !Number.isFinite(quantity)) {
      setPlantingDialogError('La quantité doit être un nombre valide.')
      return
    }

    const otherDetails = plantingForm.fertilization.autreDetails.trim()
    if (plantingForm.fertilization.autre && !otherDetails) {
      setPlantingDialogError('Précisez la fertilisation sélectionnée sous « Autre ».')
      return
    }

    const fertilization = serializeFertilization({
      ...plantingForm.fertilization,
      autreDetails: otherDetails,
    })

    setIsSavingPlanting(true)
    setPlantingDialogError(null)
    try {
      const input = {
        plantId: Number(plantingForm.plantId),
        parcelId: Number(plantingForm.parcelId),
        weekStart: getWeekStartForDate(plantingForm.startDate),
        weekEnd: getWeekStartForDate(plantingForm.endDate),
        quantity: quantity ?? null,
        fertilization: fertilization || null,
      }

      if (editingPlanting) {
        const updatedPlanting = await window.gardenApi.updatePlanting(editingPlanting.id, input)
        setPlantings((current) =>
          current.map((planting) => planting.id === updatedPlanting.id ? updatedPlanting : planting),
        )
      } else {
        const newPlanting = await window.gardenApi.createPlanting(input)
        setPlantings((current) => [...current, newPlanting])
      }
      closePlantingDialog()
    } catch (cause) {
      console.error("Erreur lors de l'enregistrement de la plantation", cause)
      setPlantingDialogError(
        cause instanceof Error ? cause.message : "Impossible d'enregistrer la plantation.",
      )
    } finally {
      setIsSavingPlanting(false)
    }
  }

  async function handleDeletePlanting() {
    if (!editingPlanting || isDeletingPlanting) return
    const plantName = plants.find((plant) => plant.id === editingPlanting.plantId)?.name
      ?? 'cette plante'
    if (!window.confirm(`Supprimer la plantation de ${plantName} ?`)) return

    setIsDeletingPlanting(true)
    setPlantingDialogError(null)
    try {
      await window.gardenApi.deletePlanting(editingPlanting.id)
      setPlantings((current) =>
        current.filter((planting) => planting.id !== editingPlanting.id),
      )
      closePlantingDialog()
    } catch (cause) {
      console.error('Erreur lors de la suppression de la plantation', cause)
      setPlantingDialogError(
        cause instanceof Error ? cause.message : 'Impossible de supprimer la plantation.',
      )
    } finally {
      setIsDeletingPlanting(false)
    }
  }

  const gridWidth = labelColumnWidth + weeks.length * weekColumnWidth
  const visiblePlantingCount = visibleGroups.reduce(
    (total, group) =>
      total
      + group.rows.reduce(
        (count, row) =>
          count + row.plantingRows.reduce((rowCount, plantingRow) => rowCount + plantingRow.plantings.length, 0),
        0,
      ),
    0,
  )

  return (
    <main className="page-content planning-page">
      <section className="planning-controls" aria-label="Filtres et période du planning">
        <div className="period-controls" aria-label="Période affichée">
          <button
            className="period-arrow"
            type="button"
            aria-label="Afficher la période précédente d’un an"
            title="Reculer d’un an"
            onClick={() => setStartYear((year) => year - 1)}
          >
            ←
          </button>
          <strong>{startYear} – {startYear + yearCount - 1}</strong>
          <button
            className="period-arrow"
            type="button"
            aria-label="Afficher la période suivante d’un an"
            title="Avancer d’un an"
            onClick={() => setStartYear((year) => year + 1)}
          >
            →
          </button>
          <button
            className="today-button"
            type="button"
            onClick={() => setStartYear(new Date().getFullYear())}
          >
            Aujourd’hui
          </button>
        </div>

        <div className="filter-groups">
          <span className="filter-label">Groupes</span>
          <div className="group-filter" role="group" aria-label="Filtrer par groupe">
            <button
              className={`filter-chip ${selectedGroups === null ? 'selected' : ''}`}
              type="button"
              aria-pressed={selectedGroups === null}
              onClick={() => setSelectedGroups(null)}
            >
              Tous
            </button>
            {groupNames.map((group) => {
              const selected = selectedGroups === null || selectedGroups.has(group)
              return (
                <button
                  className={`filter-chip ${selected ? 'selected' : ''}`}
                  key={group}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleGroup(group)}
                >
                  {group}
                </button>
              )
            })}
          </div>

          <details className="parcel-filter" ref={parcelFilterRef}>
            <summary>
              Planches <span>{visibleParcels.length} / {groupFilteredParcels.length}</span>
            </summary>
            <div className="parcel-filter-panel">
              <input
                aria-label="Rechercher une planche"
                placeholder="Rechercher une planche"
                type="search"
                value={parcelSearch}
                onChange={(event) => setParcelSearch(event.target.value)}
              />
              <div className="parcel-filter-actions">
                <button type="button" onClick={() => setSelectedParcelIds(null)}>
                  Tout sélectionner
                </button>
                <button type="button" onClick={() => setSelectedParcelIds(new Set())}>
                  Tout désélectionner
                </button>
              </div>
              <div className="parcel-options">
                {parcelSearchResults.map((parcel) => (
                  <label className="parcel-option" key={parcel.id}>
                    <input
                      type="checkbox"
                      checked={selectedParcelIds === null || selectedParcelIds.has(parcel.id)}
                      onChange={() => toggleParcel(parcel.id)}
                    />
                    <span>{parcel.group} · {parcel.name}</span>
                  </label>
                ))}
                {parcelSearchResults.length === 0 && (
                  <p className="parcel-search-empty">Aucune planche trouvée.</p>
                )}
              </div>
            </div>
          </details>
          <button
            className="secondary-button"
            type="button"
            aria-haspopup="dialog"
            disabled={loading}
            onClick={openCreateDialog}
          >
            Nouvelle plantation
          </button>
        </div>
      </section>

      <div className="timeline-summary">
        <span>
          {visiblePlantingCount} plantation{visiblePlantingCount !== 1 ? 's' : ''} affichée
          {visiblePlantingCount !== 1 ? 's' : ''}
        </span>
        <span>Les semaines sont datées à partir du lundi.</span>
      </div>

      <div
        className="timeline-scroll"
        ref={timelineScrollRef}
        role="region"
        aria-label="Planning hebdomadaire des planches"
      >
        {loading ? (
          <p className="timeline-message">Chargement du planning…</p>
        ) : error ? (
          <p className="timeline-message error-message" role="alert">{error}</p>
        ) : visibleGroups.length === 0 ? (
          <div className="timeline-empty">
            <strong>Aucune plantation sur cette période.</strong>
            <span>Essayez une autre période ou modifiez les filtres de groupes et de planches.</span>
          </div>
        ) : (
          <div className="timeline-grid" style={{ width: gridWidth }}>
            <div
              className="timeline-header"
              style={{ gridTemplateColumns: `${labelColumnWidth}px ${weeks.length * weekColumnWidth}px` }}
            >
              <div className="timeline-header-label">Planche / culture</div>
              <div className="timeline-date-area">
                <div className="timeline-months">
                  {monthGroups.map(({ key, label, weekCount }) => (
                    <div className="timeline-month" key={key} style={{ width: weekCount * weekColumnWidth }}>
                      {label}
                    </div>
                  ))}
                </div>
                <div className="timeline-weeks">
                  {weeks.map((week) => (
                    <div
                      className={`timeline-week ${week.start === currentWeekStart ? 'current-week' : ''}`}
                      key={week.start}
                      title={`Semaine ${week.weekNumber}, ${week.isoYear} · ${formatDate(week.start)}`}
                    >
                      S{String(week.weekNumber).padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {visibleGroups.map((group) => (
              <section className="timeline-group" key={group.name}>
                <div
                  className="timeline-group-heading"
                  style={{ gridTemplateColumns: `${labelColumnWidth}px ${weeks.length * weekColumnWidth}px` }}
                >
                  <div className="timeline-group-label">Groupe {group.name}</div>
                  <div className="timeline-group-track" />
                </div>
                {group.rows.map(({ parcel, plantingRows }) => (
                  <div className="timeline-parcel" key={parcel.id}>
                    <div
                      className="timeline-parcel-row"
                      style={{ gridTemplateColumns: `${labelColumnWidth}px ${weeks.length * weekColumnWidth}px` }}
                    >
                      <div className="timeline-parcel-label" title={parcel.description ?? undefined}>
                        Planche <strong>{parcel.name}</strong>
                      </div>
                      <div className="timeline-parcel-track" />
                    </div>
                    {plantingRows.map(({ plant, plantings: rowPlantings }) => {
                      const variety = plant.variety ? ` — ${plant.variety}` : ''
                      const plantingLabel = `${plant.name}${variety}`
                      return (
                        <div
                          className="timeline-plant-row"
                          key={`${plant.id}-${rowPlantings[0].planting.id}`}
                          style={{ gridTemplateColumns: `${labelColumnWidth}px ${weeks.length * weekColumnWidth}px` }}
                        >
                          <button
                            className="timeline-row-label"
                            type="button"
                            title={`Afficher la prochaine plantation de ${plantingLabel} sur cette ligne`}
                            aria-label={`Afficher la prochaine plantation de ${plantingLabel} sur cette ligne`}
                            onClick={() =>
                              scrollToNextPlanting(rowPlantings.map(({ planting }) => planting.id))
                            }
                          >
                            <span>{plantingLabel}</span>
                          </button>
                          <div className="timeline-track">
                            {rowPlantings.map(({ planting }) => {
                              const span = getWeekSpan(weeks, planting.weekStart, planting.weekEnd)
                              if (!span) return null
                              return (
                                <button
                                  className="planting-bar"
                                  key={planting.id}
                                  type="button"
                                  aria-haspopup="dialog"
                                  data-planting-id={planting.id}
                                  data-week-start={planting.weekStart}
                                  style={{
                                    left: span.startIndex * weekColumnWidth + 3,
                                    width: span.length * weekColumnWidth - 6,
                                  }}
                                  title={`${plantingLabel} · du ${formatDate(planting.weekStart)} au ${formatDate(planting.weekEnd)}`}
                                  aria-label={`${plantingLabel}, du ${formatDate(planting.weekStart)} au ${formatDate(planting.weekEnd)}`}
                                  onClick={() => openEditDialog(planting)}
                                >
                                  <span>{plantingLabel}</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </section>
            ))}
          </div>
        )}
      </div>

      {isPlantingDialogOpen && (
        <dialog
          className="planting-dialog"
          ref={dialogRef}
          aria-labelledby="planting-dialog-title"
          onClose={() => setIsPlantingDialogOpen(false)}
          onCancel={(event) => {
            if (isSavingPlanting || isDeletingPlanting) event.preventDefault()
          }}
          onClick={(event) => {
            if (
              event.target === event.currentTarget
              && !isSavingPlanting
              && !isDeletingPlanting
            ) {
              closePlantingDialog()
            }
          }}
        >
          <div className="planting-dialog-content">
            <header className="planting-dialog-header">
              <div>
                <p className="eyebrow">PLANNING</p>
                <h2 id="planting-dialog-title">
                  {editingPlanting ? 'Modifier la plantation' : 'Nouvelle plantation'}
                </h2>
              </div>
              <button
                className="dialog-close"
                type="button"
                aria-label="Fermer"
                disabled={isSavingPlanting || isDeletingPlanting}
                onClick={closePlantingDialog}
              >
                ×
              </button>
            </header>

            <form className="planting-form" onSubmit={handleSavePlanting}>
              {plants.length === 0 && (
                <p className="dialog-notice">
                  Aucune plante dans le catalogue. Ajoutez-en depuis la page « Plantes ».
                </p>
              )}
              {parcels.length === 0 && (
                <p className="dialog-notice">Aucune planche n’est disponible.</p>
              )}

              <label>
                Plante
                <select
                  required
                  value={plantingForm.plantId}
                  onChange={(event) =>
                    setPlantingForm((current) => ({ ...current, plantId: event.target.value }))
                  }
                >
                  <option value="">Choisir une plante</option>
                  {plants.map((plant) => (
                    <option key={plant.id} value={plant.id}>
                      {plant.name}{plant.variety ? ` — ${plant.variety}` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Planche
                <select
                  required
                  value={plantingForm.parcelId}
                  onChange={(event) =>
                    setPlantingForm((current) => ({ ...current, parcelId: event.target.value }))
                  }
                >
                  <option value="">Choisir une planche</option>
                  {groupNames.map((group) => (
                    <optgroup key={group} label={`Groupe ${group}`}>
                      {parcels
                        .filter((parcel) => parcel.group === group)
                        .map((parcel) => (
                          <option key={parcel.id} value={parcel.id}>
                            Planche {parcel.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <div className="planting-date-fields">
                <label>
                  Date de début
                  <input
                    type="date"
                    required
                    value={plantingForm.startDate}
                    onChange={(event) => {
                      const startDate = event.target.value
                      setPlantingForm((current) => ({
                        ...current,
                        startDate,
                        endDate: current.endDate < startDate ? startDate : current.endDate,
                      }))
                    }}
                  />
                </label>
                <label>
                  Date de fin
                  <input
                    type="date"
                    required
                    min={plantingForm.startDate}
                    value={plantingForm.endDate}
                    onChange={(event) =>
                      setPlantingForm((current) => ({ ...current, endDate: event.target.value }))
                    }
                  />
                </label>
              </div>

              <label>
                Quantité <span className="optional">(facultatif)</span>
                <input
                  type="number"
                  step="any"
                  value={plantingForm.quantity}
                  onChange={(event) =>
                    setPlantingForm((current) => ({ ...current, quantity: event.target.value }))
                  }
                />
              </label>

              <fieldset className="fertilization-fieldset">
                <legend>
                  Fertilisation <span className="optional">(facultatif)</span>
                </legend>
                <div className="fertilization-options">
                  <label className="fertilization-option">
                    <input
                      type="checkbox"
                      checked={plantingForm.fertilization.fumier}
                      onChange={(event) =>
                        setPlantingForm((current) => ({
                          ...current,
                          fertilization: {
                            ...current.fertilization,
                            fumier: event.target.checked,
                          },
                        }))
                      }
                    />
                    <span>Fumier</span>
                  </label>
                  <label className="fertilization-option">
                    <input
                      type="checkbox"
                      checked={plantingForm.fertilization.broyat}
                      onChange={(event) =>
                        setPlantingForm((current) => ({
                          ...current,
                          fertilization: {
                            ...current.fertilization,
                            broyat: event.target.checked,
                          },
                        }))
                      }
                    />
                    <span>Broyat</span>
                  </label>
                  <label className="fertilization-option">
                    <input
                      type="checkbox"
                      checked={plantingForm.fertilization.autre}
                      onChange={(event) =>
                        setPlantingForm((current) => ({
                          ...current,
                          fertilization: {
                            ...current.fertilization,
                            autre: event.target.checked,
                          },
                        }))
                      }
                    />
                    <span>Autre</span>
                  </label>
                </div>
                {plantingForm.fertilization.autre && (
                  <label className="fertilization-other">
                    Précisez l’autre fertilisation
                    <input
                      required
                      value={plantingForm.fertilization.autreDetails}
                      onChange={(event) =>
                        setPlantingForm((current) => ({
                          ...current,
                          fertilization: {
                            ...current.fertilization,
                            autreDetails: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                )}
              </fieldset>

              {plantingDialogError && (
                <p className="error-message" role="alert">{plantingDialogError}</p>
              )}

              <div className="planting-dialog-actions">
                {editingPlanting && (
                  <button
                    className="delete-button"
                    type="button"
                    disabled={isSavingPlanting || isDeletingPlanting}
                    onClick={() => void handleDeletePlanting()}
                  >
                    {isDeletingPlanting ? 'Suppression…' : 'Supprimer'}
                  </button>
                )}
                <button
                  className="secondary-button"
                  type="button"
                  disabled={isSavingPlanting || isDeletingPlanting}
                  onClick={closePlantingDialog}
                >
                  Annuler
                </button>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={
                    isSavingPlanting
                    || isDeletingPlanting
                    || plants.length === 0
                    || parcels.length === 0
                  }
                >
                  {isSavingPlanting
                    ? 'Enregistrement…'
                    : editingPlanting
                      ? 'Enregistrer les modifications'
                      : 'Créer la plantation'}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </main>
  )
}

export default PlanningPage

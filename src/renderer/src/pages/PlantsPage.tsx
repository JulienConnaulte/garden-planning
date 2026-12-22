import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Plant } from '../../../main/plant-ipc'
import type { NewPlant } from '../../../shared/plants'

function PlantsPage() {
  const [plants, setPlants] = useState<Plant[]>([])
  const [name, setName] = useState('')
  const [variety, setVariety] = useState('')
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [editingPlantId, setEditingPlantId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editVariety, setEditVariety] = useState('')
  const [busyPlantId, setBusyPlantId] = useState<number | null>(null)

  useEffect(() => {
    window.gardenApi
      .listPlants()
      .then(setPlants)
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Impossible de charger le catalogue de plantes.',
        )
      })
      .finally(() => setIsLoading(false))
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    const input: NewPlant = { name, variety }

    try {
      await window.gardenApi.createPlant(input)
      setPlants(await window.gardenApi.listPlants())
      setName('')
      setVariety('')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible d'enregistrer ou d'actualiser le catalogue.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  function startEditing(plant: Plant) {
    setActionError('')
    setEditingPlantId(plant.id)
    setEditName(plant.name)
    setEditVariety(plant.variety ?? '')
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>, plantId: number) {
    event.preventDefault()
    setActionError('')
    setBusyPlantId(plantId)

    try {
      await window.gardenApi.updatePlant(plantId, { name: editName, variety: editVariety })
      setPlants(await window.gardenApi.listPlants())
      setEditingPlantId(null)
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'Impossible de modifier cette plante.',
      )
    } finally {
      setBusyPlantId(null)
    }
  }

  async function handleDelete(plant: Plant) {
    const confirmed = window.confirm(
      `Supprimer ${plant.name}${plant.variety ? ` — ${plant.variety}` : ''} ? Toutes ses plantations seront également supprimées.`,
    )
    if (!confirmed) return

    setActionError('')
    setBusyPlantId(plant.id)

    try {
      await window.gardenApi.deletePlant(plant.id)
      setPlants(await window.gardenApi.listPlants())
      if (editingPlantId === plant.id) setEditingPlantId(null)
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'Impossible de supprimer cette plante.',
      )
    } finally {
      setBusyPlantId(null)
    }
  }

  return (
    <main className="page-content">
      <header className="page-header">
        <p className="eyebrow">CATALOGUE</p>
        <h1>Plantes</h1>
        <p className="subtitle">
          Retrouvez les plantes et variétés disponibles pour votre jardin.
        </p>
      </header>

      <section className="content-grid">
        <form className="plant-form" onSubmit={handleSubmit}>
          <h2>Ajouter une plante</h2>
          <label>
            Nom de la plante
            <input
              autoFocus
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. : Tomate"
            />
          </label>
          <label>
            Variété <span className="optional">Facultatif</span>
            <input
              value={variety}
              onChange={(event) => setVariety(event.target.value)}
              placeholder="Ex. : Sungold"
            />
          </label>
          <button
            className="primary-button"
            type="submit"
            disabled={isSaving || busyPlantId !== null}
          >
            {isSaving ? 'Ajout en cours…' : 'Ajouter au catalogue'}
          </button>
          {error && <p className="error-message" role="alert">{error}</p>}
        </form>

        <section className="plant-list" aria-labelledby="plant-list-title">
          <div className="section-heading">
            <h2 id="plant-list-title">Votre catalogue</h2>
            <span className="plant-count" aria-label={`${plants.length} plantes`}>
              {plants.length}
            </span>
          </div>
          {actionError && <p className="error-message" role="alert">{actionError}</p>}
          {isLoading ? (
            <p className="empty-state">Chargement du catalogue…</p>
          ) : plants.length === 0 ? (
            <p className="empty-state">
              Aucune plante pour le moment. Ajoutez-en une pour commencer votre catalogue.
            </p>
          ) : (
            <ul>
              {plants.map((plant) => (
                <li className="plant-card" key={plant.id}>
                  {editingPlantId === plant.id ? (
                    <form
                      className="plant-edit-form"
                      onSubmit={(event) => handleUpdate(event, plant.id)}
                    >
                      <label>
                        Nom de la plante
                        <input
                          required
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                        />
                      </label>
                      <label>
                        Variété <span className="optional">Facultatif</span>
                        <input
                          value={editVariety}
                          onChange={(event) => setEditVariety(event.target.value)}
                        />
                      </label>
                      <div className="plant-edit-actions">
                        <button
                          className="secondary-button"
                          type="button"
                          disabled={busyPlantId !== null}
                          onClick={() => setEditingPlantId(null)}
                        >
                          Annuler
                        </button>
                        <button
                          className="primary-button"
                          type="submit"
                          disabled={busyPlantId !== null}
                        >
                          {busyPlantId === plant.id ? 'Enregistrement…' : 'Enregistrer'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="plant-card-info">
                        <strong>{plant.name}</strong>
                        {plant.variety && <span>{plant.variety}</span>}
                      </div>
                      <div className="plant-card-actions">
                        <button
                          className="secondary-button"
                          type="button"
                          disabled={busyPlantId !== null}
                          onClick={() => startEditing(plant)}
                        >
                          Modifier
                        </button>
                        <button
                          className="plant-delete-button"
                          type="button"
                          disabled={busyPlantId !== null}
                          onClick={() => handleDelete(plant)}
                        >
                          {busyPlantId === plant.id ? 'Suppression…' : 'Supprimer'}
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </main>
  )
}

export default PlantsPage

import { and, asc, eq } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { newParcelSchema, parcelIdSchema } from '../shared/parcels'
import type { Parcel } from '../shared/parcels'
import { getDatabase } from './database'
import { parcels, plantings } from './db/schema'

const parcelColumns = {
  id: parcels.id,
  group: parcels.group,
  name: parcels.name,
  description: parcels.description,
  mapX: parcels.mapX,
  mapY: parcels.mapY,
  mapWidth: parcels.mapWidth,
  mapHeight: parcels.mapHeight,
}

export function registerParcelIpcHandlers() {
  ipcMain.handle('parcels:list', (): Parcel[] => {
    return getDatabase()
      .select(parcelColumns)
      .from(parcels)
      .orderBy(asc(parcels.id))
      .all()
  })

  ipcMain.handle('parcels:create', (_event, value: unknown): Parcel => {
    const input = newParcelSchema.parse(value)
    const db = getDatabase()
    const duplicate = db
      .select({ id: parcels.id })
      .from(parcels)
      .where(and(eq(parcels.group, input.group), eq(parcels.name, input.name)))
      .get()
    if (duplicate) {
      throw new Error('Une planche porte déjà ce nom dans ce groupe.')
    }

    const [parcel] = db
      .insert(parcels)
      .values({
        ...input,
        description: input.description || null,
      })
      .returning(parcelColumns)
      .all()

    if (!parcel) {
      throw new Error("Impossible d'enregistrer la planche.")
    }

    return parcel
  })

  ipcMain.handle(
    'parcels:update',
    (_event, idValue: unknown, value: unknown): Parcel => {
      const id = parcelIdSchema.parse(idValue)
      const input = newParcelSchema.parse(value)
      const db = getDatabase()
      const duplicate = db
        .select({ id: parcels.id })
        .from(parcels)
        .where(and(eq(parcels.group, input.group), eq(parcels.name, input.name)))
        .get()
      if (duplicate && duplicate.id !== id) {
        throw new Error('Une planche porte déjà ce nom dans ce groupe.')
      }

      const [parcel] = db
        .update(parcels)
        .set({
          ...input,
          description: input.description || null,
        })
        .where(eq(parcels.id, id))
        .returning(parcelColumns)
        .all()

      if (!parcel) {
        throw new Error('Planche introuvable.')
      }

      return parcel
    },
  )

  ipcMain.handle('parcels:delete', (_event, idValue: unknown): void => {
    const id = parcelIdSchema.parse(idValue)
    const db = getDatabase()
    const planting = db
      .select({ id: plantings.id })
      .from(plantings)
      .where(eq(plantings.parcelId, id))
      .limit(1)
      .get()

    if (planting) {
      throw new Error(
        'Cette planche contient des plantations. Supprimez-les ou déplacez-les avant de supprimer la planche.',
      )
    }

    const [deletedParcel] = db
      .delete(parcels)
      .where(eq(parcels.id, id))
      .returning({ id: parcels.id })
      .all()

    if (!deletedParcel) {
      throw new Error('Planche introuvable.')
    }
  })
}

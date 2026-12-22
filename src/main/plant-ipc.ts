import { asc, eq } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDatabase } from './database'
import { plants, plantings } from './db/schema'
import { newPlantSchema, plantIdSchema } from '../shared/plants'

export interface Plant {
  id: number
  name: string
  variety: string | null
}

export function registerPlantIpcHandlers() {
  ipcMain.handle('plants:list', (): Plant[] => {
    return getDatabase()
      .select({
        id: plants.id,
        name: plants.name,
        variety: plants.variety,
      })
      .from(plants)
      .orderBy(asc(plants.name), asc(plants.variety))
      .all()
  })

  ipcMain.handle('plants:create', (_event, value: unknown): Plant => {
    const input = newPlantSchema.parse(value)
    const [plant] = getDatabase()
      .insert(plants)
      .values({
        name: input.name,
        variety: input.variety || null,
      })
      .returning({
        id: plants.id,
        name: plants.name,
        variety: plants.variety,
      })
      .all()

    if (!plant) {
      throw new Error("Impossible d'enregistrer la plante.")
    }

    return plant
  })

  ipcMain.handle('plants:update', (_event, idValue: unknown, value: unknown): Plant => {
    const id = plantIdSchema.parse(idValue)
    const input = newPlantSchema.parse(value)
    const [plant] = getDatabase()
      .update(plants)
      .set({
        name: input.name,
        variety: input.variety || null,
      })
      .where(eq(plants.id, id))
      .returning({
        id: plants.id,
        name: plants.name,
        variety: plants.variety,
      })
      .all()

    if (!plant) {
      throw new Error('Plante introuvable.')
    }

    return plant
  })

  ipcMain.handle('plants:delete', (_event, idValue: unknown): void => {
    const id = plantIdSchema.parse(idValue)
    const db = getDatabase()

    db.transaction((transaction) => {
      transaction.delete(plantings).where(eq(plantings.plantId, id)).run()

      const [deletedPlant] = transaction
        .delete(plants)
        .where(eq(plants.id, id))
        .returning({ id: plants.id })
        .all()

      if (!deletedPlant) {
        throw new Error('Plante introuvable.')
      }
    })
  })
}

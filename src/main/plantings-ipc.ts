import { eq } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDatabase } from './database'
import { plantings } from './db/schema'
import { newPlantingSchema, plantingIdSchema } from '../shared/plantings'
import type { NewPlanting, Planting } from '../shared/plantings'

export function registerPlantingsIpcHandlers() {
  ipcMain.handle('plantings:list', (): Planting[] => {
    return getDatabase().select().from(plantings).all()
  })

  ipcMain.handle('plantings:create', (_event, value: unknown): Planting => {
    const input = newPlantingSchema.parse(value)
    const [planting] = getDatabase()
      .insert(plantings)
      .values(input)
      .returning()
      .all()

    if (!planting) {
      throw new Error("Impossible d'enregistrer la plantation.")
    }

    return planting
  })

  ipcMain.handle(
    'plantings:update',
    (_event, idValue: unknown, value: unknown): Planting => {
      const id = plantingIdSchema.parse(idValue)
      const input = newPlantingSchema.parse(value)
      const [planting] = getDatabase()
        .update(plantings)
        .set(input)
        .where(eq(plantings.id, id))
        .returning()
        .all()

      if (!planting) {
        throw new Error('Plantation introuvable.')
      }

      return planting
    },
  )

  ipcMain.handle('plantings:delete', (_event, idValue: unknown): void => {
    const id = plantingIdSchema.parse(idValue)
    const deleted = getDatabase()
      .delete(plantings)
      .where(eq(plantings.id, id))
      .returning({ id: plantings.id })
      .all()

    if (deleted.length === 0) {
      throw new Error('Plantation introuvable.')
    }
  })
}

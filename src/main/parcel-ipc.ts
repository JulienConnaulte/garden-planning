import { asc } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDatabase } from './database'
import { parcels } from './db/schema'

export interface Parcel {
  id: number
  group: string
  name: string
  description: string | null
}

export function registerParcelIpcHandlers() {
  ipcMain.handle('parcels:list', (): Parcel[] => {
    return getDatabase()
      .select({
        id: parcels.id,
        group: parcels.group,
        name: parcels.name,
        description: parcels.description,
      })
      .from(parcels)
      .orderBy(asc(parcels.id))
      .all()
  })
}

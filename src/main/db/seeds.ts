import { and, eq } from 'drizzle-orm'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { getSeedParcelMapPosition } from '../../shared/garden-layout'
import * as schema from './schema'
import { parcels, plantings } from './schema'

type GardenDatabase = BetterSQLite3Database<typeof schema>

const parcelRange = (group: string, start: number, end: number) =>
  Array.from({ length: end - start + 1 }, (_, index) => ({
    group,
    name: String(start + index),
    description: null,
  }))

const parcelSeeds = [
  ...parcelRange('1', 2, 12),
  { group: '1', name: '12bis', description: null },
  ...parcelRange('1', 13, 18),
  ...parcelRange('2', 1, 8),
  ...parcelRange('3', 1, 13),
  ...parcelRange('4', 1, 12),
  { group: '4', name: 'Tonnelle', description: null },
  {
    group: 'Jardin des simples',
    name: 'Jardin des simples',
    description: null,
  },
].map((parcel) => {
  const position = getSeedParcelMapPosition(parcel.group, parcel.name)
  if (!position) {
    throw new Error(`Position introuvable pour la planche ${parcel.group} · ${parcel.name}.`)
  }
  return { ...parcel, ...position }
})

export function seedDatabase(db: GardenDatabase) {
  db.transaction((transaction) => {
    for (const parcel of parcelSeeds) {
      transaction.insert(parcels).values(parcel).onConflictDoNothing().run()
    }

    const invalidParcel = transaction
      .select({ id: parcels.id })
      .from(parcels)
      .where(and(eq(parcels.group, '1'), eq(parcels.name, '1')))
      .get()

    if (invalidParcel) {
      transaction
        .delete(plantings)
        .where(eq(plantings.parcelId, invalidParcel.id))
        .run()
      transaction.delete(parcels).where(eq(parcels.id, invalidParcel.id)).run()
    }
  })
}

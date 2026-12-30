import { z } from 'zod'
import { gardenMapMaxHeight, gardenMapSize } from './garden-layout'
import type { GardenMapPosition } from './garden-layout'

const parcelMapPositionFields = {
  mapX: z.number().int().min(0).max(gardenMapSize.width),
  mapY: z.number().int().min(0).max(gardenMapMaxHeight),
  mapWidth: z.number().int().positive().max(gardenMapSize.width),
  mapHeight: z.number().int().positive().max(gardenMapMaxHeight),
}

function validateParcelMapPosition(
  parcel: { mapX: number; mapY: number; mapWidth: number; mapHeight: number },
  context: z.RefinementCtx,
) {
  if (parcel.mapX + parcel.mapWidth > gardenMapSize.width) {
    context.addIssue({ code: 'custom', path: ['mapWidth'], message: 'La planche dépasse du plan.' })
  }
  if (parcel.mapY + parcel.mapHeight > gardenMapMaxHeight) {
    context.addIssue({ code: 'custom', path: ['mapHeight'], message: 'La planche dépasse du plan.' })
  }
}

export const newParcelSchema = z
  .object({
    group: z.string().trim().min(1, 'Le groupe est obligatoire.'),
    name: z.string().trim().min(1, 'Le nom de la planche est obligatoire.'),
    description: z.string().trim().max(500).nullable().optional(),
    ...parcelMapPositionFields,
  })
  .superRefine(validateParcelMapPosition)

export const parcelIdSchema = z.number().int().positive()

export type NewParcel = z.infer<typeof newParcelSchema>

export interface Parcel {
  id: number
  group: string
  name: string
  description: string | null
  mapX: number
  mapY: number
  mapWidth: number
  mapHeight: number
}

export type ParcelMapPosition = GardenMapPosition

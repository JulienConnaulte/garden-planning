import { z } from 'zod'

const positiveIdSchema = z.number().int().positive()
const mondayDateSchema = z.iso.date().refine(
  (value) => new Date(`${value}T00:00:00.000Z`).getUTCDay() === 1,
  'Les dates de semaine doivent correspondre à un lundi.',
)

const plantingFields = {
  plantId: positiveIdSchema,
  parcelId: positiveIdSchema,
  weekStart: mondayDateSchema,
  weekEnd: mondayDateSchema,
}

const optionalPlantingFields = {
  quantity: z.number().nullable().optional(),
  fertilization: z.string().nullable().optional(),
}

function validateWeekRange(
  planting: { weekStart: string; weekEnd: string },
  context: z.RefinementCtx,
) {
  if (planting.weekEnd < planting.weekStart) {
    context.addIssue({
      code: 'custom',
      path: ['weekEnd'],
      message: 'La semaine de fin doit être égale ou postérieure à la semaine de début.',
    })
  }
}

export const newPlantingSchema = z
  .object({ ...plantingFields, ...optionalPlantingFields })
  .superRefine(validateWeekRange)

export const plantingSchema = z
  .object({
    id: positiveIdSchema,
    ...plantingFields,
    quantity: z.number().nullable(),
    fertilization: z.string().nullable(),
  })
  .superRefine(validateWeekRange)

export const plantingIdSchema = positiveIdSchema

export type NewPlanting = z.infer<typeof newPlantingSchema>
export type Planting = z.infer<typeof plantingSchema>

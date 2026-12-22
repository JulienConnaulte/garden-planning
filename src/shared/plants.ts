import { z } from 'zod'

export const newPlantSchema = z.object({
  name: z.string({ error: 'Le nom de la plante est obligatoire.' })
    .trim()
    .min(1, 'Le nom de la plante est obligatoire.'),
  variety: z.string({ error: 'La variété doit être du texte.' }).trim().optional(),
})

export const plantIdSchema = z.number().int().positive()

export type NewPlant = z.infer<typeof newPlantSchema>

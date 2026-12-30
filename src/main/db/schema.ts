import { relations } from 'drizzle-orm'
import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const plants = sqliteTable('plants', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  variety: text('variety'),
})

export const parcels = sqliteTable(
  'parcels',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    group: text('group_name').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    mapX: integer('map_x').notNull().default(0),
    mapY: integer('map_y').notNull().default(0),
    mapWidth: integer('map_width').notNull().default(0),
    mapHeight: integer('map_height').notNull().default(0),
  },
  (table) => [uniqueIndex('parcels_group_name_unique').on(table.group, table.name)],
)

export const plantings = sqliteTable(
  'plantings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    plantId: integer('plant_id')
      .notNull()
      .references(() => plants.id),
    parcelId: integer('parcel_id')
      .notNull()
      .references(() => parcels.id),
    weekStart: text('week_start').notNull(),
    weekEnd: text('week_end').notNull(),
    quantity: real('quantity'),
    fertilization: text('fertilization'),
  },
  (table) => [
    index('plantings_parcel_week_start_idx').on(table.parcelId, table.weekStart),
    index('plantings_plant_id_idx').on(table.plantId),
  ],
)

export const plantingsRelations = relations(plantings, ({ one }) => ({
  plant: one(plants, {
    fields: [plantings.plantId],
    references: [plants.id],
  }),
  parcel: one(parcels, {
    fields: [plantings.parcelId],
    references: [parcels.id],
  }),
}))

export const plantsRelations = relations(plants, ({ many }) => ({
  plantings: many(plantings),
}))

export const parcelsRelations = relations(parcels, ({ many }) => ({
  plantings: many(plantings),
}))

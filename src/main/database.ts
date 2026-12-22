import Database from 'better-sqlite3'
import { app } from 'electron'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { join } from 'node:path'
import { seedDatabase } from './db/seeds'
import * as schema from './db/schema'

function openDatabase() {
  const databasePath = join(app.getPath('userData'), 'garden-planning.sqlite')
  const sqlite = new Database(databasePath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  const db = drizzle(sqlite, { schema })
  migrate(db, { migrationsFolder: join(app.getAppPath(), 'drizzle') })
  seedDatabase(db)

  return db
}

let database: ReturnType<typeof openDatabase> | undefined

export function initializeDatabase() {
  database = openDatabase()
}

export function getDatabase() {
  if (!database) {
    throw new Error("La base de données n'a pas été initialisée.")
  }

  return database
}

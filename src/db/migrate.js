import { readFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import pool from './index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const MIGRATIONS_DIR = join(__dirname, '../../migrations')

export async function runMigrations() {
  const client = await pool.connect()
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        filename TEXT PRIMARY KEY,
        run_at   TIMESTAMP DEFAULT NOW()
      )
    `)

    const files = readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort()

    for (const file of files) {
      const { rowCount } = await client.query(
        `SELECT 1 FROM _migrations WHERE filename = $1`, [file]
      )
      if (rowCount > 0) continue

      const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8')
      await client.query(sql)
      await client.query(`INSERT INTO _migrations (filename) VALUES ($1)`, [file])
      console.log(`Migration applied: ${file}`)
    }
  } finally {
    client.release()
  }
}

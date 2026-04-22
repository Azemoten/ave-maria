import 'dotenv/config'
import express from 'express'
import { startBot } from './bot/socket.js'
import { startReminderJobs } from './booking/reminders.js'
import adminRouter from './admin/routes.js'
import pool from './db/index.js'
import { runMigrations } from './db/migrate.js'

const app = express()
app.use(express.json())
app.use('/admin', adminRouter)

app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }))

const PORT = process.env.PORT ?? 3000

async function main() {
  // Verify DB connection
  try {
    await pool.query('SELECT 1')
    console.log('Database connected.')
    await runMigrations()
  } catch (err) {
    console.error('Database connection failed:', err.message)
    process.exit(1)
  }

  app.listen(PORT, () => {
    console.log(`Admin API listening on port ${PORT}`)
  })

  startReminderJobs()
  await startBot()
}

main().catch((err) => {
  console.error('Fatal startup error:', err)
  process.exit(1)
})

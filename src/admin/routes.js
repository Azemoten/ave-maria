import { Router } from 'express'
import { query } from '../db/index.js'
import { cancelBooking } from '../booking/bookings.js'
import { generateSlotsForDate } from '../booking/slots.js'
import { config } from '../config.js'
import { getSock } from '../bot/socket.js'

const router = Router()

// Simple token guard — set ADMIN_TOKEN in .env
router.use((req, res, next) => {
  const token = req.headers['x-admin-token'] ?? req.query.token
  if (process.env.ADMIN_TOKEN && token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  next()
})

// GET /admin/bookings?date=YYYY-MM-DD&status=confirmed
router.get('/bookings', async (req, res) => {
  const { date, status } = req.query
  const conditions = []
  const params = []

  if (date) { conditions.push(`sl.date = $${params.push(date)}`); }
  if (status) { conditions.push(`b.status = $${params.push(status)}`); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query(
    `SELECT b.id, b.phone, b.name, b.status, b.created_at,
            s.name AS service, sl.date, sl.start_time, sl.end_time
     FROM bookings b
     JOIN services s ON b.service_id = s.id
     JOIN slots sl ON b.slot_id = sl.id
     ${where}
     ORDER BY sl.date, sl.start_time`,
    params
  )
  res.json(rows)
})

// DELETE /admin/bookings/:id
router.delete('/bookings/:id', async (req, res) => {
  await cancelBooking(Number(req.params.id))
  res.json({ ok: true })
})

// GET /admin/services
router.get('/services', async (_req, res) => {
  const { rows } = await query(`SELECT * FROM services ORDER BY id`)
  res.json(rows)
})

// POST /admin/services
router.post('/services', async (req, res) => {
  const { name, duration_min, price, capacity } = req.body
  const { rows } = await query(
    `INSERT INTO services (name, duration_min, price, capacity) VALUES ($1, $2, $3, $4) RETURNING *`,
    [name, duration_min, price, capacity ?? 1]
  )
  res.json(rows[0])
})

// PATCH /admin/services/:id
router.patch('/services/:id', async (req, res) => {
  const fields = ['name', 'duration_min', 'price', 'capacity', 'active']
  const updates = []
  const params = []

  for (const f of fields) {
    if (req.body[f] !== undefined) {
      params.push(req.body[f])
      updates.push(`${f} = $${params.length}`)
    }
  }

  if (!updates.length) return res.status(400).json({ error: 'No fields to update' })

  params.push(req.params.id)
  const { rows } = await query(
    `UPDATE services SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
    params
  )
  res.json(rows[0])
})

// POST /admin/slots/generate — generate slots for given date range
router.post('/slots/generate', async (req, res) => {
  const { from, to, openTime, closeTime } = req.body
  const start = new Date(from)
  const end = new Date(to ?? from)

  const generated = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().slice(0, 10)
    await generateSlotsForDate(dateStr, openTime, closeTime)
    generated.push(dateStr)
  }

  res.json({ generated })
})

// GET /admin/status
router.get('/status', (_req, res) => {
  const sock = getSock()
  res.json({
    bot_enabled: config.botEnabled,
    whatsapp_connected: !!sock,
    ai_provider: config.aiProvider,
    ai_enabled: config.enableAi,
    reminders_enabled: config.enableReminders,
  })
})

export default router

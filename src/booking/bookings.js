import { query, transaction } from '../db/index.js'
import { getSock } from '../bot/socket.js'
import { sendText } from '../bot/helpers.js'
import { config } from '../config.js'

export async function createBooking({ phone, name, serviceId, slotId }) {
  return transaction(async (client) => {
    // Lock row to prevent race conditions
    const { rows } = await client.query(
      `SELECT booked FROM slots WHERE id = $1 FOR UPDATE`,
      [slotId]
    )

    if (!rows[0] || rows[0].booked) {
      throw new Error('SLOT_TAKEN')
    }

    await client.query(`UPDATE slots SET booked = true WHERE id = $1`, [slotId])

    const { rows: inserted } = await client.query(
      `INSERT INTO bookings (phone, name, service_id, slot_id, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id`,
      [phone, name, serviceId, slotId]
    )

    const bookingId = inserted[0].id

    // Notify admin
    notifyAdmin(bookingId, phone, name, serviceId, slotId).catch(() => {})

    return bookingId
  })
}

export async function cancelBooking(bookingId) {
  await transaction(async (client) => {
    const { rows } = await client.query(
      `SELECT slot_id, status FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId]
    )

    if (!rows[0] || rows[0].status !== 'confirmed') return

    await client.query(
      `UPDATE bookings SET status = 'cancelled' WHERE id = $1`,
      [bookingId]
    )
    await client.query(
      `UPDATE slots SET booked = false WHERE id = $1`,
      [rows[0].slot_id]
    )
  })
}

export async function getUpcomingBookings({ minutesBefore }) {
  const { rows } = await query(
    `SELECT b.id, b.phone, b.name, s.name AS service, sl.date, sl.start_time
     FROM bookings b
     JOIN services s ON b.service_id = s.id
     JOIN slots sl ON b.slot_id = sl.id
     WHERE b.status = 'confirmed'
       AND (sl.date + sl.start_time) BETWEEN NOW() AND NOW() + ($1 || ' minutes')::interval`,
    [String(minutesBefore)]
  )
  return rows
}

async function notifyAdmin(bookingId, phone, name, serviceId, slotId) {
  if (!config.adminPhone) return
  const sock = getSock()
  if (!sock) return

  const { rows } = await query(
    `SELECT s.name AS service, sl.date, sl.start_time
     FROM slots sl JOIN services s ON s.id = $1
     WHERE sl.id = $2`,
    [serviceId, slotId]
  )

  if (!rows[0]) return
  const { service, date, start_time } = rows[0]

  await sendText(
    sock,
    `${config.adminPhone}@s.whatsapp.net`,
    `📋 Новое бронирование #${bookingId}\n👤 ${name} (${phone})\n🛁 ${service}\n📅 ${date} ${start_time.slice(0, 5)}`
  )
}

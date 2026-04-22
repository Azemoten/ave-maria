import { query } from '../db/index.js'

/**
 * Generate time slots for a given date and service based on opening hours.
 * Slots are generated in increments of service.duration_min.
 * openTime / closeTime: "HH:MM"
 */
export async function generateSlotsForDate(date, openTime = '09:00', closeTime = '23:00') {
  const { rows: services } = await query(
    `SELECT id, duration_min FROM services WHERE active = true`
  )

  for (const service of services) {
    await generateServiceSlots(date, service.id, service.duration_min, openTime, closeTime)
  }
}

async function generateServiceSlots(date, serviceId, durationMin, openTime, closeTime) {
  const [openH, openM] = openTime.split(':').map(Number)
  const [closeH, closeM] = closeTime.split(':').map(Number)

  let cursor = openH * 60 + openM

  const slots = []
  while (cursor + durationMin <= closeH * 60 + closeM) {
    const start = minutesToTime(cursor)
    const end = minutesToTime(cursor + durationMin)
    slots.push({ date, serviceId, start, end })
    cursor += durationMin
  }

  for (const slot of slots) {
    await query(
      `INSERT INTO slots (date, start_time, end_time, service_id, booked)
       VALUES ($1, $2, $3, $4, false)
       ON CONFLICT DO NOTHING`,
      [slot.date, slot.start, slot.end, slot.serviceId]
    )
  }
}

function minutesToTime(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0')
  const m = String(minutes % 60).padStart(2, '0')
  return `${h}:${m}`
}

export async function getAvailableSlots(serviceId, date) {
  const { rows } = await query(
    `SELECT id, start_time, end_time FROM slots
     WHERE service_id = $1 AND date = $2 AND booked = false
     ORDER BY start_time`,
    [serviceId, date]
  )
  return rows
}

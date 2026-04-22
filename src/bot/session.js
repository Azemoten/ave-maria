import { query } from '../db/index.js'
import { config } from '../config.js'

export const STATE = {
  GREETING: 'GREETING',
  SELECTING_SERVICE: 'SELECTING_SERVICE',
  PICKING_DATE: 'PICKING_DATE',
  PICKING_TIME: 'PICKING_TIME',
  CONFIRMING: 'CONFIRMING',
  BOOKED: 'BOOKED',
  CANCELLING: 'CANCELLING',
  RESCHEDULING: 'RESCHEDULING',
  FAQ: 'FAQ',
}

export async function getSession(phone) {
  const { rows } = await query(
    `SELECT phone, state, data, updated_at FROM sessions WHERE phone = $1`,
    [phone]
  )

  if (rows.length === 0) {
    return { phone, state: STATE.GREETING, data: {} }
  }

  const session = rows[0]
  const idleMinutes = (Date.now() - new Date(session.updated_at).getTime()) / 60000

  if (idleMinutes > config.sessionTimeoutMin) {
    await resetSession(phone)
    return { phone, state: STATE.GREETING, data: {} }
  }

  return { phone, state: session.state, data: session.data ?? {} }
}

export async function saveSession(phone, state, data = {}) {
  await query(
    `INSERT INTO sessions (phone, state, data, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (phone) DO UPDATE
       SET state = $2, data = $3, updated_at = NOW()`,
    [phone, state, JSON.stringify(data)]
  )
}

export async function resetSession(phone) {
  await query(`DELETE FROM sessions WHERE phone = $1`, [phone])
}

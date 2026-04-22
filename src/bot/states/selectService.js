import { query } from '../../db/index.js'
import { sendList, sendText } from '../helpers.js'
import { STATE } from '../session.js'

export async function handleSelectService(sock, jid, text, session) {
  const { rows: services } = await query(
    `SELECT id, name, duration_min, price FROM services WHERE active = true ORDER BY id`
  )

  if (services.length === 0) {
    await sendText(sock, jid, 'К сожалению, сейчас нет доступных услуг. Попробуйте позже.')
    return { nextState: STATE.GREETING, data: {} }
  }

  // Check if user selected a service by name or row id from previous list
  const match = services.find(
    (s) =>
      text.toLowerCase().includes(s.name.toLowerCase()) ||
      text === String(s.id)
  )

  if (match) {
    return {
      nextState: STATE.PICKING_DATE,
      data: { ...session.data, serviceId: match.id, serviceName: match.name, price: match.price, durationMin: match.duration_min },
    }
  }

  const rows = services.map((s) => ({
    title: s.name,
    description: `${s.duration_min} мин — ${s.price} ₸`,
    rowId: String(s.id),
  }))

  await sendList(sock, jid, 'Выберите услугу:', 'Услуги', rows)

  return { nextState: STATE.SELECTING_SERVICE, data: session.data }
}

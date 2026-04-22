import { query } from '../../db/index.js'
import { cancelBooking } from '../../booking/bookings.js'
import { sendList, sendText } from '../helpers.js'
import { STATE } from '../session.js'

export async function handleCancelling(sock, jid, text, session) {
  const phone = jid.replace('@s.whatsapp.net', '')

  const { rows: bookings } = await query(
    `SELECT b.id, s.name AS service, sl.date, sl.start_time
     FROM bookings b
     JOIN services s ON b.service_id = s.id
     JOIN slots sl ON b.slot_id = sl.id
     WHERE b.phone = $1 AND b.status = 'confirmed'
     ORDER BY sl.date, sl.start_time`,
    [phone]
  )

  if (bookings.length === 0) {
    await sendText(sock, jid, 'У вас нет активных бронирований.')
    return { nextState: STATE.GREETING, data: {} }
  }

  // Check if user selected a booking by id
  const selectedId = Number(text.trim())
  const match = bookings.find((b) => b.id === selectedId)
  if (match) {
    await cancelBooking(match.id)
    await sendText(
      sock,
      jid,
      `Бронирование отменено:\n🛁 ${match.service} — ${match.date} ${match.start_time.slice(0, 5)}`
    )
    return { nextState: STATE.GREETING, data: {} }
  }

  const rows = bookings.map((b) => ({
    title: `${b.service}`,
    description: `${b.date} ${b.start_time.slice(0, 5)}`,
    rowId: String(b.id),
  }))

  await sendList(sock, jid, 'Какое бронирование отменить?', 'Бронирования', rows)

  return { nextState: STATE.CANCELLING, data: session.data }
}

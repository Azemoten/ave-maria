import { query } from '../../db/index.js'
import { sendList, sendText } from '../helpers.js'
import { STATE } from '../session.js'

export async function handlePickTime(sock, jid, text, session) {
  const { serviceId, date } = session.data

  const { rows: slots } = await query(
    `SELECT s.id, s.start_time, s.end_time
     FROM slots s
     WHERE s.service_id = $1
       AND s.date = $2
       AND s.booked = false
     ORDER BY s.start_time`,
    [serviceId, date]
  )

  if (slots.length === 0) {
    await sendText(
      sock,
      jid,
      `На ${date} нет свободных слотов для выбранной услуги. Выберите другую дату.`
    )
    return { nextState: STATE.PICKING_DATE, data: session.data }
  }

  // Check if user already typed a time
  const timeMatch = text.match(/(\d{1,2})[:\.](\d{2})/)
  if (timeMatch) {
    const typed = `${String(timeMatch[1]).padStart(2, '0')}:${timeMatch[2]}`
    const matched = slots.find((s) => s.start_time.slice(0, 5) === typed)
    if (matched) {
      return {
        nextState: STATE.CONFIRMING,
        data: { ...session.data, slotId: matched.id, startTime: matched.start_time.slice(0, 5), endTime: matched.end_time.slice(0, 5) },
      }
    }
  }

  // Check if user selected slot by rowId
  const byId = slots.find((s) => String(s.id) === text.trim())
  if (byId) {
    return {
      nextState: STATE.CONFIRMING,
      data: { ...session.data, slotId: byId.id, startTime: byId.start_time.slice(0, 5), endTime: byId.end_time.slice(0, 5) },
    }
  }

  const rows = slots.map((s) => ({
    title: `${s.start_time.slice(0, 5)} — ${s.end_time.slice(0, 5)}`,
    rowId: String(s.id),
  }))

  await sendList(sock, jid, `Свободное время на ${date}:`, 'Слоты', rows)

  return { nextState: STATE.PICKING_TIME, data: session.data }
}

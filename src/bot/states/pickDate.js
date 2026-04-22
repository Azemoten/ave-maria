import { sendText } from '../helpers.js'
import { STATE } from '../session.js'

const DAYS_RU = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']
const DAYS_OFFSET = {
  'сегодня': 0, 'today': 0,
  'завтра': 1, 'tomorrow': 1,
  'послезавтра': 2,
}

function parseDateText(text) {
  const lower = text.toLowerCase().trim()

  for (const [word, offset] of Object.entries(DAYS_OFFSET)) {
    if (lower.includes(word)) {
      const d = new Date()
      d.setDate(d.getDate() + offset)
      return d
    }
  }

  // Try day of week
  const dayIdx = DAYS_RU.findIndex((d) => lower.includes(d))
  if (dayIdx !== -1) {
    const today = new Date().getDay()
    let diff = dayIdx - today
    if (diff <= 0) diff += 7
    const d = new Date()
    d.setDate(d.getDate() + diff)
    return d
  }

  // Try explicit formats: DD.MM, DD.MM.YYYY, YYYY-MM-DD
  const dmMatch = lower.match(/(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?/)
  if (dmMatch) {
    const year = dmMatch[3] ? Number(dmMatch[3]) : new Date().getFullYear()
    const d = new Date(year, Number(dmMatch[2]) - 1, Number(dmMatch[1]))
    if (!isNaN(d)) return d
  }

  const isoMatch = lower.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) {
    const d = new Date(isoMatch[0])
    if (!isNaN(d)) return d
  }

  return null
}

function toISODate(date) {
  return date.toISOString().slice(0, 10)
}

export async function handlePickDate(sock, jid, text, session) {
  const parsed = parseDateText(text)

  if (parsed) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (parsed < today) {
      await sendText(sock, jid, 'Нельзя выбрать прошедшую дату. Укажите другую дату.')
      return { nextState: STATE.PICKING_DATE, data: session.data }
    }

    return {
      nextState: STATE.PICKING_TIME,
      data: { ...session.data, date: toISODate(parsed) },
    }
  }

  await sendText(
    sock,
    jid,
    `На какую дату хотите забронировать?\nМожно написать: "сегодня", "завтра", день недели или дату в формате ДД.ММ`
  )

  return { nextState: STATE.PICKING_DATE, data: session.data }
}

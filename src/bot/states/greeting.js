import { sendButtons } from '../helpers.js'
import { STATE } from '../session.js'

export const KEYWORDS_BOOK = ['book', 'бронь', 'забронировать', 'booking', 'записаться', 'запись']
export const KEYWORDS_CANCEL = ['cancel', 'отмена', 'отменить', 'отменить бронь']
export const KEYWORDS_FAQ = ['цены', 'price', 'prices', 'стоимость', 'help', 'помощь', 'info', 'инфо', 'информация']

export async function handleGreeting(sock, jid, text, session) {
  const lower = text.toLowerCase()

  if (KEYWORDS_BOOK.some((k) => lower.includes(k))) {
    return { nextState: STATE.SELECTING_SERVICE, data: session.data }
  }

  if (KEYWORDS_CANCEL.some((k) => lower.includes(k))) {
    return { nextState: STATE.CANCELLING, data: session.data }
  }

  if (KEYWORDS_FAQ.some((k) => lower.includes(k))) {
    return { nextState: STATE.FAQ, data: session.data }
  }

  await sendButtons(sock, jid,
    'Привет! 🧖 Добро пожаловать в Ave Maria Sauna.\nЧем могу помочь?',
    ['📅 Забронировать', '❌ Отменить бронь', 'ℹ️ Информация & цены']
  )

  return { nextState: STATE.GREETING, data: session.data }
}

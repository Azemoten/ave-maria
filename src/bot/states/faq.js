import { query } from '../../db/index.js'
import { sendText } from '../helpers.js'
import { STATE } from '../session.js'
import { createAIProvider } from '../../ai/provider.js'
import { config } from '../../config.js'

let ai = null

export async function handleFaq(sock, jid, text, session) {
  const { rows: services } = await query(
    `SELECT name, duration_min, price FROM services WHERE active = true ORDER BY id`
  )

  const priceList = services.map((s) => `• ${s.name}: ${s.duration_min} мин — ${s.price} ₸`).join('\n')

  if (!config.enableAi) {
    await sendText(
      sock,
      jid,
      `ℹ️ *Наши услуги:*\n${priceList}\n\nДля бронирования напишите "забронировать".`
    )
    return { nextState: STATE.GREETING, data: {} }
  }

  try {
    if (!ai) ai = createAIProvider()

    const reply = await ai.chat([
      {
        role: 'system',
        content: `Ты помощник сауны Ave Maria. Отвечай кратко и по делу на русском языке.
Список услуг:\n${priceList}
Режим работы: ежедневно 09:00–23:00.
Адрес: уточните у менеджера.`,
      },
      { role: 'user', content: text },
    ])

    await sendText(sock, jid, reply)
  } catch {
    await sendText(
      sock,
      jid,
      `ℹ️ *Наши услуги:*\n${priceList}\n\nДля бронирования напишите "забронировать".`
    )
  }

  return { nextState: STATE.GREETING, data: {} }
}

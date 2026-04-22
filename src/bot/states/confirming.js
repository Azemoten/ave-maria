import { createBooking } from '../../booking/bookings.js'
import { sendButtons, sendText } from '../helpers.js'
import { STATE } from '../session.js'

const CONFIRM_WORDS = ['да', 'yes', 'подтвердить', 'confirm', 'ок', 'ok', '✅']
const CANCEL_WORDS  = ['нет', 'no', 'отмена', 'cancel', 'назад', '❌']

export async function handleConfirming(sock, jid, text, session) {
  const { serviceId, serviceName, date, startTime, endTime, slotId, price, name } = session.data
  const lower = text.toLowerCase().trim()

  // Collect customer name if not yet stored
  if (!name && !CONFIRM_WORDS.some((w) => lower.includes(w)) && !CANCEL_WORDS.some((w) => lower.includes(w))) {
    return {
      nextState: STATE.CONFIRMING,
      data: { ...session.data, name: text.trim() },
    }
  }

  if (CANCEL_WORDS.some((w) => lower.includes(w))) {
    await sendText(sock, jid, 'Бронирование отменено. Возвращаемся в главное меню.')
    return { nextState: STATE.GREETING, data: {} }
  }

  if (CONFIRM_WORDS.some((w) => lower.includes(w)) || lower === '') {
    // Show summary first if name not collected
    if (!name) {
      await sendText(sock, jid, 'Как вас зовут? (Введите имя для подтверждения)')
      return { nextState: STATE.CONFIRMING, data: session.data }
    }

    const phone = jid.replace('@s.whatsapp.net', '')
    try {
      await createBooking({ phone, name, serviceId, slotId })
      await sendText(
        sock,
        jid,
        `✅ Бронирование подтверждено!\n\n` +
        `👤 Имя: ${name}\n` +
        `🛁 Услуга: ${serviceName}\n` +
        `📅 Дата: ${date}\n` +
        `🕐 Время: ${startTime} — ${endTime}\n` +
        `💰 Стоимость: ${price} ₸\n\n` +
        `Ждём вас! Если нужно изменить — напишите "отмена".`
      )
    } catch (err) {
      if (err.message === 'SLOT_TAKEN') {
        await sendText(sock, jid, 'Этот слот уже занят. Выберите другое время.')
        return { nextState: STATE.PICKING_TIME, data: session.data }
      }
      throw err
    }

    return { nextState: STATE.BOOKED, data: {} }
  }

  // Default: show confirmation prompt
  const displayName = name ?? '—'
  await sendButtons(
    sock,
    jid,
    `Подтвердите бронирование:\n\n` +
    `👤 Имя: ${displayName}\n` +
    `🛁 ${serviceName}\n` +
    `📅 ${date} ${startTime} — ${endTime}\n` +
    `💰 ${price} ₸`,
    ['✅ Подтвердить', '❌ Отмена']
  )

  return { nextState: STATE.CONFIRMING, data: session.data }
}

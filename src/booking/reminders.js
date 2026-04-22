import cron from 'node-cron'
import { getUpcomingBookings } from './bookings.js'
import { getSock } from '../bot/socket.js'
import { sendText } from '../bot/helpers.js'
import { config } from '../config.js'

export function startReminderJobs() {
  if (!config.enableReminders) return

  // Every 5 minutes, check for bookings 60 minutes out
  cron.schedule('*/5 * * * *', async () => {
    await sendReminders(60, '⏰ Напоминание: ваша сауна через 1 час!')
  })

  // Every 5 minutes, check for bookings 24 hours out
  cron.schedule('*/5 * * * *', async () => {
    await sendReminders(24 * 60, '📅 Напоминание: ваша сауна завтра!')
  })

  // Every day at 01:00 generate slots for the next 7 days
  cron.schedule('0 1 * * *', async () => {
    const { generateSlotsForDate } = await import('./slots.js')
    for (let i = 1; i <= 7; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      await generateSlotsForDate(d.toISOString().slice(0, 10)).catch(console.error)
    }
    console.log('Daily slot generation complete.')
  })
}

async function sendReminders(minutesBefore, message) {
  const sock = getSock()
  if (!sock) return

  try {
    const bookings = await getUpcomingBookings({ minutesBefore })
    for (const b of bookings) {
      const jid = `${b.phone}@s.whatsapp.net`
      await sendText(
        sock,
        jid,
        `${message}\n\n🛁 ${b.service}\n📅 ${b.date} ${b.start_time.slice(0, 5)}\n\nЧтобы отменить, напишите "отмена".`
      )
    }
  } catch (err) {
    console.error('Reminder job error:', err)
  }
}

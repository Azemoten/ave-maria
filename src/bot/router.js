import { getSession, saveSession, STATE } from './session.js'
import { extractText, getPhone } from './helpers.js'
import { handleGreeting, KEYWORDS_BOOK, KEYWORDS_CANCEL, KEYWORDS_FAQ } from './states/greeting.js'
import { handleSelectService } from './states/selectService.js'
import { handlePickDate } from './states/pickDate.js'
import { handlePickTime } from './states/pickTime.js'
import { handleConfirming } from './states/confirming.js'
import { handleCancelling } from './states/cancelling.js'
import { handleFaq } from './states/faq.js'
import { sendText } from './helpers.js'
import { createAIProvider } from '../ai/provider.js'
import { config } from '../config.js'

let ai = null

// Global keyword overrides regardless of current state
function globalOverride(text) {
  const lower = text.toLowerCase()
  if (KEYWORDS_CANCEL.some((k) => lower.includes(k)) && lower.length < 30) return STATE.CANCELLING
  if (KEYWORDS_BOOK.some((k) => lower.includes(k)) && lower.length < 30) return STATE.SELECTING_SERVICE
  if (KEYWORDS_FAQ.some((k) => lower.includes(k)) && lower.length < 30) return STATE.FAQ
  if (['меню', 'menu', 'start', '/start', 'привет', 'hello', 'hi'].some((k) => lower.includes(k))) return STATE.GREETING
  return null
}

// Try to extract booking intent from free-form text via AI
async function aiIntentRoute(text, session) {
  if (!config.enableAi) return null
  try {
    if (!ai) ai = createAIProvider()
    const intent = await ai.extractBookingInfo(text)
    if (intent?.action === 'book') return { state: STATE.SELECTING_SERVICE, data: { ...session.data, ...intent } }
    if (intent?.action === 'cancel') return { state: STATE.CANCELLING, data: session.data }
    if (intent?.action === 'faq') return { state: STATE.FAQ, data: session.data }
  } catch {
    // AI unavailable — fall through to scripted flow
  }
  return null
}

const STATE_HANDLERS = {
  [STATE.GREETING]: handleGreeting,
  [STATE.SELECTING_SERVICE]: handleSelectService,
  [STATE.PICKING_DATE]: handlePickDate,
  [STATE.PICKING_TIME]: handlePickTime,
  [STATE.CONFIRMING]: handleConfirming,
  [STATE.BOOKED]: handleGreeting,
  [STATE.CANCELLING]: handleCancelling,
  [STATE.FAQ]: handleFaq,
}

export async function handleMessage(sock, msg) {
  const jid = msg.key.remoteJid
  const phone = getPhone(msg)
  const text = extractText(msg)

  if (!text) return

  let session = await getSession(phone)

  // Check global keyword overrides first (outside multi-step flows)
  const override = globalOverride(text)
  if (override && ![STATE.CONFIRMING, STATE.CANCELLING].includes(session.state)) {
    session = { ...session, state: override }
  } else if (
    session.state === STATE.GREETING &&
    text.length > 10 &&
    !override
  ) {
    // Free-form text on greeting → try AI intent routing
    const aiRoute = await aiIntentRoute(text, session)
    if (aiRoute) {
      session = { ...session, state: aiRoute.state, data: aiRoute.data }
    }
  }

  const handler = STATE_HANDLERS[session.state] ?? handleGreeting

  let result
  try {
    result = await handler(sock, jid, text, session)
  } catch (err) {
    console.error(`Handler error in state ${session.state}:`, err)
    await sendText(sock, jid, 'Что-то пошло не так. Попробуйте написать "меню" для начала.')
    result = { nextState: STATE.GREETING, data: {} }
  }

  await saveSession(phone, result.nextState, result.data)
}

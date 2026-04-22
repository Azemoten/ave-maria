import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  makeCacheableSignalKeyStore,
  fetchLatestWaWebVersion,
} from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import pino from 'pino'
import qrcodeTerminal from 'qrcode-terminal'
import { rmSync, existsSync } from 'fs'
import { config } from '../config.js'
import { handleMessage } from './router.js'

const logger = pino({ level: 'silent' })

let sock = null

export function getSock() {
  return sock
}

function clearAuthState() {
  if (existsSync(config.waSessionDir)) {
    rmSync(config.waSessionDir, { recursive: true, force: true })
    console.log('Cleared stale auth state.')
  }
}

async function getWaVersion() {
  try {
    const { version, isLatest } = await fetchLatestWaWebVersion()
    console.log(`WA Web version: ${version.join('.')} (latest: ${isLatest})`)
    return version
  } catch {
    // Known-good fallback version
    const fallback = [2, 3000, 1019597505]
    console.log(`Could not fetch WA version, using fallback: ${fallback.join('.')}`)
    return fallback
  }
}

export async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(config.waSessionDir)
  const version = await getWaVersion()

  sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    browser: ['Ave Maria Sauna Bot', 'Chrome', '124.0.0'],
    logger,
    getMessage: async () => ({ conversation: '' }),
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log('\nScan this QR code in WhatsApp → Linked Devices → Link a Device:\n')
      qrcodeTerminal.generate(qr, { small: true })
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error instanceof Boom)
        ? lastDisconnect.error.output.statusCode
        : undefined

      if (statusCode === DisconnectReason.loggedOut) {
        console.error('Logged out. Delete the auth/ folder and restart.')
        process.exit(1)
      }

      if (statusCode === 405) {
        // Version rejected — clear session and retry with fresh version fetch
        console.log('Version rejected (405) — clearing auth and retrying in 5 s…')
        clearAuthState()
        setTimeout(startBot, 5000)
        return
      }

      console.log(`Connection closed (${statusCode ?? 'unknown'}), reconnecting in 3 s…`)
      setTimeout(startBot, 3000)
    }

    if (connection === 'open') {
      console.log('WhatsApp connection established.')
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    if (!config.botEnabled) return

    for (const msg of messages) {
      if (msg.key.fromMe) continue
      if (!msg.message) continue

      try {
        await handleMessage(sock, msg)
      } catch (err) {
        console.error('Error handling message:', err)
      }
    }
  })
}

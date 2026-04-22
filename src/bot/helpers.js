/**
 * Extract plain text from any incoming WhatsApp message type.
 */
export function extractText(msg) {
  const m = msg.message
  if (!m) return ''

  return (
    m.conversation ??
    m.extendedTextMessage?.text ??
    m.buttonsResponseMessage?.selectedDisplayText ??
    m.listResponseMessage?.title ??
    m.templateButtonReplyMessage?.selectedDisplayText ??
    ''
  ).trim()
}

export function getPhone(msg) {
  return msg.key.remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '')
}

export async function sendText(sock, jid, text) {
  await sock.sendMessage(jid, { text })
}

export async function sendButtons(sock, jid, text, buttons) {
  // Baileys list message (works broadly across WA versions)
  await sock.sendMessage(jid, {
    text,
    footer: '',
    buttons: buttons.map((b, i) => ({
      buttonId: String(i),
      buttonText: { displayText: b },
      type: 1,
    })),
    headerType: 1,
  })
}

export async function sendList(sock, jid, text, title, rows) {
  await sock.sendMessage(jid, {
    text,
    footer: '',
    title,
    buttonText: 'Выбрать',
    sections: [{ title, rows }],
  })
}

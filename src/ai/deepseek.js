import { AIProvider } from './base.js'
import { config } from '../config.js'

const EXTRACT_PROMPT = `Extract booking intent from the user message.
Return ONLY valid JSON in this format:
{
  "action": "book" | "cancel" | "faq" | "unknown",
  "serviceName": string | null,
  "date": "YYYY-MM-DD" | null,
  "time": "HH:MM" | null,
  "guestCount": number | null
}
Today's date for reference: ${new Date().toISOString().slice(0, 10)}.`

export class DeepSeekProvider extends AIProvider {
  async _request(messages) {
    const res = await fetch(`${config.deepseek.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.deepseek.apiKey}`,
      },
      body: JSON.stringify({
        model: config.deepseek.model,
        messages,
        temperature: 0.3,
        max_tokens: 512,
      }),
    })

    if (!res.ok) {
      const body = await res.text()
      throw new Error(`DeepSeek API error ${res.status}: ${body}`)
    }

    const data = await res.json()
    return data.choices[0].message.content
  }

  async chat(messages) {
    return this._request(messages)
  }

  async extractBookingInfo(text) {
    const content = await this._request([
      { role: 'system', content: EXTRACT_PROMPT },
      { role: 'user', content: text },
    ])

    try {
      // Strip markdown code fences if present
      const cleaned = content.replace(/```json?\s*/g, '').replace(/```/g, '').trim()
      return JSON.parse(cleaned)
    } catch {
      return { action: 'unknown' }
    }
  }
}

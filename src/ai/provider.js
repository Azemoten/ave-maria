import { config } from '../config.js'
import { DeepSeekProvider } from './deepseek.js'
import { OllamaProvider } from './ollama.js'
export { AIProvider } from './base.js'

export function createAIProvider() {
  switch (config.aiProvider) {
    case 'deepseek': return new DeepSeekProvider()
    case 'ollama':   return new OllamaProvider()
    default: throw new Error(`Unknown AI provider: ${config.aiProvider}`)
  }
}

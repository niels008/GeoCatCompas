import ZAI from 'z-ai-web-dev-sdk'

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system'
    content: string
}

export interface CompletionOptions {
    messages: ChatMessage[]
    model?: string
    temperature?: number
    maxTokens?: number
}

let zaiInstance: any = null

async function getZai() {
    if (!zaiInstance) {
        zaiInstance = await ZAI.create()
    }
    return zaiInstance
}

async function callOllama(options: CompletionOptions) {
    const url = process.env.OLLAMA_BASE_URL || 'http://localhost:11434'
    const model = process.env.OLLAMA_MODEL || 'llama3'

    const response = await fetch(`${url}/api/chat`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: options.model || model,
            messages: options.messages,
            stream: false,
            options: {
                temperature: options.temperature ?? 0.7,
                num_predict: options.maxTokens ?? 2000,
            },
        }),
    })

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Ollama API error: ${response.status} ${errorText}`)
    }

    const data = await response.json()
    return data.message.content
}

async function callZai(options: CompletionOptions) {
    const zai = await getZai()
    const completion = await zai.chat.completions.create({
        messages: options.messages,
        thinking: { type: 'disabled' },
    })
    return completion.choices[0]?.message?.content
}

export async function generateChatCompletion(options: CompletionOptions): Promise<string> {
    const provider = process.env.AI_PROVIDER || 'zai'
    const useOllama = provider === 'ollama' || process.env.USE_OLLAMA === 'true'

    try {
        if (useOllama) {
            return await callOllama(options)
        } else {
            return await callZai(options)
        }
    } catch (error) {
        console.error(`AI completion original error [Ollama: ${useOllama}]:`, error)

        // Fallback if Ollama fails and we have ZAI available (or vice versa)
        if (useOllama) {
            console.warn('Ollama failed, attempting fallback to ZAI...')
            try {
                return await callZai(options)
            } catch (fallbackError) {
                throw new Error(`AI generation failed after fallback: ${error instanceof Error ? error.message : 'Unknown error'}`)
            }
        }

        throw error
    }
}

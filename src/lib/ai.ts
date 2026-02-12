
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

async function callOllama(options: CompletionOptions) {
    const url = process.env.OLLAMA_BASE_URL || 'http://localhost:11434'
    const model = process.env.OLLAMA_MODEL || 'llama3'

    try {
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
    } catch (error) {
        console.error('Ollama connection failed:', error)
        throw new Error(`Local AI (Ollama) failed. Please ensure Ollama is running at ${url}. Error: ${error instanceof Error ? error.message : 'Unknown'}`)
    }
}

export async function generateChatCompletion(options: CompletionOptions): Promise<string> {
    // Strictly use Ollama, ignoring any other provider settings
    return await callOllama(options)
}

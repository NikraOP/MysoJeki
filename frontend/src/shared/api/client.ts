export interface ApiErrorPayload {
  code?: string
  message?: string
  details?: unknown
}

export class ApiError extends Error {
  status: number
  code: string
  details: unknown

  constructor(status: number, code: string, message: string, details: unknown = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? ''

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response

  try {
    const headers: HeadersInit = {
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    }
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
    })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Не удалось подключиться к серверу. Если бэкенд на Render спал, подождите 30–50 секунд и нажмите «Повторить».',
    )
  }

  const text = await response.text()
  let parsed: unknown = null
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = null
    }
  }

  if (!response.ok) {
    const err = (parsed && typeof parsed === 'object' ? parsed : {}) as ApiErrorPayload
    throw new ApiError(
      response.status,
      err.code ?? 'HTTP_ERROR',
      err.message ?? `Ошибка сервера (${response.status})`,
      err.details ?? null,
    )
  }

  return parsed as T
}

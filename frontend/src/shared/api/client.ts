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
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Не удалось подключиться к серверу. Проверьте, запущен ли бэкенд на порту 8080.',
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

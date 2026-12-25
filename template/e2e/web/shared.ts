import { API_PORT } from '@app/api/limits'

export const API = process.env.E2E_SERVER_URL ?? `http://localhost:${API_PORT}`

export const PASSWORD = 'e2e-password-1'

export const newEmail = () => `e2e-${crypto.randomUUID()}@example.com`

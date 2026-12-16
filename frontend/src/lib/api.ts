import { prepareImage } from '@/lib/image'
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8030'

function getAuthHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('petlife_token') : null
  // Idioma escolhido no app (ou o do aparelho). O backend usa para devolver
  // protocolos de saúde com a nomenclatura do país (V10 no BR = DHPP nos EUA).
  const locale = typeof window !== 'undefined'
    ? (localStorage.getItem('petlife_locale') || navigator.language || 'pt-BR')
    : 'pt-BR'
  return {
    'Content-Type': 'application/json',
    'Accept-Language': locale,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

// Endpoints que NÃO devem disparar logout em 401 (ex: login).
// Em qualquer outro endpoint, 401 = sessão expirada → limpa token + redirect.
const AUTH_EXEMPT_PATHS = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password']

function handleUnauthorized(url: string) {
  if (typeof window === 'undefined') return
  if (AUTH_EXEMPT_PATHS.some(p => url.includes(p))) return
  try { localStorage.removeItem('petlife_token') } catch {}
  // Evita loop infinito: só redireciona se não estamos já em /auth/*
  if (!window.location.pathname.startsWith('/auth/')) {
    window.location.assign('/auth/login?session_expired=1')
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    if (res.status === 401) {
      handleUnauthorized(res.url)
    }
    let message = `Erro ${res.status}`
    try {
      const data = await res.json()
      message = Array.isArray(data.detail)
        ? 'Confira os dados informados e tente de novo.'
        : (data.detail || data.message || message)
    } catch {}
    // 402 = quota do plano esgotada → abre o funil de upgrade (modal global)
    if (res.status === 402 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('petlife:quota', { detail: { message } }))
    }
    // 5xx e erros de ação (menos 401/402/404) viram sinal no painel admin
    if (typeof window !== 'undefined' && (res.status >= 500 || [400, 403, 409, 422, 429].includes(res.status))) {
      try {
        const u = new URL(res.url)
        void import('@/lib/track').then(m => m.track('api_error', { meta: `${res.status} ${m.normalizePath(u.pathname)}` }))
      } catch {}
    }
    throw new Error(message)
  }
  const text = await res.text()
  if (!text) return {} as T
  return JSON.parse(text) as T
}

// ── Auth ──────────────────────────────────────────────
export const auth = {
  login: async (email: string, password: string, remember = true) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, remember }),
    })
    return handleResponse<{ access_token: string; token_type: string; user: User }>(res)
  },

  register: async (data: { name: string; email: string; password: string; phone?: string; referral_code?: string }) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return handleResponse<{ access_token: string; token_type: string; user: User }>(res)
  },

  /** Sign in with Apple — entra ou cria a conta com o token da Apple. */
  apple: async (data: { identity_token: string; name?: string; referral_code?: string }) => {
    const res = await fetch(`${API_URL}/auth/apple`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return handleResponse<{ access_token: string; token_type: string; user: User }>(res)
  },

  getMe: async () => {
    const res = await fetch(`${API_URL}/auth/me`, { headers: getAuthHeaders() })
    return handleResponse<User>(res)
  },

  updateProfile: async (data: Partial<User>) => {
    const res = await fetch(`${API_URL}/auth/profile`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<User>(res)
  },

  changePassword: async (current_password: string, new_password: string) => {
    const res = await fetch(`${API_URL}/auth/change-password`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ current_password, new_password }),
    })
    return handleResponse<{ message: string }>(res)
  },

  forgotPassword: async (email: string) => {
    const res = await fetch(`${API_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    return handleResponse<{ message: string; code: string | null; expires_in_minutes: number; email_configured?: boolean }>(res)
  },

  resetPassword: async (email: string, code: string, new_password: string) => {
    const res = await fetch(`${API_URL}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, new_password }),
    })
    return handleResponse<{ message: string }>(res)
  },

  deleteAccount: async (password: string, confirmation: string) => {
    const res = await fetch(`${API_URL}/auth/me`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      body: JSON.stringify({ password, confirmation }),
    })
    return handleResponse<{ message: string; deleted_user_email: string; deleted_at: string }>(res)
  },
}

// ── Pets ──────────────────────────────────────────────
export const pets = {
  list: async () => {
    const res = await fetch(`${API_URL}/pets`, { headers: getAuthHeaders() })
    return handleResponse<Pet[]>(res)
  },

  getById: async (id: number) => {
    const res = await fetch(`${API_URL}/pets/${id}`, { headers: getAuthHeaders() })
    return handleResponse<Pet>(res)
  },

  create: async (data: CreatePetData) => {
    const res = await fetch(`${API_URL}/pets`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Pet>(res)
  },

  update: async (id: number, data: UpdatePetData) => {
    const res = await fetch(`${API_URL}/pets/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Pet>(res)
  },

  delete: async (id: number) => {
    const res = await fetch(`${API_URL}/pets/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return handleResponse<{ message: string }>(res)
  },

  uploadPhoto: async (id: number, file: File) => {
    const token = localStorage.getItem('petlife_token')
    const formData = new FormData()
    formData.append('file', await prepareImage(file))
    const res = await fetch(`${API_URL}/pets/${id}/photo`, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData,
    })
    return handleResponse<{ photo_url: string }>(res)
  },

  getFullProfile: async (id: number) => {
    const res = await fetch(`${API_URL}/pets/${id}/full-profile`, { headers: getAuthHeaders() })
    return handleResponse<PetFullProfile>(res)
  },

  toggleLost: async (petId: number, payload: { is_lost: boolean; last_seen?: string; reward?: string }) => {
    const res = await fetch(`${API_URL}/pets/${petId}/lost`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })
    return handleResponse<{
      pet_id: number; is_lost: boolean; lost_at: string | null;
      last_seen: string | null; reward: string | null;
    }>(res)
  },
}

// ── Breeds ────────────────────────────────────────────
export const breeds = {
  list: async (params?: { species?: string; search?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams()
    if (params?.species) qs.set('species', params.species)
    if (params?.search) qs.set('search', params.search)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    const res = await fetch(`${API_URL}/breeds?${qs}`, { headers: getAuthHeaders() })
    return handleResponse<Breed[]>(res)
  },

  getById: async (id: number) => {
    const res = await fetch(`${API_URL}/breeds/${id}`, { headers: getAuthHeaders() })
    return handleResponse<Breed>(res)
  },

  search: async (query: string, species?: string) => {
    const qs = new URLSearchParams({ q: query })
    if (species) qs.set('species', species)
    const res = await fetch(`${API_URL}/breeds/search?${qs}`, { headers: getAuthHeaders() })
    return handleResponse<Breed[]>(res)
  },

  getCareGuide: async (id: number) => {
    const res = await fetch(`${API_URL}/breeds/${id}/care-guide`, { headers: getAuthHeaders() })
    return handleResponse<CareGuide>(res)
  },

  petHealthSuggestions: async (petId: number) => {
    const res = await fetch(`${API_URL}/breeds/pet/${petId}/health-suggestions`, { headers: getAuthHeaders() })
    return handleResponse<{
      pet_id: number
      pet_name: string
      phase: string
      phase_label: string
      age_months: number | null
      suggestions: Array<{
        title: string
        description: string
        category: string
        urgency: 'baixa' | 'media' | 'alta'
        /** Fonte da recomendação, já no idioma do aparelho (ex.: "WSAVA 2024"). */
        source_label?: string
      }>
    }>(res)
  },

  identifyFromPhoto: async (file: File) => {
    const fd = new FormData()
    fd.append('photo', file)
    const token = typeof window !== 'undefined' ? localStorage.getItem('petlife_token') : null
    const res = await fetch(`${API_URL}/breeds/identify-from-photo`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd,
    })
    return handleResponse<{
      species: string
      candidates: Array<{
        breed: string
        name_en?: string
        confidence: number
        reasoning?: string
        breed_id: number | null
      }>
      is_mixed_likely: boolean
      notes: string
    }>(res)
  },
}

// ── Vaccines ──────────────────────────────────────────
export interface ScannedVaccine {
  name: string
  date_given: string | null
  next_due: string | null
  lot: string | null
  vet: string | null
  confidence: number
}
export interface CardScanResult {
  image_quality: 'ok' | 'ruim'
  image_quality_notes?: string
  vaccines: ScannedVaccine[]
  notes?: string
}

export const vaccines = {
  /** Lê a carteirinha por foto. Não grava — devolve pro tutor conferir. */
  scanCard: async (petId: number, file: File) => {
    const fd = new FormData()
    fd.append('file', await prepareImage(file, 2000, 0.9))
    const token = typeof window !== 'undefined' ? localStorage.getItem('petlife_token') : null
    const res = await fetch(`${API_URL}/vaccines/scan-card?pet_id=${petId}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    })
    return handleResponse<CardScanResult>(res)
  },

  list: async (petId?: number) => {
    const qs = petId ? `?pet_id=${petId}` : ''
    const res = await fetch(`${API_URL}/vaccines${qs}`, { headers: getAuthHeaders() })
    return handleResponse<Vaccine[]>(res)
  },

  create: async (data: CreateVaccineData) => {
    const res = await fetch(`${API_URL}/vaccines`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Vaccine>(res)
  },

  update: async (id: number, data: Partial<CreateVaccineData>) => {
    const res = await fetch(`${API_URL}/vaccines/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Vaccine>(res)
  },

  delete: async (id: number) => {
    const res = await fetch(`${API_URL}/vaccines/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return handleResponse<{ message: string }>(res)
  },

  getUpcoming: async (days?: number) => {
    // A rota é /upcoming-reminders com `days_ahead` (não /upcoming com `days`).
    // Com o nome errado a chamada caía na rota /{vaccine_id}, que tentava
    // converter "upcoming" em número e devolvia 422 — o card de vacinas
    // próximas do dashboard nunca carregou.
    const qs = days ? `?days_ahead=${days}` : ''
    const res = await fetch(`${API_URL}/vaccines/upcoming-reminders${qs}`, { headers: getAuthHeaders() })
    return handleResponse<Vaccine[]>(res)
  },

  uploadDocument: async (id: number, file: File) => {
    const token = localStorage.getItem('petlife_token')
    const formData = new FormData()
    formData.append('file', file.type.startsWith('image/') ? await prepareImage(file, 2000, 0.9) : file)
    const res = await fetch(`${API_URL}/vaccines/${id}/upload-document`, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData,
    })
    return handleResponse<{ document_path: string }>(res)
  },
}

// ── Exams ─────────────────────────────────────────────
export const exams = {
  list: async (petId?: number) => {
    const qs = petId ? `?pet_id=${petId}` : ''
    const res = await fetch(`${API_URL}/exams${qs}`, { headers: getAuthHeaders() })
    return handleResponse<Exam[]>(res)
  },

  create: async (data: CreateExamData) => {
    const res = await fetch(`${API_URL}/exams`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Exam>(res)
  },

  update: async (id: number, data: Partial<CreateExamData>) => {
    const res = await fetch(`${API_URL}/exams/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Exam>(res)
  },

  delete: async (id: number) => {
    const res = await fetch(`${API_URL}/exams/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return handleResponse<{ message: string }>(res)
  },

  uploadFile: async (id: number, file: File) => {
    const token = localStorage.getItem('petlife_token')
    const formData = new FormData()
    formData.append('file', file.type.startsWith('image/') ? await prepareImage(file, 2000, 0.9) : file)
    const res = await fetch(`${API_URL}/exams/${id}/upload`, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData,
    })
    return handleResponse<{ file_path: string }>(res)
  },
}

// ── Anamnesis ─────────────────────────────────────────
export const anamnesis = {
  create: async (data: CreateAnamnesisData) => {
    const res = await fetch(`${API_URL}/anamnesis`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Anamnesis>(res)
  },

  getByPet: async (petId: number) => {
    const res = await fetch(`${API_URL}/anamnesis/pet/${petId}`, { headers: getAuthHeaders() })
    return handleResponse<Anamnesis[]>(res)
  },

  getById: async (id: number) => {
    const res = await fetch(`${API_URL}/anamnesis/${id}`, { headers: getAuthHeaders() })
    return handleResponse<Anamnesis>(res)
  },
}

// ── Routines ──────────────────────────────────────────
export const routines = {
  generate: async (petId: number) => {
    const res = await fetch(`${API_URL}/routines/generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ pet_id: petId }),
    })
    return handleResponse<Routine>(res)
  },

  getByPet: async (petId: number) => {
    const res = await fetch(`${API_URL}/routines/pet/${petId}`, { headers: getAuthHeaders() })
    return handleResponse<Routine[]>(res)
  },

  update: async (id: number, data: Partial<Routine>) => {
    const res = await fetch(`${API_URL}/routines/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Routine>(res)
  },
}

// ── Push (servidor) ───────────────────────────────────
export const push = {
  /** Registra o token do aparelho para receber lembretes do servidor. */
  register: async (token: string, platform = 'ios') => {
    const res = await fetch(`${API_URL}/push/register`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ token, platform, environment: 'production' }),
    })
    if (!res.ok) throw new Error('Falha ao registrar push')
  },
}

// ── Gamification ──────────────────────────────────────
export const gamification = {
  /** Evento com prazo (pontos em dobro num desafio) — a tela de desafios mostra o aviso. */
  getEvent: async () => {
    const res = await fetch(`${API_URL}/gamification/event`, { headers: getAuthHeaders() })
    return handleResponse<{ active: boolean; key?: string; challenge_id?: number; challenge_title?: string; multiplier?: number; points?: number; ends_at?: string }>(res)
  },

  getChallenges: async () => {
    const res = await fetch(`${API_URL}/gamification/challenges`, { headers: getAuthHeaders() })
    return handleResponse<Challenge[]>(res)
  },

  getUserChallenges: async () => {
    const res = await fetch(`${API_URL}/gamification/challenges/user`, { headers: getAuthHeaders() })
    return handleResponse<UserChallenge[]>(res)
  },

  startChallenge: async (challengeId: number) => {
    const res = await fetch(`${API_URL}/gamification/challenges/${challengeId}/start`, {
      method: 'POST',
      headers: getAuthHeaders(),
    })
    return handleResponse<UserChallenge>(res)
  },

  completeChallenge: async (challengeId: number) => {
    const res = await fetch(`${API_URL}/gamification/challenges/${challengeId}/complete`, {
      method: 'POST',
      headers: getAuthHeaders(),
    })
    return handleResponse<UserChallenge>(res)
  },

  getLeaderboard: async () => {
    const res = await fetch(`${API_URL}/gamification/leaderboard`, { headers: getAuthHeaders() })
    return handleResponse<LeaderboardEntry[]>(res)
  },

  getUserPoints: async () => {
    const res = await fetch(`${API_URL}/gamification/user/points`, { headers: getAuthHeaders() })
    return handleResponse<UserPoints>(res)
  },
}

// ── Reminders ─────────────────────────────────────────
export const reminders = {
  list: async () => {
    const res = await fetch(`${API_URL}/reminders`, { headers: getAuthHeaders() })
    return handleResponse<Reminder[]>(res)
  },

  create: async (data: CreateReminderData) => {
    const res = await fetch(`${API_URL}/reminders`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Reminder>(res)
  },

  update: async (id: number, data: Partial<CreateReminderData>) => {
    const res = await fetch(`${API_URL}/reminders/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Reminder>(res)
  },

  delete: async (id: number) => {
    const res = await fetch(`${API_URL}/reminders/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return handleResponse<{ message: string }>(res)
  },

  /**
   * Próximos lembretes não concluídos. Com `includeOverdue`, pede também os
   * vencidos (due_date < agora). Servidores antigos ignoram o parâmetro —
   * para um resultado garantido com vencidos, use fetchAgenda() de lib/reminders.
   */
  getUpcoming: async (days?: number, opts: { includeOverdue?: boolean } = {}) => {
    const params = new URLSearchParams()
    // O backend lê days_ahead; 'days' fica por compatibilidade (era ignorado).
    if (days) {
      params.set('days', String(days))
      params.set('days_ahead', String(days))
    }
    if (opts.includeOverdue) params.set('include_overdue', 'true')
    const qs = params.toString() ? `?${params.toString()}` : ''
    const res = await fetch(`${API_URL}/reminders/upcoming${qs}`, { headers: getAuthHeaders() })
    return handleResponse<Reminder[]>(res)
  },

  complete: async (id: number) => {
    const res = await fetch(`${API_URL}/reminders/${id}/complete`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    })
    return handleResponse<Reminder>(res)
  },
}

// ── Walks (Strava-style) ──────────────────────────────
export interface RoutePoint {
  lat: number
  lng: number
  ts: number  // unix ms
  alt?: number
  acc?: number
}

export interface Walk {
  id: number
  pet_id: number
  user_id: number
  started_at: string
  ended_at?: string | null
  duration_seconds: number
  distance_meters: number
  route_points?: RoutePoint[]
  photos?: string[]
  note?: string | null
  mood?: string | null
  weather?: Record<string, unknown> | null
  avg_pace_seconds_per_km?: number | null
  avg_speed_kmh?: number | null
  calories_estimated?: number | null
  elevation_gain_m?: number | null
  is_shared: boolean
  shared_at?: string | null
  share_image_url?: string | null
  created_at: string
  pet_name?: string | null
  pet_photo?: string | null
}

export interface WalkListItem {
  id: number
  pet_id: number
  pet_name?: string | null
  pet_photo?: string | null
  user_id: number
  started_at: string
  ended_at?: string | null
  duration_seconds: number
  distance_meters: number
  avg_pace_seconds_per_km?: number | null
  photos_count: number
  mood?: string | null
  is_shared: boolean
  kudos_count: number
}

export interface WalkStats {
  total_walks: number
  total_distance_meters: number
  total_duration_seconds: number
  current_streak_days: number
  avg_distance_meters: number
  week_distance_meters?: number
  week_walks?: number
}

export interface WalkKudosUser {
  id: number
  name: string
}

export interface WalkKudosResponse {
  walk_id: number
  users: WalkKudosUser[]
  kudos_count: number
  given_by_me: boolean
}

export const walks = {
  start: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/walks/start`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ pet_id }),
    })
    return handleResponse<Walk>(res)
  },

  finish: async (
    id: number,
    data: {
      ended_at: string
      duration_seconds: number
      distance_meters: number
      route_points?: RoutePoint[]
      photos?: string[]
      note?: string
      mood?: string
      weather?: Record<string, unknown>
      elevation_gain_m?: number
    },
  ) => {
    const res = await fetch(`${API_URL}/walks/${id}/finish`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Walk>(res)
  },

  list: async (params?: { pet_id?: number; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams()
    if (params?.pet_id) qs.set('pet_id', String(params.pet_id))
    if (params?.limit) qs.set('limit', String(params.limit))
    if (params?.offset) qs.set('offset', String(params.offset))
    const url = `${API_URL}/walks${qs.toString() ? '?' + qs.toString() : ''}`
    const res = await fetch(url, { headers: getAuthHeaders() })
    return handleResponse<WalkListItem[]>(res)
  },

  getActive: async () => {
    const res = await fetch(`${API_URL}/walks/active`, { headers: getAuthHeaders() })
    return handleResponse<Walk | null>(res)
  },

  getById: async (id: number) => {
    const res = await fetch(`${API_URL}/walks/${id}`, { headers: getAuthHeaders() })
    return handleResponse<Walk>(res)
  },

  update: async (id: number, data: { note?: string; mood?: string; is_shared?: boolean }) => {
    const res = await fetch(`${API_URL}/walks/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<Walk>(res)
  },

  remove: async (id: number) => {
    const res = await fetch(`${API_URL}/walks/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return handleResponse<void>(res)
  },

  uploadPhoto: async (id: number, file: File) => {
    const token = localStorage.getItem('petlife_token')
    const formData = new FormData()
    formData.append('file', await prepareImage(file))
    const res = await fetch(`${API_URL}/walks/${id}/photo`, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData,
    })
    return handleResponse<Walk>(res)
  },

  stats: async (pet_id?: number) => {
    const qs = pet_id ? `?pet_id=${pet_id}` : ''
    const res = await fetch(`${API_URL}/walks/stats${qs}`, { headers: getAuthHeaders() })
    return handleResponse<WalkStats>(res)
  },

  giveKudos: async (walk_id: number) => {
    const res = await fetch(`${API_URL}/walks/${walk_id}/kudos`, {
      method: 'POST',
      headers: getAuthHeaders(),
    })
    return handleResponse<{ walk_id: number; kudos_count: number; given: boolean }>(res)
  },

  removeKudos: async (walk_id: number) => {
    const res = await fetch(`${API_URL}/walks/${walk_id}/kudos`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return handleResponse<{ walk_id: number; kudos_count: number; given: boolean }>(res)
  },

  listKudos: async (walk_id: number) => {
    const res = await fetch(`${API_URL}/walks/${walk_id}/kudos`, { headers: getAuthHeaders() })
    return handleResponse<WalkKudosResponse>(res)
  },

  badges: async () => {
    const res = await fetch(`${API_URL}/walks/badges`, { headers: getAuthHeaders() })
    return handleResponse<WalkBadgesResponse>(res)
  },
}

export interface WalkBadge {
  key: string
  name: string
  emoji: string
  description: string
  current: number
  target: number
  unlocked: boolean
  progress: number
}

export interface WalkBadgesResponse {
  badges: WalkBadge[]
  earned_count: number
  total_count: number
}

// ── Search / Nearby ───────────────────────────────────
export const search = {
  nearby: async (lat: number, lon: number, type: string, radius?: number) => {
    const backendType = type === 'veterinary' ? 'vet' : type
    const qs = new URLSearchParams({ lat: String(lat), lon: String(lon), type: backendType })
    if (radius) qs.set('radius', String(radius))
    type RawPlace = NearbyPlace & { latitude?: number; longitude?: number }
    try {
      const res = await fetch(`${API_URL}/search/nearby?${qs}`, { headers: getAuthHeaders() })
      const raw = await handleResponse<RawPlace[]>(res)
      return raw.map(p => ({ ...p, lat: p.lat ?? p.latitude, lon: p.lon ?? p.longitude }))
    } catch (err) {
      // Os servidores públicos de mapa (Overpass) costumam recusar o IP do nosso
      // servidor, que é compartilhado; o celular do tutor não é bloqueado.
      // Então, se o servidor falhar, o próprio aparelho consulta o mapa.
      const direct = await nearbyFromDevice(lat, lon, backendType, radius ?? 5).catch(() => null)
      if (direct) return direct
      throw err
    }
  },
}

// ── Innovations (Bedtime Story + Snapshot Triage) ─────
export const innovations = {
  bedtimeStory: async (pet_id: number, mood: 'carinhoso' | 'aventura' | 'engraçado' | 'calmo' = 'carinhoso') => {
    const res = await fetch(`${API_URL}/innovations/bedtime-story`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ pet_id, mood }),
    })
    return handleResponse<{ story: string; pet_name: string; mood: string }>(res)
  },

  snapshotTriage: async (pet_id: number, photo: File) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('petlife_token') : null
    const fd = new FormData()
    fd.append('pet_id', String(pet_id))
    fd.append('photo', photo)
    const res = await fetch(`${API_URL}/innovations/snapshot-triage`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd,
    })
    return handleResponse<SnapshotTriageResult>(res)
  },

  painAssessment: async (pet_id: number, photo: File) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('petlife_token') : null
    const fd = new FormData()
    fd.append('pet_id', String(pet_id))
    fd.append('photo', photo)
    const res = await fetch(`${API_URL}/innovations/pain-assessment`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd,
    })
    return handleResponse<PainAssessmentResult>(res)
  },

  stoolAnalysis: async (pet_id: number, photo: File) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('petlife_token') : null
    const fd = new FormData()
    fd.append('pet_id', String(pet_id))
    fd.append('photo', photo)
    const res = await fetch(`${API_URL}/innovations/stool-analysis`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd,
    })
    return handleResponse<StoolAnalysisResult>(res)
  },

  vetScribe: async (pet_id: number, transcript: string) => {
    const res = await fetch(`${API_URL}/innovations/vet-scribe`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ pet_id, transcript }),
    })
    return handleResponse<VetScribeResult>(res)
  },

  // Weight history
  addWeight: async (pet_id: number, weight_kg: number, opts?: { body_condition_score?: number; notes?: string; measured_at?: string }) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/weight`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ weight_kg, ...opts }),
    })
    return handleResponse<{ id: number; weight_kg: number; measured_at: string }>(res)
  },

  weightHistory: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/weight-history`, { headers: getAuthHeaders() })
    return handleResponse<WeightHistory>(res)
  },

  // Behavior Plans
  createBehaviorPlan: async (pet_id: number, issue_type: BehaviorIssueType, intensity: 'leve' | 'moderada' | 'alta', context?: string) => {
    const res = await fetch(`${API_URL}/innovations/behavior-plans`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ pet_id, issue_type, intensity, context }),
    })
    return handleResponse<BehaviorPlanDetail>(res)
  },

  listBehaviorPlans: async () => {
    const res = await fetch(`${API_URL}/innovations/behavior-plans`, { headers: getAuthHeaders() })
    return handleResponse<BehaviorPlanSummary[]>(res)
  },

  getBehaviorPlan: async (id: number) => {
    const res = await fetch(`${API_URL}/innovations/behavior-plans/${id}`, { headers: getAuthHeaders() })
    return handleResponse<BehaviorPlanDetail>(res)
  },

  behaviorCheckIn: async (plan_id: number, day_number: number, progress_score: number, notes?: string) => {
    const res = await fetch(`${API_URL}/innovations/behavior-plans/${plan_id}/check-in`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ day_number, progress_score, notes }),
    })
    return handleResponse<{ id: number; day_number: number; progress_score: number }>(res)
  },

  petlifeWrapped: async (pet_id: number, year?: number) => {
    const qs = year ? `?year=${year}` : ''
    const res = await fetch(`${API_URL}/innovations/petlife-wrapped/${pet_id}${qs}`, { headers: getAuthHeaders() })
    return handleResponse<PetLifeWrapped>(res)
  },

  // Behavior Log
  addBehaviorLog: async (pet_id: number, body: BehaviorLogEntry) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/behavior-log`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    })
    return handleResponse<{ id: number; logged_at: string }>(res)
  },

  getBehaviorLogs: async (pet_id: number, days = 30) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/behavior-log?days=${days}`, { headers: getAuthHeaders() })
    return handleResponse<BehaviorLogsResponse>(res)
  },

  analyzeBehaviorPatterns: async (pet_id: number, days = 30) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/behavior-patterns?days=${days}`, { headers: getAuthHeaders() })
    return handleResponse<BehaviorPatternsResult>(res)
  },

  // Senior protocol
  seniorProtocol: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/senior-protocol`, { headers: getAuthHeaders() })
    return handleResponse<SeniorProtocolResult>(res)
  },

  // Memorial
  setMemorial: async (pet_id: number, owner_message?: string, deceased_at?: string) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/memorial`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ owner_message, deceased_at }),
    })
    return handleResponse<MemorialResult>(res)
  },

  // Stories
  addStory: async (pet_id: number, photo: File, user_caption?: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('petlife_token') : null
    const fd = new FormData()
    fd.append('photo', photo)
    if (user_caption) fd.append('user_caption', user_caption)
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/stories`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd,
    })
    return handleResponse<StoryEntry>(res)
  },

  listStories: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/stories`, { headers: getAuthHeaders() })
    return handleResponse<StoryEntry[]>(res)
  },

  deleteStory: async (story_id: number) => {
    const res = await fetch(`${API_URL}/innovations/stories/${story_id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    if (!res.ok) throw new Error('Erro ao apagar')
  },

  // Multi-tutor sharing
  invitePetShare: async (pet_id: number, email: string, role: 'co_tutor' | 'sitter' | 'familia' = 'co_tutor') => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/share`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email, role }),
    })
    return handleResponse<{ id: number; invite_email: string; role: string; status: string; invite_token: string; share_url: string; user_exists: boolean }>(res)
  },

  listPetShares: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/shares`, { headers: getAuthHeaders() })
    return handleResponse<PetShareEntry[]>(res)
  },

  revokeShare: async (share_id: number) => {
    const res = await fetch(`${API_URL}/innovations/shares/${share_id}`, { method: 'DELETE', headers: getAuthHeaders() })
    return handleResponse<{ message: string }>(res)
  },

  myInvites: async () => {
    const res = await fetch(`${API_URL}/innovations/invites/received`, { headers: getAuthHeaders() })
    return handleResponse<InviteEntry[]>(res)
  },

  acceptInvite: async (token: string) => {
    const res = await fetch(`${API_URL}/innovations/invites/${token}/accept`, { method: 'POST', headers: getAuthHeaders() })
    return handleResponse<{ message: string; pet_id: number; pet_name: string; role: string }>(res)
  },

  declineInvite: async (token: string) => {
    const res = await fetch(`${API_URL}/innovations/invites/${token}/decline`, { method: 'POST', headers: getAuthHeaders() })
    return handleResponse<{ message: string }>(res)
  },

  sharedPets: async () => {
    const res = await fetch(`${API_URL}/innovations/pets/shared-with-me`, { headers: getAuthHeaders() })
    return handleResponse<SharedPet[]>(res)
  },

  // Family tree
  addRelation: async (pet_id: number, related_pet_id: number, relation: 'sibling' | 'parent' | 'offspring' | 'mate' | 'friend') => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/relations`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ related_pet_id, relation }),
    })
    return handleResponse<{ message: string; relation_id: number; status: string }>(res)
  },

  confirmRelation: async (relation_id: number) => {
    const res = await fetch(`${API_URL}/innovations/relations/${relation_id}/confirm`, { method: 'POST', headers: getAuthHeaders() })
    return handleResponse<{ message: string }>(res)
  },

  deleteRelation: async (relation_id: number) => {
    const res = await fetch(`${API_URL}/innovations/relations/${relation_id}`, { method: 'DELETE', headers: getAuthHeaders() })
    if (!res.ok) throw new Error('Erro ao remover relação')
  },

  familyTree: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/family-tree`, { headers: getAuthHeaders() })
    return handleResponse<FamilyTree>(res)
  },

  listPetActivity: async (pet_id: number, limit = 30) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/activity?limit=${limit}`, { headers: getAuthHeaders() })
    return handleResponse<PetActivityEntry[]>(res)
  },

  healthScore: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/health-score`, { headers: getAuthHeaders() })
    return handleResponse<HealthScore>(res)
  },

  careStreak: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/care-streak`, { headers: getAuthHeaders() })
    return handleResponse<CareStreak>(res)
  },

  healthForecast: async (pet_id: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${pet_id}/health-forecast`, { headers: getAuthHeaders() })
    return handleResponse<HealthForecast>(res)
  },
}

export interface ForecastRisk {
  condition: string
  why: string
  window: string
  likelihood: 'baixa' | 'media' | 'alta'
  prevention: string
}

export interface HealthForecast {
  pet_id: number
  pet_name: string
  summary: string
  overall_risk: 'baixo' | 'moderado' | 'atencao'
  risks: ForecastRisk[]
  checkups_recommended: string[]
  disclaimer: string
}

export interface CareStreak {
  pet_id: number
  pet_name: string
  current_streak: number
  best_streak: number
  did_today: boolean
  active_days_total: number
  next_milestone: number | null
  days_to_milestone: number | null
}

export interface HealthScoreDimension {
  key: string
  label: string
  score: number
  weight: number
  points: number
  message: string
  status: 'great' | 'good' | 'warn' | 'bad'
}

export interface HealthScore {
  pet_id: number
  pet_name: string
  score: number
  grade: string
  tier: 'excelente' | 'saudavel' | 'atencao' | 'cuidado'
  breakdown: HealthScoreDimension[]
  top_action: { key: string; label: string; message: string }
  computed_at: string
}

export interface PetActivityEntry {
  id: number
  user_id: number
  user_name: string
  action: string
  summary: string | null
  meta: Record<string, unknown> | null
  created_at: string
  is_me: boolean
}

// ── Notifications ─────────────────────────────────────
export interface NotificationItem {
  id: number
  pet_id: number | null
  actor_user_id: number | null
  type: string
  title: string
  body: string | null
  link: string | null
  is_read: boolean
  created_at: string
}

export const notifications = {
  list: async (params?: { limit?: number; unread_only?: boolean }) => {
    const qs = new URLSearchParams()
    if (params?.limit) qs.set('limit', String(params.limit))
    if (params?.unread_only) qs.set('unread_only', 'true')
    const url = `${API_URL}/notifications${qs.toString() ? '?' + qs.toString() : ''}`
    const res = await fetch(url, { headers: getAuthHeaders() })
    return handleResponse<NotificationItem[]>(res)
  },
  unreadCount: async () => {
    const res = await fetch(`${API_URL}/notifications/unread-count`, { headers: getAuthHeaders() })
    return handleResponse<{ count: number }>(res)
  },
  markRead: async (id: number) => {
    const res = await fetch(`${API_URL}/notifications/${id}/read`, {
      method: 'PATCH', headers: getAuthHeaders(),
    })
    return handleResponse<{ id: number; is_read: boolean }>(res)
  },
  markAllRead: async () => {
    const res = await fetch(`${API_URL}/notifications/mark-all-read`, {
      method: 'POST', headers: getAuthHeaders(),
    })
    return handleResponse<{ marked_read: boolean }>(res)
  },
}

export interface PetShareEntry {
  id: number
  user_id: number | null
  invite_email: string
  user_name: string | null
  user_email: string | null
  role: 'co_tutor' | 'sitter' | 'familia'
  status: 'pending' | 'accepted' | 'revoked' | 'declined'
  invited_at: string
  accepted_at: string | null
  is_owner: boolean
  invite_token: string | null
}

export interface InviteEntry {
  id: number
  pet_id: number
  pet_name: string
  pet_photo: string | null
  pet_species: string
  inviter_name: string
  role: 'co_tutor' | 'sitter' | 'familia'
  invited_at: string
  invite_token: string
}

export interface SharedPet {
  share_id: number
  pet_id: number
  pet_name: string
  pet_photo: string | null
  pet_species: string
  owner_name: string
  role: string
  accepted_at: string | null
}

export interface FamilyTreeMember {
  relation_id: number
  pet_id: number
  pet_name: string
  pet_photo: string | null
  pet_species: string
  breed: string | null
  owner_name: string
  status: string
  relation?: string
  is_inbound?: boolean
}

export interface FamilyTree {
  pet_id: number
  pet_name: string
  relations: {
    parent?: FamilyTreeMember[]
    offspring?: FamilyTreeMember[]
    sibling?: FamilyTreeMember[]
    mate?: FamilyTreeMember[]
    friend?: FamilyTreeMember[]
  }
  pending: FamilyTreeMember[]
}

export interface BehaviorLogEntry {
  mood?: 'feliz' | 'neutro' | 'apatico' | 'ansioso' | 'agitado'
  energy?: number
  appetite?: 'normal' | 'reduzido' | 'aumentado' | 'recusou'
  water_intake?: 'normal' | 'reduzido' | 'aumentado'
  stool_quality?: number
  activity_minutes?: number
  notes?: string
}

export interface BehaviorLogsResponse {
  pet_id: number
  pet_name: string
  days_requested: number
  logs: Array<BehaviorLogEntry & { id: number; logged_at: string }>
}

export interface BehaviorPatternsResult {
  summary: string
  patterns: Array<{ observation: string; significance: string }>
  trends?: { mood_trend?: string; energy_trend?: string; appetite_trend?: string }
  alerts: Array<{ signal: string; concern: string; severity: string; action: string }>
  recommendations?: string[]
  disclaimer?: string
  logs_count: number
}

export interface SeniorProtocolResult {
  is_senior: boolean
  pet_name?: string
  age_years?: number
  species?: string
  life_stage?: string
  becomes_senior_at?: string
  message?: string
  exams_protocol?: Array<{ name: string; frequency: string; reason: string }>
  supplements_to_discuss?: Array<{ name: string; purpose: string }>
  lifestyle_recommendations?: string[]
  early_warning_signs?: string[]
  disclaimer?: string
}

export interface MemorialResult {
  pet_id: number
  pet_name: string
  deceased_at: string
  memorial_text: string
  epitaph?: string
  comfort_message?: string
  memorial_url: string
}

export interface StoryEntry {
  id: number
  photo_url: string
  user_caption: string | null
  ai_caption: string | null
  ai_emotion: string | null
  created_at: string
}

export type BehaviorIssueType = 'separation_anxiety' | 'fear' | 'reactivity' | 'aggression' | 'destruction' | 'barking' | 'cat_litter'

export interface WeightHistory {
  pet_id: number
  pet_name: string
  breed_weight_range: string | null
  current_weight: number | null
  entries: Array<{
    id: number
    weight_kg: number
    body_condition_score: number | null
    source: string
    measured_at: string
    notes: string | null
  }>
  alert: { type: 'ganho' | 'perda'; severity: 'media' | 'alta'; message: string } | null
}

export interface BehaviorPlanSummary {
  id: number
  pet_id: number
  pet_name: string
  issue_type: BehaviorIssueType
  intensity: 'leve' | 'moderada' | 'alta'
  status: 'active' | 'completed' | 'paused' | 'abandoned'
  duration_weeks: number
  created_at: string
  completed_at: string | null
  check_ins_count: number
  average_progress: number | null
}

export interface BehaviorPlanDetail extends BehaviorPlanSummary {
  plan_data: {
    issue_label: string
    summary: string
    core_principles: string[]
    warning_signs: string[]
    weeks: Array<{
      week: number
      focus: string
      daily_exercises: Array<{ day: number; title: string; duration_min: number; description: string }>
      milestone: string
    }>
    tools_needed: string[]
    when_to_seek_help: string
    disclaimer: string
  }
  context_notes: string | null
  check_ins: Array<{ day_number: number; progress_score: number; notes: string | null; completed_at: string }>
}

export interface PetLifeWrapped {
  public_token?: string
  pet_id: number
  pet_name: string
  year: number
  title: string
  subtitle: string
  highlights: Array<{ emoji: string; stat: string | number; label: string; narrative: string }>
  milestone_of_the_year?: string
  personality_tag?: string
  narrative: string
  next_year_wish?: string
  share_text: string
  raw_stats: Record<string, number | string>
}

export interface PainAssessmentResult {
  pet_name: string
  species: string
  image_quality: 'ok' | 'ruim'
  image_quality_notes?: string
  scale: string
  total_score?: number | string
  max_possible?: number | string
  pain_level: 'sem dor' | 'leve' | 'moderada' | 'severa'
  interpretation: string
  recommendations: string[]
  disclaimer: string
  // species-specific fields stored loose
  ears?: { score: number | null; notes: string }
  orbitals?: { score: number | null; notes: string }
  muzzle?: { score: number | null; notes: string }
  whiskers?: { score: number | null; notes: string }
  head_position?: { score: number | null; notes: string }
  facial_expression?: { score: number | null; notes: string }
  posture?: { score: number | null; notes: string }
  attention_to_body?: { score: number | null; notes: string }
}

export interface StoolAnalysisResult {
  pet_name: string
  image_quality: 'ok' | 'ruim'
  image_quality_notes?: string
  fecal_score: number | null
  ideal_range: string
  color: string
  color_notes: string
  alerts: string[]
  consistency_notes: string
  urgency: 'rotina' | 'acompanhar' | 'vet_agendar' | 'vet_urgente'
  summary: string
  recommendations: string[]
  disclaimer: string
}

export interface VetScribeResult {
  pet_id: number
  pet_name: string
  subjective: string
  objective: string
  assessment: string
  plan: {
    diagnostic?: string[]
    therapeutic?: string[]
    preventive?: string[]
    recommendations?: string[]
    follow_up?: string
  }
  icd_codes?: string[]
  prescription_summary?: string
  owner_friendly_summary?: string
}

export interface SnapshotTriageResult {
  pet_name: string
  image_quality: 'ok' | 'ruim'
  image_quality_notes: string
  body_condition_score: number | null
  body_condition_notes: string
  eyes: { visible: boolean; concerns: string[]; severity: string }
  dental: { visible: boolean; tartar_level: string; concerns: string[] }
  skin_coat: { concerns: string[]; severity: string }
  posture_behavior: string
  urgency_tier: 'rotina' | 'acompanhar' | 'agendar_vet' | 'vet_urgente'
  summary: string
  recommendations: string[]
  disclaimer: string
}

// ── Vet ───────────────────────────────────────────────
export const vet = {
  registerClinic: async (data: RegisterClinicData) => {
    const res = await fetch(`${API_URL}/vet/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return handleResponse<{ access_token: string; clinic: Clinic }>(res)
  },

  vetLogin: async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/vet/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    return handleResponse<{ access_token: string; clinic: Clinic }>(res)
  },

  getPatients: async (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : ''
    const res = await fetch(`${API_URL}/vet/patients${qs}`, { headers: getAuthHeaders() })
    return handleResponse<VetPatient[]>(res)
  },

  getPatientHistory: async (petId: number) => {
    // rota real: /vet/patient/{id}/full-history (singular, e "full-history").
    // Com o nome errado dava 404 e o histórico do paciente nunca abria.
    const res = await fetch(`${API_URL}/vet/patient/${petId}/full-history`, { headers: getAuthHeaders() })
    return normalizePatientHistory(await handleResponse<PatientHistory>(res))
  },

  addConsultation: async (petId: number, data: ConsultationData) => {
    // rota real: POST /vet/consultation, com pet_id dentro do corpo.
    const res = await fetch(`${API_URL}/vet/consultation`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ ...data, pet_id: petId }),
    })
    return handleResponse<Consultation>(res)
  },
}

// ── AI ────────────────────────────────────────────────
export const ai = {
  chat: async (message: string, petId?: number) => {
    const res = await fetch(`${API_URL}/ai/chat`, {
      method: 'POST',
      headers: getAuthHeaders(),
      // backend espera `question` — mandar `message` quebrava o widget (422)
      body: JSON.stringify({ question: message, pet_id: petId }),
    })
    return handleResponse<{ response: string }>(res)
  },

  analyzeAnamnesis: async (anamnesisId: number) => {
    // rota real: POST /ai/analyze-anamnesis, com o id no corpo.
    const res = await fetch(`${API_URL}/ai/analyze-anamnesis`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ anamnesis_id: anamnesisId }),
    })
    return handleResponse<AIAnalysis>(res)
  },
}

// ── Billing / Assinatura (Apple IAP) ─────────────────────
export const billing = {
  products: async () => {
    const res = await fetch(`${API_URL}/billing/products`)
    return handleResponse<BillingCatalog>(res)
  },

  me: async () => {
    const res = await fetch(`${API_URL}/billing/me`, { headers: getAuthHeaders() })
    return handleResponse<BillingMe>(res)
  },

  webCheckout: async (sku: string, cpf: string) => {
    const res = await fetch(`${API_URL}/billing/web/checkout`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ sku, cpf }),
    })
    return handleResponse<WebCheckoutResult>(res)
  },

  verifyIap: async (proof: { transactionId?: string; receipt?: string; appleProductId: string }) => {
    const res = await fetch(`${API_URL}/billing/iap/verify`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        transaction_id: proof.transactionId,
        receipt: proof.receipt,
        apple_product_id: proof.appleProductId,
      }),
    })
    return handleResponse<{ ok: boolean; tier: string; active_product_sku: string; premium_expires_at: string }>(res)
  },

  restoreIap: async (proof: { transactionId?: string; receipt?: string; appleProductId: string }) => {
    const res = await fetch(`${API_URL}/billing/iap/restore`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        transaction_id: proof.transactionId,
        receipt: proof.receipt,
        apple_product_id: proof.appleProductId,
      }),
    })
    return handleResponse<{ ok: boolean; tier: string; active_product_sku: string; premium_expires_at: string }>(res)
  },
}

// ── Gastos do pet ─────────────────────────────────────
export const expenses = {
  add: async (petId: number, data: { category: string; amount: number; description?: string; spent_at?: string }) => {
    const res = await fetch(`${API_URL}/pets/${petId}/expenses`, {
      method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data),
    })
    return handleResponse<{ id: number; ok: boolean }>(res)
  },
  list: async (petId: number) => {
    const res = await fetch(`${API_URL}/pets/${petId}/expenses`, { headers: getAuthHeaders() })
    return handleResponse<PetExpense[]>(res)
  },
  remove: async (petId: number, expenseId: number) => {
    const res = await fetch(`${API_URL}/pets/${petId}/expenses/${expenseId}`, {
      method: 'DELETE', headers: getAuthHeaders(),
    })
    return handleResponse<void>(res)
  },
  summary: async (petId: number) => {
    const res = await fetch(`${API_URL}/pets/${petId}/expenses/summary`, { headers: getAuthHeaders() })
    return handleResponse<ExpenseSummary>(res)
  },
}

// ── Cio (fêmeas) ──────────────────────────────────────
export const heatCycles = {
  get: async (petId: number) => {
    const res = await fetch(`${API_URL}/pets/${petId}/heat-cycles`, { headers: getAuthHeaders() })
    return handleResponse<HeatCycleOverview>(res)
  },
  /** Próximos cios previstos de todos os pets (alimenta as notificações locais). */
  upcoming: async () => {
    const res = await fetch(`${API_URL}/heat-cycles/upcoming`, { headers: getAuthHeaders() })
    return handleResponse<HeatUpcoming[]>(res)
  },
  add: async (petId: number, data: { started_at: string; ended_at?: string; notes?: string }) => {
    const res = await fetch(`${API_URL}/pets/${petId}/heat-cycles`, {
      method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data),
    })
    return handleResponse<HeatCycleOverview>(res)
  },
  update: async (petId: number, cycleId: number, data: { started_at?: string; ended_at?: string | null; notes?: string | null }) => {
    const res = await fetch(`${API_URL}/pets/${petId}/heat-cycles/${cycleId}`, {
      method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(data),
    })
    return handleResponse<HeatCycleOverview>(res)
  },
  remove: async (petId: number, cycleId: number) => {
    const res = await fetch(`${API_URL}/pets/${petId}/heat-cycles/${cycleId}`, {
      method: 'DELETE', headers: getAuthHeaders(),
    })
    return handleResponse<void>(res)
  },
}

export interface HeatCycle {
  id: number
  started_at: string
  ended_at: string | null
  duration_days: number | null
  notes: string | null
}

export interface HeatUpcoming {
  pet_id: number
  pet_name: string
  species: 'dog' | 'cat'
  next_start: string
  days_until: number
  lead_days: number
}

export interface HeatCycleOverview {
  species: 'dog' | 'cat'
  applicable: boolean
  neutered: boolean
  notify_lead_days: number
  current: { id: number; started_at: string; day: number; expected_end: string; overdue: boolean } | null
  prediction: {
    next_start: string
    days_until: number
    interval_days: number
    duration_days: number
    based_on: 'history' | 'species'
    cycles_used: number
  } | null
  cycles: HeatCycle[]
}

export interface PetExpense {
  id: number
  category: string
  category_label: string
  amount: number
  description: string | null
  spent_at: string
}

export interface ExpenseSummary {
  month_total: number
  by_category: Array<{ category: string; label: string; total: number }>
  months: Array<{ month: string; total: number }>
}

// ── Bem-estar / enriquecimento por IA ─────────────────
export const enrichment = {
  get: async (petId: number) => {
    const res = await fetch(`${API_URL}/innovations/pets/${petId}/enrichment`, { headers: getAuthHeaders() })
    return handleResponse<EnrichmentDay>(res)
  },
}

export interface EnrichmentDay {
  activities: Array<{ title: string; emoji: string; how: string; minutes: number; benefit: string; type: string }>
  tip: string
  pet_id: number
  pet_name: string
}

// ── Admin (painel do dono) ────────────────────────────
export const adminLive = {
  live: async () => {
    const res = await fetch(`${API_URL}/admin/live`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AdminLive>(res)
  },
  insights: async (days = 14) => {
    const res = await fetch(`${API_URL}/admin/insights?days=${days}`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AdminInsights>(res)
  },
  journey: async (userId: number) => {
    const res = await fetch(`${API_URL}/admin/users/${userId}/journey`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AdminJourney>(res)
  },
}

export const adminStats = {
  get: async () => {
    const res = await fetch(`${API_URL}/admin/stats`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AdminStats>(res)
  },
  users: async () => {
    const res = await fetch(`${API_URL}/admin/users`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<{ total: number; users: AdminUser[] }>(res)
  },
  appleDownloads: async () => {
    const res = await fetch(`${API_URL}/admin/apple-downloads`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AppleDownloads>(res)
  },

  locations: async () => {
    const res = await fetch(`${API_URL}/admin/users/locations`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AdminLocations>(res)
  },
  resetRequests: async () => {
    const res = await fetch(`${API_URL}/admin/reset-requests`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<{ pending: number; requests: ResetRequest[] }>(res)
  },
  /** O que os tutores mais perguntam à Vyron — por tema (sem texto das perguntas). */
  subscriptions: async () => {
    const res = await fetch(`${API_URL}/admin/subscriptions`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AdminSubscriptions>(res)
  },
  funnels: async (days = 30) => {
    const res = await fetch(`${API_URL}/admin/funnels?days=${days}`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AdminFunnels>(res)
  },
  platforms: async (days = 30) => {
    const res = await fetch(`${API_URL}/admin/users/platforms?days=${days}`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<PlatformUsage>(res)
  },
  ranking: async (days = 30) => {
    const res = await fetch(`${API_URL}/admin/users/ranking?days=${days}`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<UserRanking>(res)
  },
  aiTopics: async (days = 90) => {
    const res = await fetch(`${API_URL}/admin/ai-topics?days=${days}`, { headers: getAuthHeaders(), cache: 'no-store' })
    return handleResponse<AiTopicsReport>(res)
  },
  generateResetCode: async (id: number) => {
    const res = await fetch(`${API_URL}/admin/reset-requests/${id}/code`, {
      method: 'POST', headers: getAuthHeaders(),
    })
    return handleResponse<ResetCodeResult>(res)
  },
}

export interface SubscriptionItem {
  user_id: number
  name: string | null
  email: string
  sku: string | null
  tier: string
  price_brl: number
  expires_at: string | null
  is_trial: boolean | null
  auto_renew: boolean | null
  apple_status: number | null
  started_at: string | null
}

export interface AdminSubscriptions {
  items: SubscriptionItem[]
  mrr_brl: number
  mrr_liquido_brl: number
  pagantes: number
  em_teste: number
  testes_sem_renovacao: number
}

export interface AdminFunnels {
  days: number
  quickstart: { exibido: number; salvou: number; pulou: number }
  upsell: { exibido: number; clicou: number }
  planos: { viu_planos: number; paywall: number; checkout_web: number; assinaturas: number }
  avaliacao: { exibido: number; foi_pra_loja: number; adiou: number }
}

export interface PlatformUsageUser {
  user_id: number
  name: string | null
  email: string
  opens: number
  first_open: string | null
  last_open: string | null
}

export interface PlatformUsage {
  days: number
  users_by_platform: Record<string, number>
  android_users: PlatformUsageUser[]
}

export interface UserRankingItem {
  user_id: number
  name: string | null
  email: string
  tier: string
  opens: number
  active_days: number
  last_open: string | null
}

export interface UserRanking {
  days: number
  items: UserRankingItem[]
}

export interface ResetRequest {
  id: number
  email: string
  name: string | null
  phone: string | null
  created_at: string
}

export interface ResetCodeResult {
  code: string
  email: string
  name: string | null
  phone: string | null
  message: string
  whatsapp_url: string | null
  expires_in_minutes: number
}

export interface AppleDownloads {
  available: boolean
  total?: number
  by_country?: Array<{ country: string; count: number }>
  days?: Array<{ date: string; reported: boolean; total: number; by_country: Record<string, number> }>
}

export interface AdminLocations {
  located: number
  total_users: number
  by_state: Array<{ state: string; count: number }>
  points: Array<{ id: number; name: string; lat: number; lng: number; source: string | null; state: string | null }>
  /** País/cidade derivados de IP no login (geo_service). Podem faltar em respostas antigas. */
  geo_located?: number
  by_country?: Array<{ country: string; count: number }>
  by_city?: Array<{ city: string; country: string; count: number }>
  foreign_users?: Array<{ id: number; name: string; country: string; city: string | null; region: string | null }>
}

export interface AdminUser {
  id: number
  name: string
  email: string
  phone: string | null
  tier: string
  is_vet: boolean
  created_at: string | null
  last_seen_at: string | null
  pets: number
  opens: number
  walks: number
}

export interface AdminLive {
  generated_at: string
  feed: Array<{ kind: string; at: string; user_id?: number; name?: string; platform?: string; detail?: string; species?: string; product?: string }>
  online: Array<{ user_id: number; name: string; path: string | null; platform: string | null; at: string }>
  online_anonymous: number
}
export interface AdminJourney {
  user: { id: number; name: string; email: string; created_at: string; last_seen_at: string | null; premium_tier: string; active_product_sku: string | null; premium_expires_at: string | null; apple: boolean; geo_city: string | null; geo_region: string | null }
  totals: { opens: number; active_days: number; errors: number; paywalls: number; app_version: string | null; platform: string | null }
  support_messages: number
  feedback: Array<{ rating: number | null; suggestion: string | null; at: string }>
  pets: Array<{ id: number; name: string; species: string; vaccines: number; at: string }>
  events: Array<{ event: string; path: string | null; meta: string | null; platform: string | null; app_version: string | null; at: string }>
}
export interface AdminInsights {
  generated_at: string
  funnel: { days: number; installs: number; start_shown: number; start_pet_done: number; register_view: number; signups: number; signups_apple: number; with_pet: number; with_vaccine: number; returned: number }
  screens: Array<{ path: string; views: number; people: number }>
  errors: Array<{ event: string; path: string; meta: string; last_24h: number; last_7d: number; people: number; last_at: string }>
  cohorts: Array<{ wk: string; size: number; d1: number; d7: number; d30: number }>
  versions: Array<{ platform: string; version: string; users: number }>
  shares: Array<{ event: string; d7: number; d30: number; users: number }>
  found_reports: number
  frustration: {
    paywall: Array<{ id: number; name: string; n: number; last_at: string }>
    repeated_errors: Array<{ id: number; name: string; meta: string | null; path: string | null; n: number; last_at: string }>
    no_pet: Array<{ id: number; name: string; created_at: string }>
  }
}
export interface AdminTodayCount { today: number; yesterday: number }
export interface AdminStats {
  generated_at: string
  today?: {
    installs: AdminTodayCount & { by_platform: Record<string, number> }
    signups: AdminTodayCount
    pets: AdminTodayCount
    vaccines: AdminTodayCount
    last_signup_at: string | null
  }
  opens: { total: number; last_30d: number; unique_users: number; reopeners: number; avg_per_user: number; by_day: Array<{ day: string; opens: number; users?: number }> }
  top_features: Array<{ name: string; count: number }>
  activation: { signed_up: number; created_pet: number; created_pet_pct: number; still_active_7d: number; still_active_30d: number; retained_7d: number; retained_7d_base: number; retained_7d_pct: number }
  users: { total: number; new_7d: number; new_30d: number; dau: number; wau: number; mau: number; active_30d_signals: number; vets: number; by_tier: Record<string, number> }
  revenue: { iap_transactions: number; paying_users: number }
  content: { pets: number; pets_by_species: Record<string, number>; vaccines: number; exams: number; reminders: number; anamneses: number; stories: number; expenses_entries: number }
  walks: { total: number; last_30d: number; km_total: number }
  ai: { chat_month: number; analysis_month: number; month: string }
  signups_by_month: Array<{ month: string; count: number }>
  activity_14d: Array<{ day: string; events: number }>
}

// ── Recap mensal ──────────────────────────────────────
export const recap = {
  monthly: async (petId: number) => {
    const res = await fetch(`${API_URL}/pets/${petId}/monthly-recap`, { headers: getAuthHeaders() })
    return handleResponse<MonthlyRecap>(res)
  },
}

export interface MonthlyRecap {
  pet_id: number
  pet_name: string
  month_label: string
  walks: number
  distance_km: number
  active_minutes: number
  stories: number
  vaccines: number
  expenses_total: number
  weight_delta_kg: number | null
}

// ── Exportação PDF (histórico pro veterinário) ────────
export const petExport = {
  /** Baixa o PDF e compartilha (Web Share c/ arquivo no iOS; download no desktop). */
  sharePdf: async (petId: number, petName: string) => {
    const res = await fetch(`${API_URL}/pets/${petId}/export/pdf`, { headers: getAuthHeaders() })
    if (!res.ok) throw new Error('Não foi possível gerar o PDF agora.')
    const blob = await res.blob()
    const file = new File([blob], `petlife-${petName.toLowerCase()}-historico.pdf`, { type: 'application/pdf' })
    const nav = navigator as Navigator & { canShare?: (d?: { files?: File[] }) => boolean }
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: `Histórico de saúde — ${petName}` })
    } else {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = file.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 4000)
    }
  },
}

// ─── Proteção em dia (antiparasitários recorrentes) ───────────────────────────

export interface ProtectionKindStatus {
  kind: 'vermifugo' | 'antipulgas'
  status: 'never' | 'ok' | 'due_soon' | 'overdue'
  next_due: string | null
  days_left: number | null
  product: string | null
  interval_days: number
}

export interface ProtectionPetSummary {
  pet_id: number
  pet_name: string
  species: string
  kinds: ProtectionKindStatus[]
}

export interface ProtectionEntry {
  id: number
  pet_id: number
  kind: string
  product: string | null
  applied_at: string
  interval_days: number
  next_due: string
}

export const protections = {
  summary: async () => {
    const res = await fetch(`${API_URL}/protections/summary`, { headers: getAuthHeaders() })
    return handleResponse<{ pets: ProtectionPetSummary[] }>(res)
  },
  register: async (petId: number, data: { kind: string; product?: string; applied_at?: string; interval_days?: number }) => {
    const res = await fetch(`${API_URL}/pets/${petId}/protections`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return handleResponse<ProtectionEntry>(res)
  },
  list: async (petId: number) => {
    const res = await fetch(`${API_URL}/pets/${petId}/protections`, { headers: getAuthHeaders() })
    return handleResponse<ProtectionEntry[]>(res)
  },
}

// ─── Suporte (conversa tutor ↔ admin) ─────────────────────────────────────────

export interface SupportMsg {
  id: number
  sender: 'user' | 'admin' | 'assistant'
  body: string
  created_at: string
}

export interface SupportThread {
  user_id: number
  name: string | null
  email: string
  last_body: string
  last_sender: string
  last_at: string
  unread: number
}

export const support = {
  list: async () => {
    const res = await fetch(`${API_URL}/support/messages`, { headers: getAuthHeaders() })
    return handleResponse<SupportMsg[]>(res)
  },
  send: async (body: string) => {
    const res = await fetch(`${API_URL}/support/messages`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    })
    return handleResponse<SupportMsg>(res)
  },
  unread: async () => {
    const res = await fetch(`${API_URL}/support/unread`, { headers: getAuthHeaders() })
    return handleResponse<{ unread: number }>(res)
  },
  adminThreads: async () => {
    const res = await fetch(`${API_URL}/support/admin/threads`, { headers: getAuthHeaders() })
    return handleResponse<{ threads: SupportThread[] }>(res)
  },
  adminThread: async (userId: number) => {
    const res = await fetch(`${API_URL}/support/admin/threads/${userId}`, { headers: getAuthHeaders() })
    return handleResponse<{ user: { id: number; name: string | null; email: string }; messages: SupportMsg[] }>(res)
  },
  adminReply: async (userId: number, body: string) => {
    const res = await fetch(`${API_URL}/support/admin/threads/${userId}`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    })
    return handleResponse<SupportMsg>(res)
  },
}

// ─── Growth: indicação + perfil público do pet ────────────────────────────────

export interface ReferralInfo {
  code: string
  referred_count: number
  activated_count?: number
  bonus_days: number
  bonus_tier: string
  can_enter_code?: boolean
}

export interface PublicPetProfile {
  name: string
  species: 'dog' | 'cat'
  breed?: string | null
  birth_date?: string | null
  photo?: string | null
  bio?: string | null
  gender?: string | null
  is_deceased: boolean
  stats: {
    walks_count: number
    walks_km: number
    vaccines_total: number
    vaccines_ok: boolean
    member_since?: string | null
  }
}

export interface AiTopicsReport {
  total: number
  days: number
  topics: Array<{ topic: string; label: string; count: number; pct: number }>
  by_species: Record<string, number>
}

export interface FeedbackItem {
  id: number
  user_id: number
  rating: number | null
  likes_most: string | null
  suggestion: string | null
  can_contact: boolean
  source: string | null
  created_at: string | null
  user_name: string | null
  user_email: string | null
}

export interface FeedbackList {
  total: number
  avg_rating: number | null
  items: FeedbackItem[]
}

export const feedback = {
  /** Leitura das respostas — só admin (403 pros demais). */
  list: async (limit = 200) => {
    const res = await fetch(`${API_URL}/feedback?limit=${limit}`, { headers: getAuthHeaders() })
    return handleResponse<FeedbackList>(res)
  },
  status: async (source = 'popup') => {
    const res = await fetch(`${API_URL}/feedback/status?source=${encodeURIComponent(source)}`, {
      headers: getAuthHeaders(),
    })
    return handleResponse<{ answered: boolean }>(res)
  },
  send: async (data: {
    rating?: number
    likes_most?: string
    suggestion?: string
    can_contact?: boolean
    source?: string
  }) => {
    const res = await fetch(`${API_URL}/feedback`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse<{ ok: boolean; id: number }>(res)
  },
  /** Convite pra avaliar na App Store — o servidor decide quem é "ativo". */
  storeInvite: async () => {
    const res = await fetch(`${API_URL}/feedback/store-invite`, { headers: getAuthHeaders() })
    return handleResponse<{ eligible: boolean; active_days: number | null }>(res)
  },
}

export const growth = {
  myReferral: async () => {
    const res = await fetch(`${API_URL}/referrals/me`, { headers: getAuthHeaders() })
    return handleResponse<ReferralInfo>(res)
  },
  redeemCode: async (code: string) => {
    const res = await fetch(`${API_URL}/referrals/redeem`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ code }),
    })
    return handleResponse<{ ok: boolean; rewarded: boolean }>(res)
  },
  togglePublicProfile: async (petId: number, isPublic: boolean) => {
    const res = await fetch(`${API_URL}/pets/${petId}/public-profile`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ is_public: isPublic }),
    })
    return handleResponse<{ is_public: boolean; public_slug: string | null }>(res)
  },
  publicPet: async (slug: string) => {
    const res = await fetch(`${API_URL}/public/pet-profile/${slug}`)
    return handleResponse<PublicPetProfile>(res)
  },
}

export type PlanTier = 'free' | 'plus' | 'pro'

export interface BillingProduct {
  sku: string
  tier: PlanTier
  apple_product_id: string
  name: string
  price_brl: number
  cadence: 'monthly' | 'annual'
  has_trial: boolean
}

export interface BillingCatalog {
  products: BillingProduct[]
  quotas: Record<PlanTier, { pets: number; ai_chat: number; ai_analysis: number }>
  free_quotas: { pets: number; ai_chat: number; ai_analysis: number }
  currency: string
  web_checkout?: boolean
}

export interface WebCheckoutResult {
  invoice_url: string
}

export interface BillingMe {
  tier: PlanTier
  active_product_sku: string | null
  premium_expires_at: string | null
  is_premium: boolean
  trial_used: boolean
  had_subscription?: boolean
  usage: {
    tier: PlanTier
    month: string
    limits: { pets: number; ai_chat: number; ai_analysis: number }
    used: { pets: number; ai_chat: number; ai_analysis: number }
  }
}

/**
 * O teste grátis vale uma vez por pessoa (os 4 planos estão no mesmo grupo da
 * App Store). Só promete quando o servidor confirma que a pessoa nunca assinou:
 * sem resposta, assinante atual ou com histórico de assinatura/teste = não.
 */
export function trialAvailable(me: BillingMe | null | undefined): boolean {
  if (!me) return false
  return !me.is_premium && !me.trial_used && !me.premium_expires_at && me.had_subscription === false
}

// ── Types ─────────────────────────────────────────────
export interface User {
  id: number
  name: string
  email: string
  phone?: string
  avatar_url?: string
  is_vet?: boolean
  has_apple?: boolean
  has_password?: boolean
  points?: number
  level?: number
  badge?: string
  created_at?: string
}

export interface Pet {
  id: number
  name: string
  species: 'dog' | 'cat' | 'other'
  breed_id?: number
  breed?: Breed
  birth_date?: string
  weight?: number
  /** Cor da pelagem, texto livre ("caramelo"). Não é a cor do tema. */
  color?: string
  /** Cor escolhida para o pet (#rrggbb). Sem ela, `petColor` deriva uma do id. */
  theme_color?: string | null
  gender?: 'male' | 'female'
  neutered?: boolean
  microchip?: string
  bio?: string
  photo_url?: string
  owner_id?: number
  created_at?: string
  is_public?: boolean
  public_slug?: string | null
  /** Chave aleatória do link público (carteirinha). Pets antigos podem não ter. */
  public_token?: string | null
}

export interface CreatePetData {
  name: string
  species: 'dog' | 'cat' | 'other'
  breed_id?: number
  birth_date?: string
  weight?: number
  color?: string
  theme_color?: string | null
  gender?: 'male' | 'female'
  neutered?: boolean
  microchip?: string
  bio?: string
}

/** PUT /pets/:id — null limpa o campo (ex.: breed_id ao trocar a espécie). */
export type UpdatePetData = { [K in keyof CreatePetData]?: CreatePetData[K] | null }

/**
 * A API devolve os campos do pet na RAIZ (não dentro de `pet`), e usa
 * `walk_routines`/`anamneses`. Os nomes antigos aqui não existiam na resposta.
 */
export interface PetFullProfile extends Pet {
  vaccines: Vaccine[]
  exams: Exam[]
  walk_routines: Routine[]
  anamneses: Anamnesis[]
  reminders: Reminder[]
}

export interface Breed {
  id: number
  name: string
  species: 'dog' | 'cat'
  size?: 'small' | 'medium' | 'large' | 'giant'
  energy_level?: number
  grooming_needs?: number
  temperament?: string[]
  life_expectancy_min?: number
  life_expectancy_max?: number
  weight_min?: number
  weight_max?: number
  description?: string
  characteristics?: string
}

export interface CareGuide {
  breed_id: number
  feeding_tips: string
  exercise_recommendations: string
  grooming_guide: string
  health_alerts: string
  training_tips: string
  generated_at?: string
}

export interface Vaccine {
  id: number
  pet_id: number
  pet?: Pet
  name: string
  date_given: string
  next_due?: string
  veterinarian?: string
  lot_number?: string
  document_path?: string
  notes?: string
  status?: 'up_to_date' | 'upcoming' | 'overdue'
}

export interface CreateVaccineData {
  pet_id: number
  name: string
  date_given: string
  next_due?: string
  veterinarian?: string
  lot_number?: string
  notes?: string
}

export interface Exam {
  id: number
  pet_id: number
  pet?: Pet
  name: string
  type: string
  date: string
  result?: string
  veterinarian?: string
  file_path?: string
  notes?: string
  created_at?: string
}

export interface CreateExamData {
  pet_id: number
  name: string
  type: string
  date: string
  result?: string
  veterinarian?: string
  notes?: string
}

export interface Anamnesis {
  id: number
  pet_id: number
  symptoms: string
  duration?: string
  behavior_changes?: string
  appetite?: string
  water_intake?: string
  medications?: string
  notes?: string
  ai_analysis?: AIAnalysis
  created_at: string
}

export interface CreateAnamnesisData {
  pet_id: number
  symptoms: string
  duration?: string
  behavior_changes?: string
  appetite?: string
  water_intake?: string
  medications?: string
  notes?: string
}

export interface AIAnalysis {
  urgency_level: 'low' | 'medium' | 'high' | 'emergency'
  analysis: string
  recommendations: string[]
  possible_conditions?: string[]
  seek_vet_immediately?: boolean
}

export interface Routine {
  id: number
  pet_id: number
  walks_per_day?: number
  walk_duration_minutes?: number
  /** Pode faltar em rotinas antigas — sempre acesse com `?? []`. */
  walk_times?: string[]
  exercise_type?: string
  tips?: string[]
  precautions?: string[]
  equipment?: string[]
  weekly_plan?: Record<string, string>
  notes?: string | null
  generated_at?: string
  created_at?: string
}

export interface Challenge {
  id: number
  title: string
  description: string
  category: string
  points: number
  difficulty: 'easy' | 'medium' | 'hard'
  duration_days?: number
  icon?: string
  requirements?: string[]
}

export interface UserChallenge {
  id: number
  challenge_id: number
  challenge?: Challenge
  /** Valores do backend (ChallengeStatusEnum). Filtrar por 'active' nunca
   *  casava: desafio iniciado sumia da aba Ativos e continuava em Disponíveis. */
  status: 'not_started' | 'in_progress' | 'completed'
  completed_at?: string
  progress?: number
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  user_name: string
  total_points: number
  level: number
  badges_count?: number
}

export interface UserPoints {
  total_points: number
  level: number
  /** Pode faltar em respostas antigas — acesse com `?? []`. */
  badges_earned?: string[]
  points_in_level?: number
  points_per_level?: number
  points_to_next_level?: number
}

export interface Reminder {
  id: number
  pet_id?: number
  pet?: Pet
  title: string
  description?: string
  due_date: string
  type: string
  is_completed: boolean
  completed_at?: string
  /** Repete a cada N dias (1–365). Ausente em servidores antigos. */
  repeat_days?: number | null
  /**
   * Última data em que a repetição ainda vale (ISO local, sem Z). O servidor
   * compara next_due <= repeat_until: mande o fim do dia ('…T23:59:00').
   */
  repeat_until?: string | null
}

export interface CreateReminderData {
  pet_id?: number
  title: string
  description?: string
  /** ISO local sem fuso ('YYYY-MM-DDTHH:mm:00') — use toNaiveISO() de lib/reminders. */
  due_date: string
  type: string
  repeat_days?: number | null
  repeat_until?: string | null
}

// ── Busca de clínicas direto do aparelho (plano B do /search/nearby) ─────────
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://z.overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
]
function haversineKm(a: number, b: number, c: number, d: number): number {
  const r = (x: number) => (x * Math.PI) / 180
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}
async function nearbyFromDevice(lat: number, lon: number, type: string, radiusKm: number): Promise<NearbyPlace[]> {
  const f = type === 'vet' ? '["amenity"="veterinary"]' : '["shop"="pet"]'
  const m = Math.round(Math.min(radiusKm, 50) * 1000)
  const q = `[out:json][timeout:20];(node${f}(around:${m},${lat},${lon});way${f}(around:${m},${lat},${lon}););out center tags;`
  for (const url of OVERPASS_MIRRORS) {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 15000)
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), signal: ctrl.signal })
      clearTimeout(timer)
      if (!res.ok) continue
      const data = await res.json() as { elements?: Array<{ lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> }
      const out: NearbyPlace[] = []
      for (const el of data.elements ?? []) {
        const la = el.lat ?? el.center?.lat
        const lo = el.lon ?? el.center?.lon
        if (la == null || lo == null) continue
        const tg = el.tags ?? {}
        const addr = [tg['addr:street'] && `${tg['addr:street']}${tg['addr:housenumber'] ? ', ' + tg['addr:housenumber'] : ''}`, tg['addr:city']].filter(Boolean).join(' · ')
        out.push({
          name: tg.name || tg.operator || 'Sem nome',
          address: addr || tg['addr:full'] || '',
          phone: tg.phone || tg['contact:phone'] || undefined,
          distance_km: Math.round(haversineKm(lat, lon, la, lo) * 100) / 100,
          lat: la, lon: lo, type,
        })
      }
      return out.sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0)).slice(0, 30)
    } catch { /* tenta o próximo espelho */ }
  }
  return nearbyFromPhoton(lat, lon, type, radiusKm)
}

/** Última reserva: Photon (busca do OpenStreetMap mantida pela Komoot), que
 * costuma estar de pé quando os espelhos do Overpass caem juntos. */
async function nearbyFromPhoton(lat: number, lon: number, type: string, radiusKm: number): Promise<NearbyPlace[]> {
  const [q, tag] = type === 'vet' ? ['veterinario', 'amenity:veterinary'] : ['pet shop', 'shop:pet']
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(`https://photon.komoot.io/api/?${new URLSearchParams({ q, lat: String(lat), lon: String(lon), limit: '50', osm_tag: tag })}`, { signal: ctrl.signal })
    if (!res.ok) throw new Error('mapa indisponível')
    const data = await res.json() as { features?: Array<{ geometry?: { coordinates?: [number, number] }; properties?: Record<string, string> }> }
    const maxKm = Math.max(radiusKm, 5) * 2
    const out: NearbyPlace[] = []
    for (const f of data.features ?? []) {
      const c = f.geometry?.coordinates
      if (!c) continue
      const [lo, la] = c
      const d = haversineKm(lat, lon, la, lo)
      if (d > maxKm) continue
      const pr = f.properties ?? {}
      out.push({
        name: pr.name || 'Sem nome',
        address: [pr.street && `${pr.street}${pr.housenumber ? ', ' + pr.housenumber : ''}`, pr.city].filter(Boolean).join(' · '),
        distance_km: Math.round(d * 100) / 100,
        lat: la, lon: lo, type,
      })
    }
    return out.sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0)).slice(0, 30)
  } catch {
    throw new Error('mapa indisponível')
  } finally {
    clearTimeout(timer)
  }
}

export interface NearbyPlace {
  name: string
  address: string
  phone?: string
  rating?: number
  distance_km?: number
  lat?: number
  lon?: number
  type: string
  open_now?: boolean
}

export interface RegisterClinicData {
  clinic_name: string
  cnpj: string
  phone: string
  email: string
  password: string
  address: string
  specialty?: string
}

export interface Clinic {
  id: number
  clinic_name: string
  cnpj: string
  phone: string
  email: string
  address: string
  specialty?: string
}

export interface VetPatient {
  pet_id: number
  pet_name: string
  species: string
  breed?: string
  owner_name: string
  owner_phone?: string
  last_visit?: string
  alerts?: string[]
  photo_url?: string
}

export interface PatientHistory {
  pet: Pet
  owner: User
  vaccines: Vaccine[]
  exams: Exam[]
  anamnesis: Anamnesis[]
  consultations: Consultation[]
}

/** A tela desestrutura tudo de uma vez; listas ausentes viravam undefined e
 *  `anamnesis.length` derrubava a página. Normaliza antes de usar. */
export function normalizePatientHistory(h: unknown): PatientHistory {
  const raw = (h ?? {}) as Record<string, unknown>
  return {
    ...raw,
    vaccines: (raw.vaccines as Vaccine[]) ?? [],
    exams: (raw.exams as Exam[]) ?? [],
    anamnesis: (raw.anamnesis as Anamnesis[]) ?? (raw.anamneses as Anamnesis[]) ?? [],
    consultations: (raw.consultations as Consultation[]) ?? [],
  } as PatientHistory
}

export interface Consultation {
  id: number
  pet_id: number
  vet_id?: number
  date: string
  diagnosis?: string
  treatment?: string
  notes?: string
  follow_up_date?: string
  created_at?: string
}

export interface ConsultationData {
  date: string
  diagnosis?: string
  treatment?: string
  notes?: string
  follow_up_date?: string
}

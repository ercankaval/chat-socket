import { log } from './logger';
import type {
  AuthResponse,
  Conversation,
  Message,
  UserSummary,
} from './types';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
if (!API_URL) {
  throw new Error('Missing EXPO_PUBLIC_API_URL in .env');
}

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const method = init.method ?? 'GET';
  log.debug('api', `${method} ${path}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch (e) {
    const message = (e as Error).message;
    log.warn('api', `${method} ${path} network error`, { message });
    throw new ApiError(0, `Network error: ${message}`, null);
  }

  const text = await res.text();
  const body = text ? safeJson(text) : null;

  if (!res.ok) {
    const message =
      (body && typeof body === 'object' && 'message' in body
        ? String((body as { message: unknown }).message)
        : null) ??
      `HTTP ${res.status}`;
    log.warn('api', `${method} ${path} -> ${res.status}`, { message });
    throw new ApiError(res.status, message, body);
  }
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// ---------- Auth ----------
export const auth = {
  signup: (email: string, password: string, displayName: string) =>
    request<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    }),
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
};

// ---------- Users ----------
export const users = {
  me: () => request<UserSummary>('/api/users/me'),
  list: (q?: string) =>
    request<UserSummary[]>(`/api/users${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  updateMe: (displayName: string) =>
    request<UserSummary>('/api/users/me', {
      method: 'PUT',
      body: JSON.stringify({ displayName }),
    }),
};

// ---------- Conversations ----------
export const conversations = {
  list: () => request<Conversation[]>('/api/conversations'),
  createDirect: (otherUserId: string) =>
    request<Conversation>('/api/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ otherUserId }),
    }),
  createGroup: (name: string, memberIds: string[]) =>
    request<Conversation>('/api/conversations/group', {
      method: 'POST',
      body: JSON.stringify({ name, memberIds }),
    }),
  messages: (id: string, limit = 200) =>
    request<Message[]>(`/api/conversations/${id}/messages?limit=${limit}`),
};

// ---------- Push tokens ----------
export type PushPlatform = 'ios' | 'android';

export const pushTokens = {
  register: (token: string, platform: PushPlatform) =>
    request<void>('/api/users/me/push-tokens', {
      method: 'POST',
      body: JSON.stringify({ token, platform }),
    }),
  unregister: (token: string) =>
    request<void>(`/api/users/me/push-tokens/${encodeURIComponent(token)}`, {
      method: 'DELETE',
    }),
};

export { ApiError };

/**
 * Lightweight, transport-based logger.
 *
 * - Levels: debug | info | warn | error
 * - Dev: prints to console. Prod: drops debug/info by default, but always
 *   keeps the last N entries in an in-memory ring buffer so they can be
 *   attached to a crash report (Sentry/Datadog) later.
 * - Sensitive keys (token, password, authorization, secret) are redacted
 *   recursively before being handed to any transport.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogEntry = {
  ts: number;
  level: LogLevel;
  tag: string;
  msg: string;
  data?: unknown;
};

export type LogTransport = {
  name: string;
  minLevel?: LogLevel;
  write(entry: LogEntry): void;
};

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEYS = new Set([
  'token',
  'authtoken',
  'authorization',
  'password',
  'secret',
  'apikey',
  'api_key',
]);

const REDACTED = '[redacted]';

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value == null) return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? REDACTED : redact(v, depth + 1);
    }
    return out;
  }
  return value;
}

// ---------- Transports ----------

const consoleTransport: LogTransport = {
  name: 'console',
  write(entry) {
    const head = `[${entry.tag}] ${entry.msg}`;
    const args = entry.data === undefined ? [head] : [head, entry.data];
    switch (entry.level) {
      case 'debug':
      case 'info':
        // eslint-disable-next-line no-console
        console.log(...args);
        break;
      case 'warn':
        // eslint-disable-next-line no-console
        console.warn(...args);
        break;
      case 'error':
        // eslint-disable-next-line no-console
        console.error(...args);
        break;
    }
  },
};

const BUFFER_SIZE = 200;
const ring: LogEntry[] = [];

const bufferTransport: LogTransport = {
  name: 'buffer',
  write(entry) {
    ring.push(entry);
    if (ring.length > BUFFER_SIZE) ring.shift();
  },
};

/** Snapshot of the in-memory log buffer — handy for crash reports. */
export function getLogBuffer(): LogEntry[] {
  return ring.slice();
}

export function clearLogBuffer(): void {
  ring.length = 0;
}

// ---------- Core ----------

let minLevel: LogLevel = __DEV__ ? 'debug' : 'warn';
const transports: LogTransport[] = __DEV__
  ? [consoleTransport, bufferTransport]
  : [bufferTransport];

export function setLogLevel(level: LogLevel): void {
  minLevel = level;
}

export function addLogTransport(t: LogTransport): () => void {
  transports.push(t);
  return () => {
    const i = transports.indexOf(t);
    if (i >= 0) transports.splice(i, 1);
  };
}

function emit(level: LogLevel, tag: string, msg: string, data?: unknown): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) return;
  const entry: LogEntry = {
    ts: Date.now(),
    level,
    tag,
    msg,
    data: data === undefined ? undefined : redact(data),
  };
  for (const t of transports) {
    if (t.minLevel && LEVEL_ORDER[level] < LEVEL_ORDER[t.minLevel]) continue;
    try {
      t.write(entry);
    } catch {
      // never let a transport break the caller
    }
  }
}

export const log = {
  debug: (tag: string, msg: string, data?: unknown) => emit('debug', tag, msg, data),
  info: (tag: string, msg: string, data?: unknown) => emit('info', tag, msg, data),
  warn: (tag: string, msg: string, data?: unknown) => emit('warn', tag, msg, data),
  error: (tag: string, msg: string, data?: unknown) => emit('error', tag, msg, data),
};

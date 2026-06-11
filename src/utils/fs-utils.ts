/* fs-utils.ts — Shared filesystem helpers.
 *
 * Consolidates the repeated JSON-read/write/ensureDir patterns that were
 * copy-pasted 25+ times across extension.ts.  Every caller that previously
 * did the `try { JSON.parse(fs.readFileSync(p,'utf-8') || '{}') } catch {}`
 * dance can now use `readJsonSafe(p)` instead. */

import * as fs from 'fs';
import * as path from 'path';

// ── Read helpers ─────────────────────────────────────────────

/** Read a text file, returning `''` on any error (missing, permission, etc.). */
export function safeReadText(p: string): string {
    try { return fs.readFileSync(p, 'utf-8'); } catch { return ''; }
}

/**
 * Read a JSON file and return the parsed object.
 * Returns `fallback` (default `{}`) when the file is missing or malformed.
 */
export function readJsonSafe<T = Record<string, any>>(p: string, fallback?: T): T {
    try {
        if (!fs.existsSync(p)) return (fallback ?? {}) as T;
        return JSON.parse(fs.readFileSync(p, 'utf-8') || '{}') as T;
    } catch {
        return (fallback ?? {}) as T;
    }
}

// ── Write helpers ────────────────────────────────────────────

/** `fs.mkdirSync(dir, { recursive: true })` wrapped in a silent try/catch. */
export function ensureDirSync(dir: string): void {
    try { fs.mkdirSync(dir, { recursive: true }); } catch { /* exists */ }
}

/**
 * Write `data` as pretty-printed JSON. Parent directories are created
 * automatically.  An optional `merge` flag (default `false`) reads the
 * existing file first and shallow-merges the new keys on top — useful for
 * config files where you don't want to blow away unrelated fields.
 */
export function writeJsonSafe(p: string, data: Record<string, any>, merge = false): void {
    ensureDirSync(path.dirname(p));
    let out = data;
    if (merge) {
        const cur = readJsonSafe(p);
        out = { ...cur, ...data };
    }
    fs.writeFileSync(p, JSON.stringify(out, null, 2));
}

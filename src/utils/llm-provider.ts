/* llm-provider.ts — Shared LLM engine detection helpers.
 *
 * The Ollama/LM Studio probing logic (hit /api/tags or /v1/models, extract
 * model lists) was duplicated in 5+ places across extension.ts:
 *   - listInstalledModels()
 *   - first-run wizard
 *   - _autoPickInstalledModelIfMissing()
 *   - engine-URL recovery
 *   - diagnose command
 *
 * This module provides a single source of truth for engine detection. */

import axios from 'axios';

// ── Constants ────────────────────────────────────────────────

export const OLLAMA_DEFAULT_URL = 'http://127.0.0.1:11434';
export const LMSTUDIO_DEFAULT_URL = 'http://127.0.0.1:1234';

// ── Engine detection ─────────────────────────────────────────

/** Returns `true` when the configured base URL looks like LM Studio. */
export function isLMStudioEngine(ollamaBase: string): boolean {
    return ollamaBase.includes('1234') || ollamaBase.includes('v1');
}

// ── Model types ──────────────────────────────────────────────

export interface DetectedModel {
    id: string;
    backend: 'ollama' | 'lmstudio';
    /** Byte-size of the model (Ollama provides this; LM Studio does not). */
    size?: number;
}

// ── Probing helpers ──────────────────────────────────────────

/**
 * Query a running Ollama instance for installed models.
 * Returns an empty array when Ollama is unreachable.
 */
export async function queryOllamaModels(
    baseUrl = OLLAMA_DEFAULT_URL,
    timeout = 2500,
): Promise<DetectedModel[]> {
    try {
        const r = await axios.get(`${baseUrl.replace(/\/+$/, '')}/api/tags`, { timeout });
        const models: any[] = r.data?.models || [];
        return models
            .filter((m: any) => m?.name)
            .map((m: any) => ({ id: m.name, backend: 'ollama' as const, size: m.size }));
    } catch { return []; }
}

/**
 * Query a running LM Studio instance for loaded models.
 * Returns an empty array when LM Studio is unreachable.
 */
export async function queryLMStudioModels(
    baseUrl = LMSTUDIO_DEFAULT_URL,
    timeout = 2500,
): Promise<DetectedModel[]> {
    try {
        const r = await axios.get(`${baseUrl.replace(/\/+$/, '')}/v1/models`, { timeout });
        const models: any[] = r.data?.data || [];
        return models
            .filter((m: any) => m?.id)
            .map((m: any) => ({ id: m.id, backend: 'lmstudio' as const }));
    } catch { return []; }
}

/**
 * Detect **all** models from both Ollama and LM Studio.
 * `preferredBackend` determines which engine is tried first; the other is
 * used as a fallback when the preferred one returns nothing.
 */
export async function detectAllModels(
    preferredBackend: 'ollama' | 'lmstudio' = 'ollama',
    opts?: { ollamaUrl?: string; lmStudioUrl?: string; timeout?: number },
): Promise<DetectedModel[]> {
    const ollamaUrl = opts?.ollamaUrl ?? OLLAMA_DEFAULT_URL;
    const lmUrl = opts?.lmStudioUrl ?? LMSTUDIO_DEFAULT_URL;
    const tmo = opts?.timeout ?? 2500;

    const queryPrimary = preferredBackend === 'lmstudio'
        ? () => queryLMStudioModels(lmUrl, tmo)
        : () => queryOllamaModels(ollamaUrl, tmo);
    const queryFallback = preferredBackend === 'lmstudio'
        ? () => queryOllamaModels(ollamaUrl, tmo)
        : () => queryLMStudioModels(lmUrl, tmo);

    const primary = await queryPrimary();
    if (primary.length > 0) return primary;
    return queryFallback();
}

/**
 * Probe whether a specific model is available on a given engine URL.
 * Returns `true` if the engine is up and the model is listed.
 */
export async function probeModelOnEngine(
    baseUrl: string,
    modelId: string,
    isLM: boolean,
    timeout = 1500,
): Promise<boolean> {
    try {
        if (isLM) {
            const r = await axios.get(`${baseUrl}/v1/models`, { timeout });
            return Array.isArray(r.data?.data) && r.data.data.some((m: any) => m.id === modelId);
        }
        const r = await axios.get(`${baseUrl}/api/tags`, { timeout });
        return Array.isArray(r.data?.models) && r.data.models.some((m: any) => m.name === modelId);
    } catch { return false; }
}

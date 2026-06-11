/* google-oauth.ts — Shared Google OAuth2 helpers.
 *
 * The "refresh_token → access_token" exchange was copy-pasted twice in
 * extension.ts (Calendar and YouTube OAuth).  This module unifies the
 * HTTP call so both flows share a single, tested code path. */

import axios from 'axios';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

export interface GoogleTokenResponse {
    access_token: string;
    expires_in: number;
    token_type?: string;
    scope?: string;
}

/**
 * Exchange a Google OAuth2 refresh_token for a fresh access_token.
 * Returns `null` on any failure — callers should fall back gracefully.
 */
export async function refreshGoogleAccessToken(params: {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
    timeout?: number;
}): Promise<GoogleTokenResponse | null> {
    const { clientId, clientSecret, refreshToken, timeout = 12000 } = params;
    if (!clientId || !clientSecret || !refreshToken) return null;
    try {
        const body = new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: refreshToken,
            grant_type: 'refresh_token',
        });
        const r = await axios.post(GOOGLE_TOKEN_URL, body.toString(), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout,
            validateStatus: () => true,
        });
        if (r.status >= 200 && r.status < 300 && r.data?.access_token) {
            return {
                access_token: String(r.data.access_token),
                expires_in: r.data.expires_in || 3600,
                token_type: r.data.token_type,
                scope: r.data.scope,
            };
        }
        console.warn('[google-oauth] token refresh failed:', r.status, r.data);
        return null;
    } catch {
        return null;
    }
}

/**
 * Exchange an authorization code for tokens (initial OAuth code flow).
 * Returns the raw Axios response data or `null` on failure.
 */
export async function exchangeGoogleAuthCode(params: {
    code: string;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    timeout?: number;
}): Promise<{ access_token: string; refresh_token?: string; expires_in: number } | null> {
    const { code, clientId, clientSecret, redirectUri, timeout = 15000 } = params;
    try {
        const body = new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
        });
        const r = await axios.post(GOOGLE_TOKEN_URL, body.toString(), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout,
            validateStatus: () => true,
        });
        if (r.status >= 200 && r.status < 300 && r.data?.access_token) {
            return {
                access_token: r.data.access_token,
                refresh_token: r.data.refresh_token,
                expires_in: r.data.expires_in || 3600,
            };
        }
        return null;
    } catch { return null; }
}

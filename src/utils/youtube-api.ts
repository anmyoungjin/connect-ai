/* youtube-api.ts — Shared YouTube Data API helpers.
 *
 * `_fetchChannelSummary()` and `_fetchRecentVideos()` were copy-pasted
 * verbatim into two separate webview panel classes (and partly into a third
 * standalone function).  `_loadCfg()` for parsing the YouTube config.md
 * was duplicated three times.  This module unifies them all. */

import axios from 'axios';
import * as path from 'path';
import { safeReadText } from './fs-utils';

// ── Config loading ───────────────────────────────────────────

export interface YouTubeConfig {
    apiKey: string;
    channelId: string;
}

/**
 * Parse `YOUTUBE_API_KEY` and `YOUTUBE_CHANNEL_ID` from the YouTube agent's
 * `config.md` file.  Returns empty strings when the keys are missing.
 *
 * @param companyDir  The resolved company directory (from `getCompanyDir()`).
 */
export function loadYoutubeConfig(companyDir: string): YouTubeConfig {
    const cfgPath = path.join(companyDir, '_agents', 'youtube', 'config.md');
    const txt = safeReadText(cfgPath);
    const apiM = txt.match(/YOUTUBE_API_KEY\s*[:：=]\s*([A-Za-z0-9_\-]+)/);
    const chM  = txt.match(/YOUTUBE_CHANNEL_ID\s*[:：=]\s*([A-Za-z0-9_\-]+)/);
    return { apiKey: apiM ? apiM[1] : '', channelId: chM ? chM[1] : '' };
}

// ── Channel summary ──────────────────────────────────────────

export interface ChannelSummary {
    id: string;
    title: string;
    desc: string;
    thumb: string;
    subs: number;
    views: number;
    videos: number;
    uploadsPlaylist: string;
}

/**
 * Fetch high-level channel metadata from the YouTube Data API.
 *
 * The two previous copy-pasted versions differed only in description
 * slice length and thumbnail resolution preference.  This version accepts
 * optional overrides so both callers get exactly what they need.
 */
export async function fetchChannelSummary(
    channelId: string,
    apiKey: string,
    opts?: { descMaxLen?: number; thumbPreference?: ('high' | 'medium' | 'default')[] },
): Promise<ChannelSummary | null> {
    const descMax = opts?.descMaxLen ?? 240;
    const thumbPref = opts?.thumbPreference ?? ['high', 'default'];
    try {
        const r = await axios.get('https://www.googleapis.com/youtube/v3/channels', {
            params: { part: 'snippet,statistics,contentDetails', id: channelId, key: apiKey },
            timeout: 10000,
        });
        const it = r.data?.items?.[0];
        if (!it) return null;
        const thumbs = it.snippet?.thumbnails || {};
        const thumb = thumbPref.map(k => thumbs[k]?.url).find(Boolean) || '';
        return {
            id: channelId,
            title: it.snippet?.title || '',
            desc: (it.snippet?.description || '').slice(0, descMax),
            thumb,
            subs: parseInt(it.statistics?.subscriberCount || '0', 10),
            views: parseInt(it.statistics?.viewCount || '0', 10),
            videos: parseInt(it.statistics?.videoCount || '0', 10),
            uploadsPlaylist: it.contentDetails?.relatedPlaylists?.uploads || '',
        };
    } catch { return null; }
}

// ── Recent videos ────────────────────────────────────────────

export interface VideoSummary {
    id: string;
    title: string;
    thumb: string;
    views: number;
    likes: number;
    comments: number;
    publishedAt: string;
}

/**
 * Fetch the most recent videos from a YouTube uploads playlist and enrich
 * them with statistics.
 *
 * The two copy-pasted versions differed in `part` fields and thumbnail
 * fallback order.  This unified version requests the superset of parts
 * and picks the best available thumbnail.
 */
export async function fetchRecentVideos(
    playlistId: string,
    apiKey: string,
    max = 5,
    opts?: { thumbPreference?: ('high' | 'medium' | 'default')[] },
): Promise<VideoSummary[]> {
    if (!playlistId) return [];
    const thumbPref = opts?.thumbPreference ?? ['high', 'medium', 'default'];
    try {
        const r = await axios.get('https://www.googleapis.com/youtube/v3/playlistItems', {
            params: { part: 'snippet,contentDetails', playlistId, maxResults: max, key: apiKey },
            timeout: 10000,
        });
        const ids = (r.data?.items || []).map((x: any) => x.contentDetails?.videoId).filter(Boolean);
        if (ids.length === 0) return [];
        const stats = await axios.get('https://www.googleapis.com/youtube/v3/videos', {
            params: { part: 'snippet,statistics,contentDetails', id: ids.join(','), key: apiKey },
            timeout: 10000,
        });
        return (stats.data?.items || []).map((it: any) => {
            const thumbs = it.snippet?.thumbnails || {};
            const thumb = thumbPref.map(k => thumbs[k]?.url).find(Boolean) || '';
            return {
                id: it.id,
                title: it.snippet?.title || '',
                thumb,
                views: parseInt(it.statistics?.viewCount || '0', 10),
                likes: parseInt(it.statistics?.likeCount || '0', 10),
                comments: parseInt(it.statistics?.commentCount || '0', 10),
                publishedAt: it.snippet?.publishedAt || '',
            };
        });
    } catch { return []; }
}

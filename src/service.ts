/// <reference types="@fastly/js-compute" />
import './runtime.ts';

import { SimpleCache } from 'fastly:cache';
import { CacheOverride } from 'fastly:cache-override';
import { ConfigStore } from 'fastly:config-store';
import { SecretStore } from 'fastly:secret-store';

import { createCore } from '@internetdata/internetdata/middleware';

import { cachedFetch, type Store } from '../lib/cache.ts';
import { createClient, onceEach } from '../lib/client.ts';
import { isAllowed, parseSettings, type Env, type Parsed } from '../lib/config.ts';
import { RECORD_HEADER, headerValue, visitorRecord } from '../lib/record.ts';
import { refusal } from '../lib/refusal.ts';
import { judge } from '../lib/rules.ts';

const USER_AGENT = 'internetdata-fastly/1.0.0';

// The names fastly.toml's [setup] gives what this service uses.
const ORIGIN = 'origin';
const API = 'internetdata';
const STORE = 'internetdata';

const SETTINGS = [
    'INTERNETDATA_BASE_URL', 'BLOCK', 'BLOCK_COUNTRIES', 'ALLOW_COUNTRIES', 'BLOCK_ASNS', 'BLOCK_COMPANIES', 'ACTION',
    'ALLOW_IPS', 'ALLOW_PATHS', 'BLOCK_MESSAGE', 'FAIL_CLOSED', 'FORWARD', 'TIMEOUT_MS', 'CACHE_TTL',
];

// What a page loads by the dozen. A visitor refused the page gets nothing from these alone.
const STATIC = /\.(?:avif|css|gif|ico|jpe?g|js|map|mp4|otf|png|svg|ttf|txt|webm|webp|woff2?|xml)$/i;

/** Looks a visitor up, refuses one your rules match, and hands your site the rest with what was found. */
export async function handle(request: Request, ip: string): Promise<Response> {
    // Any copy of the header a visitor sent goes first, which is what lets your site trust it.
    const headers = new Headers(request.headers);
    headers.delete(RECORD_HEADER);
    try {
        const refused = await check(request, ip, headers);
        if (refused !== undefined) {
            return refused;
        }
    } catch (err) {
        // A failure of our own never takes your site down.
        console.error('[internetdata] letting a request through after an error:', err);
    }
    return fetch(new Request(request, { headers: headers }), { backend: ORIGIN });
}

// The refusal of a visitor your rules match. For any other, the record goes on the request's headers.
async function check(request: Request, ip: string, headers: Headers): Promise<Response | undefined> {
    const warn = onceEach((message) => console.warn(message));
    const path = new URL(request.url).pathname;
    if (STATIC.test(path)) {
        return undefined;
    }
    const parsed = await readSettings();
    if (!parsed.ok) {
        warn(`checking no one until these are fixed: ${parsed.problems.join('; ')}`);
        return undefined;
    }
    const settings = parsed.settings;
    if (isAllowed(settings, ip, path)) {
        return undefined;
    }
    const client = createClient(settings, USER_AGENT, cachedFetch(pop, settings.apiKey, settings.cacheTtl, callApi));
    const core = createCore<string>({ client: client, timeoutMs: settings.timeoutMs, retries: 0 }, (address) => address);
    const lookup = await core.evaluate(ip) ?? { blocked: false };
    const verdict = judge(lookup, settings, warn);
    if (verdict.matched) {
        console.log(JSON.stringify({
            internetdata: settings.action, ip: lookup.ip, signals: verdict.signals, path: path,
        }));
        if (settings.action === 'block') {
            const refused = refusal(request.headers.get('accept'), lookup.ip, verdict.signals, settings.blockMessage);
            return new Response(refused.body, refused);
        }
    }
    if (settings.forward) {
        headers.set(RECORD_HEADER, headerValue(visitorRecord(lookup, verdict)));
    }
    return undefined;
}

// The cache of the Fastly location serving the visitor. Each request runs a fresh copy of this service, so it is the only
// one there is.
const pop: Store = {
    get: async (key) => await SimpleCache.get(key)?.text(),
    set: (key, value, ttlS) => Promise.resolve(SimpleCache.set(key, value, ttlS)),
};

function callApi(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    return fetch(input, { ...init, backend: API, cacheOverride: new CacheOverride('pass') });
}

async function readSettings(): Promise<Parsed> {
    const env: Env = {};
    const store = new ConfigStore(STORE);
    for (const name of SETTINGS) {
        env[name] = store.get(name) ?? undefined;
    }
    const key = await new SecretStore(STORE).get('INTERNETDATA_API_KEY');
    env['INTERNETDATA_API_KEY'] = key?.plaintext();
    return parseSettings(env);
}

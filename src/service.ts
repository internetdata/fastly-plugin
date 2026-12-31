/// <reference types="@fastly/js-compute" />
import './runtime.ts';

import { SimpleCache } from 'fastly:cache';
import { CacheOverride } from 'fastly:cache-override';
import { ConfigStore } from 'fastly:config-store';
import { SecretStore } from 'fastly:secret-store';

import { InternetDataError, type ErrorKind } from '@internetdata/internetdata';
import { createCore, type Lookup } from '@internetdata/internetdata/middleware';

import { cachedFetch, type Store } from '../lib/cache.ts';
import { createClient, onceEach } from '../lib/client.ts';
import { isAllowed, parseSettings, routesByHeader, SETTINGS, type Env, type Parsed, type Settings } from '../lib/config.ts';
import { RECORD_HEADER, headerValue, visitorRecord, withoutRecord } from '../lib/record.ts';
import { refusal } from '../lib/refusal.ts';
import { judge } from '../lib/rules.ts';

const USER_AGENT = 'internetdata-fastly/1.0.16';

// The names fastly.toml's [setup] gives what this service uses.
const ORIGIN = 'origin';
const API = 'internetdata';
const STORE = 'internetdata';
// Not STORE's name: Fastly refuses a service two stores of one name, though its local runtime takes them.
const SECRETS = 'internetdata_secrets';
const KEY = 'INTERNETDATA_API_KEY';

// What a page loads by the dozen, and Fastly is there to cache.
const STATIC = /\.(?:avif|css|gif|ico|jpe?g|js|map|mp4|otf|png|svg|ttf|txt|webm|webp|woff2?|xml)$/i;

/** Looks a visitor up, refuses one your rules match, and hands your site the rest with what was found. */
export async function handle(request: Request, ip: string): Promise<Response> {
    const headers = withoutRecord(request.headers);
    try {
        const refused = await check(request, ip, headers);
        if (refused !== undefined) {
            return refused;
        }
    } catch (err) {
        // A failure of our own never takes your site down.
        console.error('[internetdata] letting a request through after an error:', err);
    }
    nameCaller(headers, ip);
    const onward = new Request(request, { headers: headers });
    // A page made for one visitor must not be served to the next, so what carries a record is never cached.
    return headers.has(RECORD_HEADER) || routesByHeader(headers.keys())
        ? fetch(onward, { backend: ORIGIN, cacheOverride: new CacheOverride('pass') })
        : fetch(onward, { backend: ORIGIN });
}

// Compute tells your server nothing of who called, so this does, over whatever the visitor wrote. PHP reads
// `X_Forwarded_For` as the same header, so every other spelling of either name goes.
function nameCaller(headers: Headers, ip: string): void {
    const before = headers.get('x-forwarded-for');
    for (const name of [...headers.keys()]) {
        if (['fastly-client-ip', 'x-forwarded-for'].includes(name.toLowerCase().replace(/[^a-z0-9]/g, '-'))) {
            headers.delete(name);
        }
    }
    headers.set('fastly-client-ip', ip);
    headers.set('x-forwarded-for', before === null || before === '' ? ip : `${before}, ${ip}`);
}

// The refusal of a visitor your rules match. For any other, the record goes on the request's headers.
async function check(request: Request, ip: string, headers: Headers): Promise<Response | undefined> {
    const warn = onceEach((message) => console.warn(message));
    const path = new URL(request.url).pathname;
    const parsed = await readSettings();
    if (!parsed.ok) {
        warn(`checking no one until these are fixed: ${parsed.problems.join('; ')}`);
        return undefined;
    }
    const settings = parsed.settings;
    if (isAllowed(settings, ip, request.url, headers.keys())) {
        return undefined;
    }
    const lookup = await lookUp(ip, settings, warn);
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
    if (settings.forward && (!STATIC.test(path) || routesByHeader(headers.keys()))) {
        headers.set(RECORD_HEADER, headerValue(visitorRecord(lookup, verdict)));
    }
    return undefined;
}

// How long a visitor whose lookup failed isn't looked up again: a page brings dozens of files, and each would wait.
const FAILED_S = 10;
const LATELY = 'this visitor\'s last lookup failed, seconds ago';

function refuseCall(): Promise<Response> {
    return Promise.reject(new Error(LATELY));
}

async function lookUp(ip: string, settings: Settings, warn: (message: string) => void): Promise<Lookup> {
    const failed = `internetdata/failed/${ip}`;
    const kind = await pop.get(failed).catch(() => undefined);
    // Under the cache, so an answer that came for the same visitor is used, whatever failed beside it.
    const send = cachedFetch(pop, settings.apiKey, settings.cacheTtl, kind === undefined ? callApi : refuseCall, warn);
    const client = createClient(settings, USER_AGENT, 1, send);
    const core = createCore<string>({
        client: client, timeoutMs: settings.timeoutMs, retries: 0, failClosed: settings.failClosed,
        // The lookup that failed has logged why.
        ...(kind === undefined ? {} : { onWarn: () => undefined }),
    }, (address) => address);
    const lookup = await core.evaluate(ip) ?? { blocked: false };
    if (lookup.error === undefined) {
        return lookup;
    }
    if (kind !== undefined) {
        return { ...lookup, error: new InternetDataError(kind as ErrorKind, LATELY) };
    }
    await pop.set(failed, lookup.error.kind, FAILED_S).catch(() => undefined);
    return lookup;
}

// The cache of the Fastly location serving the visitor. Each request runs a fresh copy of this service, so it is the only
// one there is.
const pop: Store = {
    get: async (key) => await SimpleCache.get(key)?.text(),
    // async, so that a store that throws fails as a promise does.
    set: async (key, value, ttlS) => {
        SimpleCache.set(key, value, ttlS);
        await Promise.resolve();
    },
};

function callApi(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    return fetch(input, { ...init, backend: API, cacheOverride: new CacheOverride('pass') });
}

async function readSettings(): Promise<Parsed> {
    const env: Env = {};
    const store = new ConfigStore(STORE);
    for (const name of SETTINGS.filter((setting) => setting !== KEY)) {
        env[name] = store.get(name) ?? undefined;
    }
    env[KEY] = (await new SecretStore(SECRETS).get(KEY))?.plaintext();
    return parseSettings(env);
}

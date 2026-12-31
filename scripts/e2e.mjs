// The service in Viceroy, the runtime `fastly compute serve` uses, with stand-ins for the InternetData API and your site:
// node scripts/e2e.mjs [<the viceroy binary>], after npm run build:e2e.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const viceroy = process.argv[2] ?? 'viceroy';
const paid = JSON.parse(await readFile(new URL('../test/fixtures/paid.json', import.meta.url), 'utf8'));
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const folder = await mkdtemp(join(tmpdir(), 'internetdata-fastly-'));
const running = [];

const lookups = [];
let answer = (ip) => ({ ...paid, ip: ip });
const api = await listen((req, res) => {
    const ip = decodeURIComponent(req.url.slice(1));
    if (ip === '') {
        // Viceroy calls on each backend once as it starts.
        res.end();
        return;
    }
    lookups.push({ ip: ip, agent: req.headers['user-agent'], auth: req.headers.authorization, host: req.headers.host });
    const { status = 200, delay = 0, ...body } = answer(ip);
    setTimeout(() => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
    }, delay);
});
const site = await listen((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ path: req.url, host: req.headers.host, visitor: req.headers['x-internetdata'] ?? null, from: [req.headers['fastly-client-ip'], req.headers['x-forwarded-for']], names: Object.keys(req.headers) }));
});

async function listen(handler) {
    const server = createServer(handler).listen(0, '127.0.0.1');
    await once(server, 'listening');
    running.push(() => {
        server.close();
        server.closeAllConnections();
    });
    return server.address().port;
}

let next = 7700;

async function serve(settings) {
    const port = next++;
    const config = join(folder, `${port}.toml`);
    await writeFile(config, [
        'manifest_version = 3', 'name = "test"', 'language = "javascript"',
        `[local_server.backends.internetdata]\nurl = "http://127.0.0.1:${api}"`,
        `[local_server.backends.origin]\nurl = "http://127.0.0.1:${site}"`,
        '[[local_server.secret_stores.internetdata_secrets]]\nkey = "INTERNETDATA_API_KEY"\nenv = "INTERNETDATA_API_KEY"',
        '[local_server.config_stores.internetdata]\nformat = "inline-toml"\n[local_server.config_stores.internetdata.contents]',
        ...Object.entries(settings).map(([key, value]) => `"${key}" = "${value}"`),
    ].join('\n'));
    const wasm = new URL('../bin/e2e.wasm', import.meta.url).pathname;
    const app = spawn(viceroy, ['serve', '-C', config, '--addr', `127.0.0.1:${port}`, wasm], {
        env: { ...process.env, INTERNETDATA_API_KEY: 'test-key' },
    });
    running.push(() => app.kill());
    let log = '';
    for (const stream of [app.stdout, app.stderr]) {
        stream.setEncoding('utf8').on('data', (text) => {
            log += text;
        });
    }
    const get = (path, address, headers = {}) => fetch(`http://127.0.0.1:${port}${path}`, {
        headers: { 'x-test-address': address, ...headers },
    });
    // Viceroy says nothing once it listens, a few seconds after it has compiled the service.
    for (let i = 0; i < 100; i++) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        if (await get('/ready.css', '127.0.0.1').then(() => true, () => false)) {
            break;
        }
    }
    return {
        get: get,
        log: () => log,
    };
}

const VPN = '185.65.134.1';
const visitorOf = async (res) => JSON.parse((await res.json()).visitor);

try {
    const [plain, rules, broken] = await Promise.all([
        serve({ TIMEOUT_MS: '1500' }), serve({ BLOCK: 'vpn', ALLOW_PATHS: '/health', BLOCK_MESSAGE: 'Not here.' }),
        serve({ BLOCK: 'proxies' }),
    ]);

    const visitor = await visitorOf(await plain.get('/page?a=1', VPN, { 'x-internetdata': '{"signals":["forged"]}' }));
    assert.deepEqual([visitor.ip, visitor.matched, visitor.signals, visitor.result], [VPN, false, [], paid]);
    assert.deepEqual([lookups[0].ip, lookups[0].auth], [VPN, 'Bearer test-key']);
    assert.match(lookups[0].agent, new RegExp(`^internetdata-fastly/${version.replaceAll('.', '\\.')} internetdata`));

    const forged = { 'x-forwarded-for': '1.2.3.4', 'fastly-client-ip': '1.2.3.4', 'Fastly_Client_IP': '1.2.3.4', 'X.Forwarded.For': '1.2.3.4' };
    const claimed = await (await plain.get('/again', VPN, forged)).json();
    assert.deepEqual(claimed.names.filter((name) => /[_.]/.test(name)), [], 'nor in a spelling PHP reads as the same header');
    assert.deepEqual(claimed.from, [VPN, `1.2.3.4, ${VPN}`], 'your server hears who called, whatever they wrote');
    assert.equal(lookups.length, 1, 'Fastly\'s cache keeps the answer from one request to the next');

    await plain.get('/v6', '2606:4700::1111');
    await plain.get('/v6', '2606:4700::1111');
    assert.equal(lookups.length, 2, 'an IPv6 address\'s too');

    assert.equal((await (await plain.get('/logo.svg', VPN)).json()).visitor, null, 'what Fastly caches carries no record');
    const routed = await visitorOf(await plain.get('/logo.svg', VPN, { 'X-Rewrite-URL': '/account' }));
    assert.equal(routed?.ip, VPN, 'a page chosen by a routing header gets the visitor record');
    assert.equal((await rules.get('/index.php/x.css', VPN)).status, 403, 'and is refused as any other path');
    lookups.length = 0;
    await rules.get('/health', '185.65.134.3');
    for (const path of ['/health/caf%C3%A9.pdf', '/health/50%ef%bc%85.pdf', '/health/f%FCr']) {
        await rules.get(path, '185.65.134.3');
    }
    assert.equal(lookups.length, 0, 'an allowed path is not looked up');
    assert.equal((await rules.get('/health', VPN, { 'X-Rewrite-URL': '/status' })).status, 403);
    // Fastly's runtime lacks some of what Node.js has, and an error here would let the visitor through.
    for (const path of ['/health/%C3%A9/%252e%252e%252Fadmin', '/health/%ef%bc%8e%ef%bc%8e/admin', '/health/.%c2%ad./admin', '/health/%uff0e%uff0e%ud83d%ude00admin']) {
        assert.equal((await rules.get(path, VPN)).status, 403, path);
    }

    const refused = await rules.get('/', VPN, { accept: 'text/html' });
    assert.deepEqual([refused.status, refused.headers.get('content-type')], [403, 'text/html; charset=utf-8']);
    assert.match(await refused.text(), /Not here\./);
    assert.deepEqual(await (await rules.get('/', VPN)).json(), { error: 'access denied' });

    answer = () => ({ status: 429, rc: 'QUOTA_EXCEEDED' });
    const spent = await visitorOf(await plain.get('/', '185.65.134.4'));
    assert.deepEqual([spent.error, spent.matched], ['quota_exceeded', false]);
    answer = (ip) => ({ ...paid, ip: ip, delay: 4000 });
    const slow = await visitorOf(await plain.get('/', '185.65.134.5'));
    assert.deepEqual([slow.error, slow.matched], ['network', false], 'a slow lookup lets the visitor through');
    const asked = lookups.length;
    const again = await visitorOf(await plain.get('/next', '185.65.134.5'));
    assert.deepEqual([again.error, lookups.length], ['network', asked], 'and the page\'s other files don\'t each wait for it');

    let calls = 0;
    answer = (ip) => ({ ...paid, ip: ip, delay: calls++ === 0 ? 4000 : 0 });
    await Promise.all(['/a', '/b'].map((path) => plain.get(path, '185.65.134.6')));
    const kept = await visitorOf(await plain.get('/c', '185.65.134.6'));
    assert.deepEqual([kept.error, kept.result?.ip], [undefined, '185.65.134.6'], 'an answer that came is used, whatever failed beside it');

    assert.equal((await (await broken.get('/', VPN)).json()).visitor, null, 'a setting that is wrong checks no one');
    assert.match(broken.log(), /BLOCK names "proxies"/);
    assert.doesNotMatch(plain.log() + rules.log(), /letting a request through after an error/);
    console.log('ok: in Viceroy, the service looks visitors up, caches, refuses and fails open');
} finally {
    running.forEach((stop) => stop());
    await rm(folder, { recursive: true });
}

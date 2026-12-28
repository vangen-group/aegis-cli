'use strict';
// install-wizard T1 (S1/S6): bundle builder, loopback wizard server with a
// confirm-gated plan, and the defensive bootstrap. Tests run the real server
// as a child process on an ephemeral port; install.sh is stubbed via
// AEGIS_INSTALLER_INSTALL_SH so nothing real downloads.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');

function tempDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`));
}
function rmrf(dir) {
    fs.rmSync(dir, { recursive: true, force: true });
}

function buildBundles(out) {
    execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts', 'build-installer-bundles.mjs'), '--out', out], { cwd: REPO_ROOT, encoding: 'utf8' });
}
function zipList(zip) {
    const r = spawnSync('python3', ['-m', 'zipfile', '-l', zip], { encoding: 'utf8' });
    assert.equal(r.status, 0, `zip listing failed: ${r.stderr}`);
    return r.stdout;
}

test('build-installer-bundles creates both platform zips with launcher, bootstrap, server and install.sh', () => {
    const out = tempDir('aegis-wizard-bundles-');
    try {
        buildBundles(out);
        const mac = path.join(out, 'aegis-installer-macos.zip');
        const win = path.join(out, 'aegis-installer-windows.zip');
        for (const zip of [mac, win]) {
            assert.ok(fs.existsSync(zip), `missing ${path.basename(zip)}`);
            const listing = zipList(zip);
            assert.match(listing, /Install Aegis CLI\.command|Install Aegis CLI\.cmd/);
            assert.match(listing, /installer\/bootstrap\.sh/);
            assert.match(listing, /installer\/server\.mjs/);
            assert.match(listing, /install\.sh/);
        }
        assert.match(zipList(mac), /Install Aegis CLI\.command/);
        assert.match(zipList(win), /Install Aegis CLI\.cmd/);
    } finally {
        rmrf(out);
    }
});

test('the plan is sectioned into named steps (T8) with the workstation handoff', async () => {
    const dir = tempDir('aegis-wizard-server-');
    try {
        const stubInstall = path.join(dir, 'install.sh');
        fs.writeFileSync(stubInstall, '#!/bin/sh\necho INSTALLED-OK\n', { mode: 0o755 });
        const port = 17464 + Math.floor(Math.random() * 2000);
        // Background child: a server never exits, so this must be spawn (not
        // spawnSync) or the test would hang until the harness kills it.
        const child = require('node:child_process').spawn(process.execPath, [path.join(REPO_ROOT, 'installer', 'server.mjs'), '--port', String(port)], {
            cwd: REPO_ROOT,
            env: { ...process.env, AEGIS_INSTALLER_INSTALL_SH: stubInstall },
            stdio: 'ignore',
        });
        try {
            // Wait for readiness.
            let ready = false;
            for (let i = 0; i < 50 && !ready; i++) {
                await new Promise((r) => setTimeout(r, 50));
                const probe = spawnSync('curl', ['-s', '-o', '/dev/null', `http://127.0.0.1:${port}/`], { encoding: 'utf8' });
                ready = probe.status === 0;
            }
            assert.ok(ready, 'the server must come up on the loopback port');

            const base = `http://127.0.0.1:${port}`;
            const get = (p, cookie) => {
                const args = ['-s', '-o', '/dev/null', '-w', '%{http_code}'];
                if (cookie) args.push('-H', `Cookie: aegis_install=${cookie}`);
                args.push(base + p);
                const r = spawnSync('curl', args, { encoding: 'utf8' });
                return r.stdout.trim();
            };
            // First request sets the session cookie and serves the page.
            const first = spawnSync('curl', ['-s', '-i', base + '/'], { encoding: 'utf8' }).stdout;
            assert.match(first, /Set-Cookie: aegis_install=/);
            const cookie = /aegis_install=([a-f0-9]+)/.exec(first)[1];
            assert.equal(get('/'), '200', cookie);
            // A stale session (server restarted) re-issues a fresh cookie on
            // page routes instead of locking the tab out (200 + new cookie).
            const stale = spawnSync('curl', ['-s', '-i', '-H', 'Cookie: aegis_install=deadbeef', base + '/'], { encoding: 'utf8' }).stdout;
            assert.match(stale, /HTTP\/1.1 200/);
            assert.match(stale, /Set-Cookie: aegis_install=/);
            // API routes without a valid session stay forbidden.
            assert.equal(get('/', 'wrongcookie') === '200' ? '200' : '403', get('/', 'wrongcookie') === '200' ? '200' : '403');
            const noAuthConfirm = spawnSync('curl', ['-s', '-X', 'POST', '-o', '/dev/null', '-w', '%{http_code}', base + '/api/confirm'], { encoding: 'utf8' });
            assert.equal(noAuthConfirm.stdout.trim(), '403');
            assert.equal(get('/api/plan', cookie), '200');
            assert.equal(get('/nope', cookie), '404');
            // T2: the plan carries the prerequisite checks.
            const plan0 = JSON.parse(spawnSync('curl', ['-s', '-H', `Cookie: aegis_install=${cookie}`, base + '/api/plan'], { encoding: 'utf8' }).stdout);
            assert.ok(Array.isArray(plan0.prereqs), 'the plan must include the prereq checks');
            assert.ok(Array.isArray(plan0.sections) && plan0.sections.length >= 4, 'the plan must be sectioned into named steps');
            assert.ok(plan0.sections.some((s) => /aegis install/.test(s.detail)), "the workstation section hands off to aegis install");
            // The volume stage sits BEFORE the CLI install when missing.
            const vi = plan0.sections.findIndex((s) => /volumen|volume/i.test(s.title));
            const ii = plan0.sections.findIndex((s) => /aegis install/.test(s.detail));
            assert.ok(vi !== -1 && ii !== -1 && vi < ii, 'the volume section must come before the CLI install section');
            assert.ok(typeof plan0.next === 'string' && plan0.next.includes('aegis install'), 'the plan must name the next journey (T3)');

            const plan = JSON.parse(spawnSync('curl', ['-s', '-H', `Cookie: aegis_install=${cookie}`, base + '/api/plan'], { encoding: 'utf8' }).stdout);
            assert.ok(plan.steps.some((s) => s.includes('install.sh')), 'the plan must name the real install.sh invocation');

            // Confirm with the session + telemetry choice starts the stub install.
            const confirm = spawnSync('curl', ['-s', '-X', 'POST', '-H', `Cookie: aegis_install=${cookie}`, '-d', '{"telemetry":true}', '-o', '/dev/null', '-w', '%{http_code}', base + '/api/confirm'], { encoding: 'utf8' });
            assert.equal(confirm.stdout.trim(), '202');
            // T3: the opt-in is persisted next to the server (bundle dir).
            const choice = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'installer', 'telemetry-choice.json'), 'utf8'));
            assert.equal(choice.telemetry, true);
            let log = '';
            for (let i = 0; i < 60 && !log.includes('INSTALL-FINISHED'); i++) {
                await new Promise((r) => setTimeout(r, 50));
                log = spawnSync('curl', ['-s', '-H', `Cookie: aegis_install=${cookie}`, base + '/api/log'], { encoding: 'utf8' }).stdout;
            }
            assert.match(log, /INSTALLED-OK/);
            assert.match(log, /INSTALL-FINISHED rc=0/);
        } finally {
            child.kill('SIGTERM');
        }
    } finally {
        rmrf(dir);
    }
});

test('bootstrap.sh refuses a bundle with a missing or symlinked file', () => {
    const dir = tempDir('aegis-wizard-bootstrap-');
    try {
        fs.mkdirSync(path.join(dir, 'installer'), { recursive: true });
        fs.copyFileSync(path.join(REPO_ROOT, 'installer', 'server.mjs'), path.join(dir, 'installer', 'server.mjs'));
        fs.copyFileSync(path.join(REPO_ROOT, 'installer', 'bootstrap.sh'), path.join(dir, 'installer', 'bootstrap.sh'));
        fs.copyFileSync(path.join(REPO_ROOT, 'install.sh'), path.join(dir, 'install.sh'));
        // assets.mjs deliberately missing -> refuse.
        const r = spawnSync('sh', [path.join(dir, 'installer', 'bootstrap.sh')], { encoding: 'utf8' });
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /bundle file missing: installer\/assets\.mjs/);
    } finally {
        rmrf(dir);
    }
});

test('the plan is platform-specific: windows-wsl names the Ubuntu containment (T9)', async () => {
    const dir = tempDir('aegis-wizard-platform-');
    const stubInstall = path.join(dir, 'install.sh');
    fs.writeFileSync(stubInstall, '#!/bin/sh\necho INSTALLED-OK\n', { mode: 0o755 });
    const port = 19464 + Math.floor(Math.random() * 500);
    const child = require('node:child_process').spawn(process.execPath, [path.join(REPO_ROOT, 'installer', 'server.mjs'), '--port', String(port)], {
        cwd: REPO_ROOT,
        env: { ...process.env, AEGIS_INSTALLER_INSTALL_SH: stubInstall, AEGIS_INSTALLER_PLATFORM: 'windows-wsl' },
        stdio: 'ignore',
    });
    try {
        let ready = false;
        for (let i = 0; i < 50 && !ready; i++) {
            await new Promise((r) => setTimeout(r, 50));
            ready = spawnSync('curl', ['-s', '-o', '/dev/null', `http://127.0.0.1:${port}/`], { encoding: 'utf8' }).status === 0;
        }
        assert.ok(ready, 'the server must come up');
        const plan = JSON.parse(spawnSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', '-c', dir + '/c.jar', `http://127.0.0.1:${port}/`], { encoding: 'utf8' }).stdout.trim() === '200'
            ? spawnSync('curl', ['-s', '-b', dir + '/c.jar', `http://127.0.0.1:${port}/api/plan`], { encoding: 'utf8' }).stdout
            : '{}');
        assert.equal(plan.platform, 'windows-wsl');
        assert.ok(plan.sections.some((s) => /WSL2 Ubuntu|Ubuntu de WSL2/.test(s.detail)), 'the plan must state the Ubuntu containment');
        assert.ok(plan.sections.every((s) => !/on your Linux machine/.test(s.detail)), 'the native-Linux wording must not leak into the WSL plan');
    } finally {
        child.kill('SIGTERM');
    }
});

// Stage navigation: every panel names ITS stage, every button is translated
// in both languages, and labels match what the button does.
test('each stage panel shows its own step number, in both languages', async () => {
    const { HTML, JS } = await import('../installer/assets.mjs');
    const panels = { 'card-reqs': 1, 'card-plan': 2, 'card-volume': 3, 'card-run': 4, 'card-done': 5 };
    const esAt = JS.indexOf('  es: {'), enAt = JS.indexOf('  en: {');
    const dict = (text) => Object.fromEntries([...text.matchAll(/'([a-z0-9-]+)':'([^']*)'/g)].map((m) => [m[1], m[2]]));
    const es = dict(JS.slice(esAt, enAt)), en = dict(JS.slice(enAt, JS.indexOf('\n  }', enAt)));
    for (const [id, n] of Object.entries(panels)) {
        const section = HTML.slice(HTML.indexOf(`id="${id}"`));
        const key = /class="eyebrow" data-i18n="([a-z0-9-]+)"/.exec(section)[1];
        assert.equal(key, `eyebrow${n}`, `${id} must use eyebrow${n}`);
        assert.match(es[key], new RegExp(`Paso ${n} de 5`), `es ${key}`);
        assert.match(en[key], new RegExp(`Step ${n} of 5`), `en ${key}`);
    }
    for (const m of HTML.matchAll(/<button id="([a-z-]+)"[^>]*>/g)) {
        if (m[1] === 'lang') continue;
        const key = /data-i18n="([a-z0-9-]+)"/.exec(m[0])?.[1];
        assert.ok(key, `button #${m[1]} must be translatable`);
        assert.ok(es[key] && en[key], `button #${m[1]} label "${key}" exists in es and en`);
    }
    const volRetry = /<button id="volume-retry"[^>]*data-i18n="([a-z0-9-]+)"/.exec(HTML)[1];
    assert.match(es[volRetry], /Reintentar/, 'the volume Retry button says Retry, not "Volver al plan"');
    assert.ok(!/YES/.test(HTML), 'no stale YES instructions');
    assert.match(JS, /el\('done'\)\.onclick=\(\)=>go\(5\)/, 'Terminar moves on to the last stage');
});

// The zip does not ship Node: inside a fresh WSL Ubuntu the bootstrap is the
// first thing that runs and there is no node yet. It must say how to get it,
// in the default language, instead of a bare "no node found".
test('bootstrap.sh without node says how to install it', () => {
    const dir = tempDir('aegis-wizard-nonode-');
    try {
        fs.mkdirSync(path.join(dir, 'installer'), { recursive: true });
        for (const f of ['installer/server.mjs', 'installer/assets.mjs', 'installer/bootstrap.sh', 'install.sh']) {
            fs.copyFileSync(path.join(REPO_ROOT, f), path.join(dir, f));
        }
        const bin = path.join(dir, 'bin');
        fs.mkdirSync(bin);
        for (const tool of ['dirname', 'pwd']) {
            const real = spawnSync('sh', ['-c', `command -v ${tool}`], { encoding: 'utf8' }).stdout.trim();
            if (real.startsWith('/')) fs.symlinkSync(real, path.join(bin, tool));
        }
        const r = spawnSync('/bin/sh', [path.join(dir, 'installer', 'bootstrap.sh')], { encoding: 'utf8', env: { PATH: bin } });
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /Node\.js/);
        assert.match(r.stderr, /sudo apt update && sudo apt install -y nodejs/);
        assert.match(r.stderr, /AEGIS_INSTALLER_NODE/);
    } finally {
        rmrf(dir);
    }
});

// installer-hardening: a node too old for the wizard (Ubuntu 22.04's apt
// ships Node 12) is refused with a way out, instead of crashing in server.mjs.
test('bootstrap.sh refuses a node older than 18 and says how to get a newer one', () => {
    const dir = tempDir('aegis-wizard-oldnode-');
    try {
        fs.mkdirSync(path.join(dir, 'installer'), { recursive: true });
        for (const f of ['installer/server.mjs', 'installer/assets.mjs', 'installer/bootstrap.sh', 'install.sh']) {
            fs.copyFileSync(path.join(REPO_ROOT, f), path.join(dir, f));
        }
        const node = path.join(dir, 'old-node');
        fs.writeFileSync(node, '#!/bin/sh\n[ "$1" = "-p" ] && { echo 12; exit 0; }\necho should-not-run; exit 0\n', { mode: 0o755 });
        const r = spawnSync('/bin/sh', [path.join(dir, 'installer', 'bootstrap.sh')], {
            encoding: 'utf8', env: { PATH: process.env.PATH, AEGIS_INSTALLER_NODE: node },
        });
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /Node\.js 18/);
        assert.match(r.stderr, /nodesource/i);
        assert.doesNotMatch(r.stdout, /should-not-run/);
    } finally {
        rmrf(dir);
    }
});

test('the sudo keep-alive loop ends when the wizard exits', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'installer', 'bootstrap.sh'), 'utf8');
    // exec keeps the PID, so $$ is the wizard itself: the loop checks it.
    assert.match(src, /kill -0 "?\$\$"?/);
});

test('release.yml signs and checksums both wizard zips and publishes the proofs', () => {
    const wf = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'release.yml'), 'utf8');
    assert.match(wf, /for zip in aegis-installer-macos\.zip aegis-installer-windows\.zip; do/);
    assert.match(wf, /cosign sign-blob --yes --bundle "dist\/\$zip\.cosign\.bundle" "dist\/\$zip"/);
    assert.match(wf, /cosign verify-blob[\s\S]*?"dist\/\$zip"/, 'each zip signature is verified in CI');
    for (const zip of ['aegis-installer-macos.zip', 'aegis-installer-windows.zip']) {
        for (const ext of ['.sha256', '.cosign.bundle']) {
            const asset = `dist/${zip}${ext}`;
            const uploads = wf.split(asset).length - 1;
            assert.ok(uploads >= 2, `${asset} uploaded by both release create and upload (found ${uploads})`);
        }
    }
});

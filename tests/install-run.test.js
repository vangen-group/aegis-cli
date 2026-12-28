'use strict';
// installer-hardening: install.sh end to end with curl and cosign stubbed.
// Covers resume after an interrupted run, re-running to repair a broken
// install, fail-closed verification, the pinned signer identity, tag
// validation, curl retries and the up-front prerequisite check.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const INSTALL = path.join(REPO_ROOT, 'install.sh');
const TAG = 'v9.9.9';

function exe(file, body) {
    fs.writeFileSync(file, `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
}

// A sandbox: HOME, stub curl and cosign that log their arguments, and a
// release tarball holding a single `aegis` script.
function sandbox() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aegis-install-'));
    const home = path.join(dir, 'home');
    const bin = path.join(dir, 'stubs');
    const fixture = path.join(dir, 'fixture');
    fs.mkdirSync(home);
    fs.mkdirSync(bin);
    fs.mkdirSync(fixture);
    exe(path.join(fixture, 'aegis'), 'echo aegis-ok');
    const tarball = path.join(dir, 'aegis-cli.tar.gz');
    spawnSync('tar', ['-czf', tarball, '-C', fixture, 'aegis']);
    const curlLog = path.join(dir, 'curl.log');
    const cosignLog = path.join(dir, 'cosign.log');
    exe(path.join(bin, 'curl'), `
echo "$*" >> "${curlLog}"
out=""; url=""; write=""
while [ $# -gt 0 ]; do
  case "$1" in
    -o|--output) out="$2"; shift ;;
    -w|--write-out) write="$2"; shift ;;
    --retry|--retry-delay|--connect-timeout|--max-time|--proto) shift ;;
    http*) url="$1" ;;
  esac
  shift
done
case "$url" in
  */releases/latest) [ -n "$write" ] && printf 'https://github.com/vangen-group/aegis-cli/releases/tag/${TAG}' ;;
  */aegis-cli.tar.gz) cp "${tarball}" "$out" ;;
  */aegis-cli.tar.gz.cosign.bundle) echo bundle > "$out" ;;
  *) exit 22 ;;
esac`);
    exe(path.join(bin, 'cosign'), `
case "$1" in
  version) echo "GitVersion: 3.1.3" ;;
  verify-blob) echo "$*" >> "${cosignLog}"; [ -z "$FAKE_COSIGN_FAIL" ] ;;
esac`);
    const env = {
        PATH: `${bin}:${process.env.PATH}`,
        HOME: home,
        XDG_STATE_HOME: path.join(home, '.local', 'state'),
        XDG_CACHE_HOME: path.join(home, '.cache'),
    };
    return {
        dir, home, env,
        installed: path.join(home, 'bin', 'aegis'),
        journal: path.join(home, '.local', 'state', 'aegis-cli', 'install-state'),
        curlCalls: () => (fs.existsSync(curlLog) ? fs.readFileSync(curlLog, 'utf8').trim().split('\n').filter(Boolean) : []),
        verifyCalls: () => (fs.existsSync(cosignLog) ? fs.readFileSync(cosignLog, 'utf8').trim().split('\n').filter(Boolean) : []),
        cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
    };
}

function install(sb, extra = {}) {
    return spawnSync('bash', [INSTALL], { cwd: sb.dir, encoding: 'utf8', env: { ...sb.env, ...extra } });
}

test('a fresh install verifies the signature and installs an executable aegis', () => {
    const sb = sandbox();
    try {
        const r = install(sb);
        assert.equal(r.status, 0, r.stderr);
        assert.equal(spawnSync(sb.installed, [], { encoding: 'utf8' }).stdout.trim(), 'aegis-ok');
        assert.equal(sb.verifyCalls().length, 1);
        assert.match(r.stderr, new RegExp(`installed ${TAG}`));
    } finally { sb.cleanup(); }
});

test('resuming an interrupted run (journal says cosign and download finished) still installs', () => {
    const sb = sandbox();
    try {
        fs.mkdirSync(path.dirname(sb.journal), { recursive: true });
        fs.writeFileSync(`${sb.journal}.tag`, `${TAG}\n`);
        fs.writeFileSync(sb.journal, 'done acquire-cosign\ndone download\n');
        const r = install(sb);
        assert.equal(r.status, 0, r.stderr);
        assert.doesNotMatch(r.stderr, /unbound variable/);
        assert.ok(fs.existsSync(sb.installed), 'aegis installed');
    } finally { sb.cleanup(); }
});

test('re-running after a finished install repairs a deleted aegis and verifies again', () => {
    const sb = sandbox();
    try {
        assert.equal(install(sb).status, 0);
        fs.rmSync(sb.installed);
        const r = install(sb);
        assert.equal(r.status, 0, r.stderr);
        assert.ok(fs.existsSync(sb.installed), 'aegis reinstalled');
        assert.equal(sb.verifyCalls().length, 2, 'the signature is checked on every run');
    } finally { sb.cleanup(); }
});

test('a failed signature check installs nothing and exits non-zero', () => {
    const sb = sandbox();
    try {
        const r = install(sb, { FAKE_COSIGN_FAIL: '1' });
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /signature verification FAILED/);
        assert.equal(fs.existsSync(sb.installed), false);
    } finally { sb.cleanup(); }
});

test('a download that failed verification is fetched again on the next run', () => {
    const sb = sandbox();
    try {
        assert.notEqual(install(sb, { FAKE_COSIGN_FAIL: '1' }).status, 0);
        const before = sb.curlCalls().filter((c) => c.includes('aegis-cli.tar.gz ')).length;
        const r = install(sb);
        assert.equal(r.status, 0, r.stderr);
        assert.doesNotMatch(r.stderr, /skipped download/);
        assert.equal(sb.curlCalls().filter((c) => c.includes('aegis-cli.tar.gz ')).length, before + 1, 'tarball downloaded again');
        assert.ok(fs.existsSync(sb.installed));
    } finally { sb.cleanup(); }
});

test('the signer must be the release workflow of this repository, not any workflow', () => {
    const sb = sandbox();
    try {
        assert.equal(install(sb).status, 0);
        const call = sb.verifyCalls()[0];
        assert.match(call, /--certificate-identity-regexp \^https:\/\/github\.com\/vangen-group\/aegis-cli\/\\\.github\/workflows\/release\\\.yml@refs\//);
        assert.match(call, /v9\\\.9\\\.9/);
    } finally { sb.cleanup(); }
});

test('an invalid AEGIS_CLI_VERSION is refused before any download', () => {
    const sb = sandbox();
    try {
        const r = install(sb, { AEGIS_CLI_VERSION: '../../evil' });
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /invalid AEGIS_CLI_VERSION/);
        assert.equal(sb.curlCalls().length, 0);
        const ok = install(sb, { AEGIS_CLI_VERSION: TAG });
        assert.equal(ok.status, 0, ok.stderr);
    } finally { sb.cleanup(); }
});

test('every download uses https only, retries and a connect timeout', () => {
    const sb = sandbox();
    try {
        assert.equal(install(sb).status, 0);
        const calls = sb.curlCalls();
        assert.ok(calls.length >= 3);
        for (const c of calls) {
            assert.match(c, /--retry 3/);
            assert.match(c, /--connect-timeout/);
            assert.match(c, /--proto =https/);
        }
    } finally { sb.cleanup(); }
});

test('a missing prerequisite is named up front', () => {
    const sb = sandbox();
    try {
        // A PATH with bash and coreutils but no curl.
        const tools = path.join(sb.dir, 'tools');
        fs.mkdirSync(tools);
        for (const t of ['bash', 'uname', 'mkdir', 'cat', 'sed', 'grep', 'tar', 'gzip', 'sha256sum', 'dirname', 'touch', 'rm', 'chmod', 'cp', 'env']) {
            const real = spawnSync('bash', ['-c', `command -v ${t}`], { encoding: 'utf8' }).stdout.trim();
            if (real) fs.symlinkSync(real, path.join(tools, t));
        }
        const r = spawnSync(path.join(tools, 'bash'), [INSTALL], { encoding: 'utf8', env: { ...sb.env, PATH: tools } });
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /missing required command: curl/);
    } finally { sb.cleanup(); }
});

test('the checksum helper falls back to shasum when sha256sum is absent (macOS)', () => {
    const sb = sandbox();
    try {
        const tools = path.join(sb.dir, 'tools');
        fs.mkdirSync(tools);
        const sha = spawnSync('bash', ['-c', 'command -v sha256sum'], { encoding: 'utf8' }).stdout.trim();
        const bashPath = spawnSync('bash', ['-c', 'command -v bash'], { encoding: 'utf8' }).stdout.trim();
        // Absolute shebang: this PATH has no `env`.
        fs.writeFileSync(path.join(tools, 'shasum'),
            `#!${bashPath}\n[ "$1" = "-a" ] && [ "$2" = "256" ] || exit 2; shift 2; exec "${sha}" "$@"\n`, { mode: 0o755 });
        for (const t of ['sed', 'cut']) fs.symlinkSync(spawnSync('bash', ['-c', `command -v ${t}`], { encoding: 'utf8' }).stdout.trim(), path.join(tools, t));
        const file = path.join(sb.dir, 'f');
        fs.writeFileSync(file, 'hello');
        const good = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
        const script = `source <(sed -n '/^sha256_ok()/,/^}/p' "${INSTALL}"); sha256_ok "$1" "$2"`;
        const bash = bashPath;
        assert.equal(spawnSync(bash, ['-c', script, 'x', good, file], { env: { PATH: tools } }).status, 0);
        assert.notEqual(spawnSync(bash, ['-c', script, 'x', '0'.repeat(64), file], { env: { PATH: tools } }).status, 0);
    } finally { sb.cleanup(); }
});

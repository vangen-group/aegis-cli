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
// release tarball (default: a single `aegis` script). `members` builds a
// custom tarball: { name: content } with tar's own names (paths allowed).
function sandbox({ members } = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aegis-install-'));
    const home = path.join(dir, 'home');
    const bin = path.join(dir, 'stubs');
    const fixture = path.join(dir, 'fixture');
    fs.mkdirSync(home);
    fs.mkdirSync(bin);
    fs.mkdirSync(fixture);
    const tarball = path.join(dir, 'aegis-cli.tar.gz');
    if (members) {
        // --transform lets a member carry an unsafe name such as ../x.
        const args = ['-czf', tarball, '-C', fixture];
        Object.entries(members).forEach(([name, body], i) => {
            const file = `m${i}`;
            exe(path.join(fixture, file), body);
            args.push(`--transform=s|^${file}$|${name}|`, file);
        });
        spawnSync('tar', args);
    } else {
        exe(path.join(fixture, 'aegis'), 'echo aegis-ok');
        spawnSync('tar', ['-czf', tarball, '-C', fixture, 'aegis']);
    }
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
        binDir: path.join(home, 'bin'),
        manifest: path.join(home, '.local', 'state', 'aegis-cli', 'installed-files'),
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

// installer-atomic: files are swapped in only after the whole archive is
// staged and checked; a failure restores what was there; a manifest records
// what was installed so --uninstall removes exactly that.
test('install records the files it installed and leaves other files in ~/bin alone', () => {
    const sb = sandbox({ members: { aegis: 'echo new-aegis', 'aegis-core.js': '// core' } });
    try {
        fs.mkdirSync(sb.binDir, { recursive: true });
        fs.writeFileSync(path.join(sb.binDir, 'other-tool'), 'keep me');
        const r = install(sb);
        assert.equal(r.status, 0, r.stderr);
        assert.deepEqual(fs.readFileSync(sb.manifest, 'utf8').trim().split('\n').sort(), ['aegis', 'aegis-core.js']);
        assert.equal(fs.readFileSync(path.join(sb.binDir, 'other-tool'), 'utf8'), 'keep me');
        assert.deepEqual(fs.readdirSync(sb.binDir).filter((f) => f.startsWith('.aegis-cli')), [], 'no staging or backup left behind');
    } finally { sb.cleanup(); }
});

test('an archive member with a path or ../ is refused and nothing is written', () => {
    for (const bad of ['../escape', 'sub/dir-file']) {
        const sb = sandbox({ members: { aegis: 'echo new', [bad]: 'x' } });
        try {
            const r = install(sb);
            assert.notEqual(r.status, 0, bad);
            assert.match(r.stderr, /unsafe file name in the release archive/);
            assert.equal(fs.existsSync(sb.installed), false, `${bad}: nothing installed`);
            assert.equal(fs.existsSync(path.join(sb.home, 'escape')), false);
        } finally { sb.cleanup(); }
    }
});

test('a failure while swapping files restores the previous install', () => {
    const sb = sandbox({ members: { aegis: 'echo new-aegis', blocked: 'x' } });
    try {
        fs.mkdirSync(path.join(sb.binDir, 'blocked', 'inner'), { recursive: true });
        fs.writeFileSync(sb.installed, '#!/bin/sh\necho old-aegis\n', { mode: 0o755 });
        const r = install(sb);
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /previous files restored/);
        assert.match(fs.readFileSync(sb.installed, 'utf8'), /old-aegis/, 'the old aegis is back');
        assert.ok(fs.existsSync(path.join(sb.binDir, 'blocked', 'inner')), "the user's directory is untouched");
        assert.deepEqual(fs.readdirSync(sb.binDir).filter((f) => f.startsWith('.aegis-cli')), []);
    } finally { sb.cleanup(); }
});

test('--uninstall removes exactly the recorded files, offline, and is idempotent', () => {
    const sb = sandbox({ members: { aegis: 'echo a', 'aegis-core.js': '// c' } });
    try {
        assert.equal(install(sb).status, 0);
        fs.writeFileSync(path.join(sb.binDir, 'other-tool'), 'keep me');
        const before = sb.curlCalls().length;
        let r = spawnSync('bash', [INSTALL, '--uninstall'], { encoding: 'utf8', env: sb.env });
        assert.equal(r.status, 0, r.stderr);
        assert.equal(fs.existsSync(sb.installed), false);
        assert.equal(fs.existsSync(path.join(sb.binDir, 'aegis-core.js')), false);
        assert.equal(fs.readFileSync(path.join(sb.binDir, 'other-tool'), 'utf8'), 'keep me');
        assert.equal(fs.existsSync(sb.manifest), false);
        assert.match(r.stderr, /volumes, images and ~\/\.aegis were not touched/);
        assert.equal(sb.curlCalls().length, before, 'no network');
        r = spawnSync('bash', [INSTALL, '--uninstall'], { encoding: 'utf8', env: sb.env });
        assert.equal(r.status, 0, r.stderr);
        assert.match(r.stderr, /nothing to uninstall/);
    } finally { sb.cleanup(); }
});

test('a symlink in the archive is refused and its target is not touched', () => {
    const sb = sandbox();
    try {
        const victim = path.join(sb.dir, 'victim');
        fs.writeFileSync(victim, 'data', { mode: 0o644 });
        const src = path.join(sb.dir, 'symsrc');
        fs.mkdirSync(src);
        fs.symlinkSync(victim, path.join(src, 'aegis'));
        spawnSync('tar', ['-czf', path.join(sb.dir, 'aegis-cli.tar.gz'), '-C', src, 'aegis']);
        const r = install(sb);
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /not a regular file/);
        assert.equal(fs.statSync(victim).mode & 0o777, 0o644, 'the link target keeps its mode');
        assert.equal(fs.existsSync(sb.installed), false);
    } finally { sb.cleanup(); }
});

test('a duplicate name in the archive is refused and the existing aegis survives', () => {
    const sb = sandbox();
    try {
        const src = path.join(sb.dir, 'dupsrc');
        fs.mkdirSync(src);
        exe(path.join(src, 'aegis'), 'echo dup');
        spawnSync('tar', ['-czf', path.join(sb.dir, 'aegis-cli.tar.gz'), '-C', src, 'aegis', 'aegis']);
        fs.mkdirSync(sb.binDir, { recursive: true });
        fs.writeFileSync(sb.installed, '#!/bin/sh\necho old-aegis\n', { mode: 0o755 });
        const r = install(sb);
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /duplicate file name/);
        assert.match(fs.readFileSync(sb.installed, 'utf8'), /old-aegis/);
    } finally { sb.cleanup(); }
});

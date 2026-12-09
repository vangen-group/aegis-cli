'use strict';
// A mistyped command (`aegis envarioment`, seen on a client) only printed the
// whole help. suggest_command names the closest top-level command, or nothing.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const LAUNCHER = path.join(__dirname, '..', 'bin', 'aegis');

function suggest(typo) {
    const src = fs.readFileSync(LAUNCHER, 'utf8');
    const start = src.indexOf('suggest_command() {');
    assert.ok(start !== -1, 'suggest_command must exist');
    const fn = src.slice(start, src.indexOf('\n}', start) + 2);
    // Works for both shapes of the function: the bash/awk one and the one that
    // hands the typo to aegis-core.js (launcher-ts-migration).
    const core = path.join(__dirname, '..', 'bin', 'aegis-core.js');
    const prelude = `_to_native_path() { printf '%s' "$1"; }\nCORE_JS='${core}'\n`;
    const r = spawnSync('bash', ['-c', `${prelude}${fn}\nsuggest_command "$1"`, 'x', typo], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
}

test('a typo gets the closest real command', () => {
    assert.equal(suggest('envarioment'), 'env');
    assert.equal(suggest('stauts'), 'status');
    assert.equal(suggest('updte'), 'update');
    assert.equal(suggest('secrets'), 'secret');
});

test('nothing close means no suggestion', () => {
    assert.equal(suggest('frobnicate'), '');
    assert.equal(suggest('xy'), '');
});

test('the unknown-command branch prints the suggestion before the help', () => {
    const src = fs.readFileSync(LAUNCHER, 'utf8');
    const branch = src.slice(src.indexOf('err "unknown command: $sub"'));
    assert.match(branch.slice(0, 1200), /suggest_command "\$sub"[\s\S]*did you mean: aegis \$\{_guess\}\?[\s\S]*cmd_help/);
});

test('aegis-core.js answers the suggestion on its own (shipped next to the launcher)', () => {
    const core = path.join(__dirname, '..', 'bin', 'aegis-core.js');
    const r = spawnSync(process.execPath, [core, 'suggest', 'envarioment'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), 'env');
});

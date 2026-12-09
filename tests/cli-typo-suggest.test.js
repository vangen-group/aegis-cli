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
    const r = spawnSync('bash', ['-c', `${fn}\nsuggest_command "$1"`, 'x', typo], { encoding: 'utf8' });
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
    assert.match(branch.slice(0, 300), /suggest_command "\$sub"[\s\S]*did you mean: aegis \$\{_guess\}\?[\s\S]*cmd_help/);
});

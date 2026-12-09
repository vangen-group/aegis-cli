'use strict';
// install-wizard T2: platform prerequisite detection (virtualization/WSL2 on
// Windows), and T3: the final screen (telemetry opt-in, next step).
// The runner is injectable so tests never probe the real machine.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { collectPrereqs } = require('../installer/prereqs.cjs');

const ok = (cmd, args) => ({ status: 0, stdout: args ? '' : '', stderr: '' });

test('on Windows the plan checks virtualization and WSL2 plus Docker Desktop (T6), with human hints', () => {
    const calls = [];
    const runner = (cmd, args) => {
        calls.push(cmd + ' ' + args.join(' '));
        if (args.join(' ').includes('Get-ComputerInfo')) {
            return { status: 0, stdout: 'VirtualizationEnabledInFirmware : True\n', stderr: '' };
        }
        if (cmd === 'docker') return { status: 0, stdout: 'Server Version: 27\n', stderr: '' };
        if (cmd === 'aegis') return { status: 1, stdout: '', stderr: '' };
        return { status: 0, stdout: 'WSL version: 2.4.13.0\n', stderr: '' };
    };
    const prereqs = collectPrereqs({ platform: 'win32', runner });
    assert.equal(prereqs.length, 4);
    assert.deepEqual(prereqs.map((p) => p.id), ['virtualization', 'wsl2', 'docker', 'aegis']);
    assert.equal(prereqs[2].id, 'docker');
    assert.equal(prereqs[2].state, 'ok');
    assert.match(prereqs[2].hint, /Docker Desktop/i, 'the docker hint must name Docker Desktop');
    assert.ok(calls.some((c) => c.startsWith('docker info')), 'the docker probe must be docker info');
});

test('a missing prerequisite is reported with its hint, not an error', () => {
    const runner = (cmd, args) => {
        if (args.join(' ').includes('Get-ComputerInfo')) return { status: 0, stdout: 'VirtualizationEnabledInFirmware : False\n', stderr: '' };
        if (cmd === 'docker') return { status: 1, stdout: '', stderr: 'command not found' };
        return { status: 1, stdout: '', stderr: 'not installed' };
    };
    const prereqs = collectPrereqs({ platform: 'win32', runner });
    assert.deepEqual(prereqs.map((p) => [p.id, p.state]), [['virtualization', 'missing'], ['wsl2', 'missing'], ['docker', 'missing'], ['aegis', 'ok']]);
    assert.ok(prereqs.every((p) => p.hint.length > 0));
});

test('on Linux virtualization is /dev/kvm plus docker; on macOS only docker (T6)', () => {
    const linux = collectPrereqs({ platform: 'linux', runner: (cmd) => (cmd === 'docker' ? { status: 0, stdout: 'ok', stderr: '' } : { status: 1, stdout: '', stderr: '' }) });
    assert.deepEqual(linux.map((p) => [p.id, p.state]), [['virtualization', 'missing'], ['docker', 'ok'], ['luks-tools', 'missing'], ['aegis', 'ok']]);
    const mac = collectPrereqs({ platform: 'darwin', runner: () => ({ status: 1, stdout: '', stderr: 'command not found' }) });
    assert.equal(mac.length, 2, 'macOS checks Docker Desktop and the aegis presence');
    assert.deepEqual([mac[0].id, mac[0].state], ['docker', 'missing']);
    assert.deepEqual([mac[1].id, mac[1].state], ['aegis', 'ok']);
});

test('an existing aegis install is reported as non-blocking info with its version (T7)', () => {
    const prereqs = collectPrereqs({
        platform: 'darwin',
        lang: 'en',
        runner: (cmd, args) => (cmd === 'aegis' ? { status: 0, stdout: 'aegis 0.3.1\n', stderr: '' } : { status: 1, stdout: '', stderr: '' }),
    });
    const aegis = prereqs.find((p) => p.id === 'aegis');
    assert.ok(aegis, 'the aegis presence check must run on every platform');
    assert.equal(aegis.state, 'info');
    assert.match(aegis.label, /0\.3\.1/);
    assert.match(aegis.label, /launcher/, 'the label must clarify it is the launcher version');
    assert.match(aegis.label, /ships CLI /, 'the label must name the version this installer ships');
    assert.match(aegis.label, /updates in place/, 'the label must say the installer updates in place');
    // Not a blocker: absent aegis on a fresh machine is fine too.
    const fresh = collectPrereqs({ platform: 'darwin', lang: 'en', runner: () => ({ status: 1, stdout: '', stderr: '' }) });
    assert.equal(fresh.find((p) => p.id === 'aegis').state, 'ok');
    assert.match(fresh.find((p) => p.id === 'aegis').label, /not installed yet/);
});

test('the default runner works without arguments on the current platform', () => {
    const prereqs = collectPrereqs({});
    assert.ok(Array.isArray(prereqs));
    assert.ok(prereqs.every((p) => ['ok', 'missing', 'unknown'].includes(p.state)));
});

test('under windows-wsl virtualization is auto-ok (we ARE inside WSL2) and /dev/kvm is not demanded (L5)', () => {
    const prereqs = collectPrereqs({ platform: 'windows-wsl', lang: 'en', runner: (cmd) => (cmd === 'docker' ? { status: 0, stdout: 'ok', stderr: '' } : { status: 1, stdout: '', stderr: '' }) });
    assert.deepEqual(prereqs.map((p) => [p.id, p.state]), [['virtualization', 'ok'], ['docker', 'ok'], ['luks-tools', 'missing'], ['aegis', 'ok']]);
    assert.match(prereqs[0].label, /inside WSL2/);
    assert.ok(prereqs.every((p) => p.id !== 'kvm') && !JSON.stringify(prereqs).includes('/dev/kvm'), 'no KVM check under WSL2');
    // Without docker it still blocks (the real requirement).
    const noDocker = collectPrereqs({ platform: 'windows-wsl', runner: () => ({ status: 1, stdout: '', stderr: '' }) });
    assert.deepEqual(noDocker.map((p) => [p.id, p.state]), [['virtualization', 'ok'], ['docker', 'missing'], ['luks-tools', 'missing'], ['aegis', 'ok']]);
});

test('Spanish is the default language (owner decision): hints and aegis row come in Spanish', () => {
    const prereqs = collectPrereqs({ platform: 'windows-wsl', runner: (cmd) => (cmd === 'docker' ? { status: 0, stdout: 'ok', stderr: '' } : { status: 1, stdout: '', stderr: '' }) });
    assert.match(prereqs[0].label, /dentro de WSL2|estás corriendo dentro/i);
    const aegis = prereqs.find((p) => p.id === 'aegis');
    assert.match(aegis.label, /todavía no está instalado/);
    const fresh = collectPrereqs({ platform: 'darwin', runner: () => ({ status: 1, stdout: '', stderr: '' }) });
    assert.match(fresh.find((p) => p.id === 'aegis').label, /todavía no está instalado/);
});

// The wizard provisions the LUKS volume with cryptsetup, losetup and
// mkfs.ext4 under sudo (installer/provision.cjs). A fresh WSL Ubuntu ships
// without cryptsetup, so step 1 must block until every tool is present
// instead of failing midway through "format-luks".
const LUKS_TOOLS = ['sudo', 'cryptsetup', 'losetup', 'mkfs.ext4'];
const toolRunner = (present) => (cmd, args) => {
    if (cmd === 'docker') return { status: 0, stdout: 'ok', stderr: '' };
    if (cmd === 'sh' && /^command -v /.test(args[1] || '')) {
        const tool = args[1].slice('command -v '.length);
        return present.includes(tool) ? { status: 0, stdout: `/usr/sbin/${tool}\n`, stderr: '' } : { status: 1, stdout: '', stderr: '' };
    }
    return { status: 1, stdout: '', stderr: '' };
};

for (const platform of ['windows-wsl', 'linux']) {
    test(`${platform}: a missing LUKS tool blocks step 1 and names what to install`, () => {
        const prereqs = collectPrereqs({ platform, lang: 'en', runner: toolRunner(['sudo', 'losetup', 'mkfs.ext4']) });
        const luks = prereqs.find((p) => p.id === 'luks-tools');
        assert.ok(luks, 'the LUKS tools check runs');
        assert.equal(luks.state, 'missing');
        assert.match(luks.label, /cryptsetup/);
        assert.doesNotMatch(luks.label, /losetup|mkfs\.ext4/, 'only the missing tools are named');
        assert.match(luks.hint, /sudo apt install -y cryptsetup/);
    });

    test(`${platform}: every LUKS tool present passes the check`, () => {
        const prereqs = collectPrereqs({ platform, lang: 'en', runner: toolRunner(LUKS_TOOLS) });
        assert.equal(prereqs.find((p) => p.id === 'luks-tools').state, 'ok');
    });

    test(`${platform}: the LUKS check speaks Spanish by default`, () => {
        const prereqs = collectPrereqs({ platform, runner: toolRunner([]) });
        const luks = prereqs.find((p) => p.id === 'luks-tools');
        assert.match(luks.label, /Faltan herramientas/);
        assert.match(luks.hint, /sudo apt install -y cryptsetup util-linux e2fsprogs sudo/);
    });
}

test('macOS does not get the LUKS tools check', () => {
    const mac = collectPrereqs({ platform: 'darwin', runner: toolRunner([]) });
    assert.ok(!mac.some((p) => p.id === 'luks-tools'));
});

// The Docker hint must match where the installer runs: inside WSL the usual
// miss is Docker Desktop's WSL integration for this distro (the `docker`
// command does not even exist in Ubuntu without it), and on Linux it is
// Docker Engine. The generic Desktop hint used to win on every platform.
const noDocker = () => ({ status: 1, stdout: '', stderr: '' });

test('windows-wsl: a missing Docker points at the WSL integration toggle', () => {
    for (const lang of ['es', 'en']) {
        const docker = collectPrereqs({ platform: 'windows-wsl', lang, runner: noDocker }).find((p) => p.id === 'docker');
        assert.equal(docker.state, 'missing');
        assert.match(docker.hint, /Settings → Resources → WSL Integration/);
        assert.match(docker.hint, /docker info/);
    }
});

test('linux: a missing Docker points at Docker Engine, not Docker Desktop', () => {
    const docker = collectPrereqs({ platform: 'linux', lang: 'en', runner: noDocker }).find((p) => p.id === 'docker');
    assert.match(docker.hint, /Docker Engine/);
    assert.doesNotMatch(docker.hint, /Docker Desktop/);
});

test('win32 and macOS keep the Docker Desktop hint', () => {
    for (const platform of ['win32', 'darwin']) {
        const docker = collectPrereqs({ platform, lang: 'en', runner: noDocker }).find((p) => p.id === 'docker');
        assert.match(docker.hint, /install Docker Desktop/);
    }
});

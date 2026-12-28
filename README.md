# Aegis CLI

Distribution and release channel for `aegis`, the command-line launcher of Aegis Workstation.

Aegis Workstation is an isolated development environment for supervised AI agents: one container
with an egress allowlist, vault-backed secrets and an audit trail. This repository packages,
signs and publishes the `aegis` launcher and its installer. The launcher itself is developed and
tested in `aegis-workstation`; see [`docs/INTEGRATION.md`](docs/INTEGRATION.md).

Current version: see [`VERSION`](VERSION) (managed by release-please).

## What it provides

- **The `aegis` launcher** (`bin/aegis`, Bash) with its Node helpers.
- **A signed standalone installer** (`install.sh`) that verifies the release with cosign before
  writing anything.
- **A guided installer** (`aegis-installer-windows.zip`, `aegis-installer-macos.zip`): a local
  wizard served on `127.0.0.1` that checks prerequisites, shows the steps it will run and installs
  only after confirmation. On Windows everything is installed inside WSL2. Spanish by default,
  English available.
- **Self-update** through `aegis update`, which downloads and verifies the latest release.

## Commands

| Area | Commands |
|---|---|
| Lifecycle | `up`, `stop`, `down`, `status`, `audit`, `install`, `update`, `version`, `help` |
| Sessions | `shell`, `herdr`, `sandbox`, `promote` |
| Environment | `env` (`env add`, `env rm`), `tool` (`tool add`, `tool rm`, `tool list`), `image`, `volume`, `profile` |
| Network | `allow` (`list`, `add`, `remove`, `migrate`, `reload`, `denied`, `test`), `connect`, `disconnect`, `net` |
| Secrets and keys | `secret` (`list`, `show`, `put`, `edit`, `rm`), `ssh`, `vault` |
| Data | `backup`, `restore`, `export`, `import` |
| Licensing | `license` (alias `account`): `activate`, `renew`, `heartbeat`, `retire` |
| Telemetry | `telemetry` |

`aegis help` and `aegis <command> --help` print the authoritative usage. A short cheatsheet is
in [`docs/QUICK_REFERENCE.md`](docs/QUICK_REFERENCE.md).

## Requirements

- Linux or macOS with Bash, `curl` and Docker. On Windows, WSL2 with Ubuntu.
- Node.js for the helper scripts and the test suites (CI uses Node 24).

## Installation

```bash
curl -fsSL https://raw.githubusercontent.com/vangen-group/aegis-cli/master/install.sh | bash
aegis --version
```

Without a terminal, download the installer archive for your platform from the
[latest release](https://github.com/vangen-group/aegis-cli/releases/latest), extract it and run
**Install Aegis CLI**. The wizard bundles the same `install.sh`, so every signature check applies.
The wizard needs Node.js 18 or newer inside WSL (Windows) or on macOS.

Each archive is published with a `.sha256` checksum and a keyless cosign signature
(`.cosign.bundle`). Check the archive before extracting it:

```powershell
# Windows (PowerShell): compare with the value in aegis-installer-windows.zip.sha256
Get-FileHash .\aegis-installer-windows.zip -Algorithm SHA256
```

```bash
# macOS or Linux
shasum -a 256 -c aegis-installer-macos.zip.sha256
# with cosign installed, also verify who signed it
cosign verify-blob --bundle aegis-installer-macos.zip.cosign.bundle \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity-regexp '^https://github.com/vangen-group/aegis-cli/\.github/workflows/release\.yml@refs/tags/v' \
  aegis-installer-macos.zip
```

Details: [`docs/INSTALLER.md`](docs/INSTALLER.md).

Later updates:

```bash
aegis update            # always writes ~/.aegis/update.log
aegis update --verbose  # also streams the detailed log
```

### Installer configuration

| Variable | Default | Effect |
|---|---|---|
| `AEGIS_CLI_VERSION` | latest release | Pin an exact tag, for example `v0.6.36` |
| `AEGIS_CLI_INSTALL_DIR` | `$HOME/bin` | Installation directory |

The installer is atomic: it stages the release next to the installation directory, refuses archive
members that are not plain file names, and restores the previous files if any step fails. Running it
again re-verifies the signature and repairs a damaged installation.

### Uninstall

```bash
curl -fsSL https://raw.githubusercontent.com/vangen-group/aegis-cli/master/install.sh | bash -s -- --uninstall
```

Removes only the CLI files recorded by the last installation (listed in
`~/.local/state/aegis-cli/installed-files`). Containers, images, volumes (your code), the secrets vault
and `~/.aegis` are not touched; run `aegis down` first if you also want the stack stopped. The list is
written by `install.sh`; a file added later by `aegis update` is not in it, so re-run `install.sh`
before uninstalling if you want those removed too.

## Repository layout

```
bin/
  aegis                    Launcher (Bash); synced from aegis-workstation
  aegis-core.js            Compiled core helpers (help, version, ...)
  aegis-license.js         Offline license verification
  aegis-license-api.js     Licensing API client
  aegis-activate.js        Device activation
  aegis-secret-protect.js  Secret encryption helpers
  aegis.cmd, aegis.ps1     Windows wrappers
config/license-keys.json   Public license key ids; synced from aegis-workstation
installer/                 Guided installer (local server, prerequisite checks, provisioning)
install.sh                 Signed standalone installer
scripts/                   Release tarball, installer bundles, next release tag
tests/                     Shell and node:test suites
docs/                      Installer, integration, update UX, quick reference, release walkthrough
```

`bin/aegis` and `config/license-keys.json` are updated by the `sync-launcher.yml` workflow from
aegis-workstation. Do not edit them in this repository.

## Tests

```bash
bash tests/update-uiux.test.sh
bash tests/pull-progress.test.sh
bash tests/update-report.test.sh
node --test tests/*.test.js
bash -n bin/aegis
```

CI (`.github/workflows/ci.yml`) runs each suite as its own step and fails if a test file has no step.

## Releases

Versioning follows [Semantic Versioning](https://semver.org/) and Conventional Commits.
release-please keeps a release PR open; merging it tags `vX.Y.Z`, and the tag triggers
`release.yml`, which builds the tarball and installer bundles, signs them with cosign (keyless)
and publishes the GitHub release. See [`CONTRIBUTING.md`](CONTRIBUTING.md) and
[`CHANGELOG.md`](CHANGELOG.md).

## License

Proprietary. Copyright (c) 2026 Vanguard Engine Group (VANGEN). All rights reserved. See
[`LICENSE`](LICENSE).

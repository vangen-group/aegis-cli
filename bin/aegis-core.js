// GENERATED from src/ by scripts/build-core.sh — do not edit. Source: src/main.ts
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  main: () => main
});
module.exports = __toCommonJS(main_exports);

// src/commands/help.ts
var help_exports = {};
__export(help_exports, {
  CLIENT: () => CLIENT,
  EXPIRED_APPENDIX: () => EXPIRED_APPENDIX,
  UNLICENSED: () => UNLICENSED,
  helpText: () => helpText,
  run: () => run
});
var CLIENT = `aegis — Aegis Workstation: hermetic dev workstation for supervised AI agents

Usage: aegis <command> [options]
       aegis shell [path] [--env <name>] [--secret <name>] [--cmd <command>]
       aegis herdr [path] [--secret <name>] [--cmd <command>]
       aegis <command> --help

Common commands:
  aegis install                    Install the licensed configuration bundle (needs a license)
  aegis up                         Verify the signed image and start the workstation
  aegis shell [path]               Open a terminal under /workspace/<path>
  aegis herdr [path]               Open herdr under /workspace/<path>
  aegis status                     What is running, resource use, volume sizes, last backup
  aegis stop                       Stop it (your files and sessions are kept)
  aegis down                       Remove the containers (volumes are kept)
  aegis update                     Move to the latest signed bundle, CLI and image
  aegis allow <subcommand>         Manage egress: web domains and database hosts
  aegis ssh <subcommand>           Create SSH keys and register servers (prints the public key)
  aegis export <path> [--dest <dir>]
                                   Copy a file out of the workstation
  aegis import <host-path> <path>  Copy a file into the workstation
  aegis secret list                What is in the vault (names, sizes and dates)
  aegis secret show <name>         Print ONE secret's content, after a confirmation
  aegis secret put <name> --from <host-file>|--stdin
                                   Seal a file or a pipe into the vault (REPLACES)
  aegis secret rm <name>           Remove one secret (no undo)
  aegis backup [--dest <dir>] [--full]
                                   Back up code and Engram (--full: keep build output)
  aegis restore <archive>          Restore a backup (stop the workstation first)
  aegis version                    Print the product version (aegis and its image)

Advanced commands:
  aegis audit                      Check the security posture (PASS / FAIL)
  aegis sandbox <repo>             Disposable per-repo container, model-endpoints-only egress
  aegis promote <repo>             Copy an evaluated sandbox repo into code/, then remove it
  aegis net connect [network]      Join an internal network (alias: aegis connect)
  aegis net disconnect [network]   Leave it (alias: aegis disconnect)
  aegis env list [--remote <lang>] Languages, versions and tools (or versions to add)
  aegis add environment <lang> [version...]
                                   Add a language: java, dotnet, node, go, python, cpp
  aegis remove environment <lang> [version]
                                   Remove a language or one of its versions
  aegis add tool <name>            Add an opt-in CLI: gh, az, railway, chromium
  aegis remove tool <name>         Take it out of the image again
  aegis profile use <path|name>    Store and apply the OpenCode provider profile
  aegis profile show|clear         Show the stored profile, or remove it
  aegis secret edit <name>         Change one secret's value in a RAM-only editor
  aegis vault forget               Clear the cached vault passphrase
  aegis vault cache status         Whether a vault passphrase is cached
  aegis volume migrate-to-vault    Move the agent-state volumes into the encrypted vault
  aegis image verify [--tag <tag>] Prove the local image was signed by this project's CI
  aegis telemetry status           Whether it is on, where it goes (never the token)
  aegis telemetry on               Turn it on: sends to Vangen's fixed collector
  aegis telemetry off              Turn it off and forget the token
  aegis license [--file <path>]    Verify the license offline (alias: \`aegis account\`)
  aegis license activate <license-id> [--url <url>]
                                   Claim a seat for this machine and store the license
  aegis license renew              Re-sign this machine's license under the current key
  aegis license heartbeat          Tell the licensing service this machine is alive
  aegis license retire --yes       Free this machine's seat and delete its local files

Options:
  --env <name>          Load one vault env file into this session only (shell, sandbox)
  --secret <name>       Inject one vault secret into this session only (shell, herdr, sandbox)
  --cmd <command>       Run one command instead of a terminal (or: -- <command>)
  --gvisor              Run the sandbox under gVisor (runsc)
  --to <destino>        promote: destination under code/ (default: the repo name)
  --force               promote: replace an existing destination
  --allow-dirty         promote: promote even with uncommitted changes
  --version, -v         Print version and exit
  --help, -h            Show this help

Config:  ~/.aegis/workstation (AEGIS_INSTALL_DIR)
License: ~/.aegis/license (AEGIS_LICENSE_FILE)
Profile: /workspace/code/.aegis/profile.json
Env:     AEGIS_WORKSTATION_DIR overrides the compose folder
         AEGIS_CODE_DIR binds the code volume to a host path instead
Docs:    docs/11-aegis-cli.md
Home:    https://github.com/vangen-group/aegis-workstation
`;
var UNLICENSED = `aegis — Aegis Workstation: hermetic dev workstation for supervised AI agents

This machine has no valid license yet. Activate it first:
  aegis license activate <license-id>

Usage: aegis <command> [options]

Common commands:
  aegis license activate <license-id> [--url <url>]
                                   Claim a seat for this machine and store the license
  aegis license [--file <path>]    Verify the license offline (alias: \`aegis account\`)
  aegis version                    Print the product version

Advanced commands:
  aegis license renew              Re-sign this machine's license under the current key
  aegis license heartbeat          Tell the licensing service this machine is alive
  aegis license retire --yes       Free this machine's seat and delete its local files

Options:
  --version, -v         Print version and exit
  --help, -h            Show this help

License: ~/.aegis/license (AEGIS_LICENSE_FILE)
Docs:    docs/11-aegis-cli.md
Home:    https://github.com/vangen-group/aegis-workstation
`;
var EXPIRED_APPENDIX = `
Your license expired (aegis account shows it). Until it is extended, these
still work so your data is never stranded:
  aegis backup [--dest <dir>] [--full]
                                   Back up code and Engram (--full: keep build output)
  aegis export <path> [--dest <dir>]
                                   Copy a file out of the workstation
  aegis stop                       Stop it (your files and sessions are kept)
  aegis down                       Remove the containers (volumes are kept)
  aegis status                     What is running, resource use, volume sizes, last backup
`;
function helpText(state) {
  if (state === "valid") return CLIENT;
  if (state === "expired") return UNLICENSED + EXPIRED_APPENDIX;
  return UNLICENSED;
}
function run(args) {
  process.stdout.write(helpText(args[0] ?? "none"));
  return 0;
}

// src/commands/suggest.ts
var suggest_exports = {};
__export(suggest_exports, {
  TOP_LEVEL_COMMANDS: () => TOP_LEVEL_COMMANDS,
  run: () => run2,
  suggestCommand: () => suggestCommand
});

// src/lib/edit-distance.ts
function editDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

// src/commands/suggest.ts
var TOP_LEVEL_COMMANDS = [
  "up",
  "shell",
  "herdr",
  "sandbox",
  "promote",
  "license",
  "account",
  "volume",
  "image",
  "env",
  "add",
  "remove",
  "connect",
  "disconnect",
  "stop",
  "down",
  "status",
  "install",
  "update",
  "secret",
  "ssh",
  "vault",
  "profile",
  "telemetry",
  "version",
  "backup",
  "restore",
  "export",
  "import",
  "help"
];
function suggestCommand(typo, commands = TOP_LEVEL_COMMANDS) {
  if (typo.length < 3) return void 0;
  const prefix = commands.filter((c) => c.length >= 3 && typo.startsWith(c)).sort((a, b) => b.length - a.length)[0];
  if (prefix) return prefix;
  let best;
  let bestDistance = Infinity;
  for (const c of commands) {
    const d = editDistance(typo, c);
    if (d < bestDistance) {
      best = c;
      bestDistance = d;
    }
  }
  return bestDistance <= 2 ? best : void 0;
}
function run2(args) {
  const guess = suggestCommand(args[0] ?? "");
  if (guess) process.stdout.write(`${guess}
`);
  return 0;
}

// src/commands/version.ts
var version_exports = {};
__export(version_exports, {
  run: () => run3,
  versionText: () => versionText
});

// src/lib/license.ts
var import_node_fs = require("node:fs");
var import_node_child_process = require("node:child_process");
function licenseState(paths, nodeBin = process.execPath) {
  const { licenseFile, keysFile, licenseJs } = paths;
  if (!(0, import_node_fs.existsSync)(licenseFile) || !(0, import_node_fs.existsSync)(keysFile) || !(0, import_node_fs.existsSync)(licenseJs)) return "none";
  const r = (0, import_node_child_process.spawnSync)(nodeBin, [licenseJs, "verify", licenseFile, keysFile], { encoding: "utf8" });
  if (r.status === 0) return "valid";
  if (r.status === 1 && (r.stdout ?? "") !== "") return "expired";
  return "none";
}

// src/lib/versions.ts
var import_node_fs2 = require("node:fs");
var import_node_path = require("node:path");
function cliVersion(cliDir) {
  const file = (0, import_node_path.join)(cliDir, "VERSION");
  if (!(0, import_node_fs2.existsSync)(file)) return void 0;
  const first = (0, import_node_fs2.readFileSync)(file, "utf8").split("\n")[0] ?? "";
  const v = (first.split(" ")[0] ?? "").replace(/\s/g, "");
  return v === "" ? void 0 : v;
}
function productVersion(workstationDir) {
  const file = (0, import_node_path.join)(workstationDir, "version.json");
  if (!(0, import_node_fs2.existsSync)(file)) return void 0;
  for (const line of (0, import_node_fs2.readFileSync)(file, "utf8").split("\n")) {
    const m = /"version"\s*:\s*"([0-9][0-9A-Za-z.+-]*)"/.exec(line);
    if (m) return m[1];
  }
  return void 0;
}

// src/commands/version.ts
function versionText(inputs, state = licenseState(inputs)) {
  const cli = cliVersion(inputs.cliDir) ?? "unknown (reinstall the CLI so VERSION lands next to aegis)";
  let out = `aegis CLI          ${cli}
`;
  if (state !== "valid") {
    return out + "aegis workstation  needs a license (aegis license activate <license-id>)\n";
  }
  const product = productVersion(inputs.workstationDir);
  out += product === void 0 ? "aegis workstation  not installed (aegis install <license-id>)\n" : `aegis workstation  ${product}
`;
  return out;
}
var FLAGS = {
  "--cli-dir": "cliDir",
  "--workstation-dir": "workstationDir",
  "--license-file": "licenseFile",
  "--keys-file": "keysFile",
  "--license-js": "licenseJs"
};
function run3(args) {
  const inputs = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = FLAGS[args[i]];
    const value = args[i + 1];
    if (!key || value === void 0) {
      process.stderr.write(`aegis-core version: bad argument: ${args[i] ?? ""}
`);
      return 2;
    }
    inputs[key] = value;
  }
  const missing = Object.values(FLAGS).filter((k) => inputs[k] === void 0);
  if (missing.length > 0) {
    process.stderr.write(`aegis-core version: missing ${missing.join(", ")}
`);
    return 2;
  }
  process.stdout.write(versionText(inputs));
  return 0;
}

// src/main.ts
var COMMANDS = {
  help: help_exports,
  suggest: suggest_exports,
  version: version_exports
};
async function main(argv) {
  const [name, ...args] = argv;
  const command = name === void 0 ? void 0 : COMMANDS[name];
  if (!command) {
    process.stderr.write(`aegis-core: unknown command: ${name ?? "(none)"}
`);
    return 2;
  }
  return command.run(args);
}
main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    process.stderr.write(`aegis-core: ${error instanceof Error ? error.message : String(error)}
`);
    process.exitCode = 1;
  }
);
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  main
});

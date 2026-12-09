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
  main: () => main2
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
  aegis license [--file <path>] [--show-id]
                                   Verify the license offline; ids masked unless --show-id (alias: \`aegis account\`)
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
  aegis license [--file <path>] [--show-id]
                                   Verify the license offline; ids masked unless --show-id (alias: \`aegis account\`)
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

// src/commands/license.ts
var license_exports = {};
__export(license_exports, {
  maskReport: () => maskReport,
  run: () => run2
});
var import_node_fs = require("node:fs");

// src/lib/mask.ts
function maskId(id) {
  const v = id.trim();
  if (v.length <= 8) return "****";
  const sep = v.indexOf("_");
  const prefix = sep > 0 && sep <= 6 ? v.slice(0, sep + 1) : "";
  return `${prefix}****${v.slice(-4)}`;
}

// src/commands/license.ts
var MASKED_FIELDS = ["license_id:", "activation:"];
function maskReport(report, showId = false) {
  if (showId) return report;
  return report.split("\n").map((line) => {
    const field2 = MASKED_FIELDS.find((f) => line.startsWith(f));
    if (!field2) return line;
    const value = line.slice(field2.length);
    const pad = value.length - value.trimStart().length;
    return field2 + " ".repeat(pad) + maskId(value.trim());
  }).join("\n");
}
function run2(args) {
  const showId = args.includes("--show-id");
  let input = "";
  try {
    input = (0, import_node_fs.readFileSync)(0, "utf8");
  } catch {
  }
  process.stdout.write(maskReport(input, showId));
  return 0;
}

// src/commands/status.ts
var status_exports = {};
__export(status_exports, {
  run: () => run3,
  serviceRows: () => serviceRows,
  statusText: () => statusText,
  tildify: () => tildify,
  volumeSizes: () => volumeSizes
});
var import_node_fs2 = require("node:fs");
var import_node_path = require("node:path");
function tildify(path, home) {
  if (!home) return path;
  for (const h of [home, home.replace(/\\/g, "/")]) {
    if (path === h) return "~";
    if (path.startsWith(h + "/") || path.startsWith(h + "\\")) return "~" + path.slice(h.length).replace(/\\/g, "/");
  }
  return path;
}
function jsonObjects(text) {
  const trimmed = text.trim();
  if (trimmed === "") return [];
  if (trimmed.startsWith("[")) {
    try {
      const arr = JSON.parse(trimmed);
      return Array.isArray(arr) ? arr.filter((x) => !!x && typeof x === "object") : [];
    } catch {
      return [];
    }
  }
  const out = [];
  for (const line of trimmed.split("\n")) {
    try {
      const o = JSON.parse(line);
      if (o && typeof o === "object") out.push(o);
    } catch {
    }
  }
  return out;
}
var field = (o, key) => typeof o[key] === "string" ? o[key] : "";
function serviceRows(composePs, stats) {
  const usage = /* @__PURE__ */ new Map();
  for (const s of jsonObjects(stats)) usage.set(field(s, "Name"), { cpu: field(s, "CPUPerc"), memory: field(s, "MemUsage") });
  return jsonObjects(composePs).map((c) => {
    const u = usage.get(field(c, "Name"));
    return {
      service: field(c, "Service") || "?",
      state: field(c, "State") || "?",
      health: field(c, "Health") || "-",
      cpu: u?.cpu || "-",
      memory: u?.memory || "-"
    };
  }).sort((a, b) => a.service.localeCompare(b.service));
}
function table(rows) {
  const head = { service: "SERVICE", state: "STATE", health: "HEALTH", cpu: "CPU", memory: "MEMORY" };
  const all = [head, ...rows];
  const cols = ["service", "state", "health", "cpu"];
  const width = Object.fromEntries(cols.map((k) => [k, Math.max(...all.map((r) => r[k].length))]));
  return all.map((r) => cols.map((k) => r[k].padEnd(width[k])).join("  ") + "  " + r.memory).join("\n");
}
function volumeSizes(du) {
  const names = { "/data/code": "code", "/engram": "engram" };
  const out = [];
  for (const line of du.split("\n")) {
    const [size, path] = line.trim().split(/\s+/);
    const name = path === void 0 ? void 0 : names[path];
    if (size && name) out.push(`${name.padEnd(8)}${size}`);
  }
  return out;
}
function statusText(input) {
  const lines = [];
  lines.push(`configuration: ${tildify(input.configDir, input.home)} (${input.configSource})`);
  lines.push("");
  lines.push("=== Services ===");
  const rows = serviceRows(input.composePs, input.stats);
  lines.push(rows.length === 0 ? "no containers running for this stack." : table(rows));
  lines.push("");
  lines.push("=== Volumes ===");
  const sizes = volumeSizes(input.du);
  lines.push(...sizes.length === 0 ? ["could not read volume sizes."] : sizes);
  lines.push("");
  lines.push("=== Last backup ===");
  if (input.backupMarker === void 0) {
    lines.push("no backup recorded yet (see: aegis backup).");
  } else {
    const [ts, name] = input.backupMarker.split("\n");
    lines.push(`timestamp: ${ts?.trim() || "unknown"}`);
    lines.push(`archive:   ${name?.trim() ? (0, import_node_path.basename)(name.trim()) : "unknown"}`);
  }
  return lines.join("\n") + "\n";
}
var read = (file) => file && (0, import_node_fs2.existsSync)(file) ? (0, import_node_fs2.readFileSync)(file, "utf8") : "";
function run3(args) {
  const o = {};
  for (let i = 0; i < args.length; i += 2) {
    const k = args[i];
    const v = args[i + 1];
    if (!k?.startsWith("--") || v === void 0) {
      process.stderr.write(`aegis-core status: bad argument: ${k ?? ""}
`);
      return 2;
    }
    o[k.slice(2)] = v;
  }
  const marker = o["backup-marker"];
  process.stdout.write(statusText({
    configDir: o["config-dir"] ?? "",
    configSource: o["config-source"] ?? "",
    home: o.home ?? "",
    composePs: read(o.ps),
    stats: read(o.stats),
    du: read(o.du),
    backupMarker: marker && (0, import_node_fs2.existsSync)(marker) ? (0, import_node_fs2.readFileSync)(marker, "utf8") : void 0
  }));
  return 0;
}

// src/commands/suggest.ts
var suggest_exports = {};
__export(suggest_exports, {
  TOP_LEVEL_COMMANDS: () => TOP_LEVEL_COMMANDS,
  run: () => run4,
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
function run4(args) {
  const guess = suggestCommand(args[0] ?? "");
  if (guess) process.stdout.write(`${guess}
`);
  return 0;
}

// src/commands/telemetry.ts
var telemetry_exports = {};
__export(telemetry_exports, {
  run: () => run5
});
var import_node_fs4 = require("node:fs");

// src/lib/telemetry.ts
var import_node_fs3 = require("node:fs");
var import_node_os = require("node:os");
var import_node_path2 = require("node:path");
var import_node_crypto = require("node:crypto");
var TIMEOUT_MS = 3e3;
var DURATION_BOUNDS = [0.5, 1, 2, 5, 10, 30, 60, 120, 300, 600];
var DEFAULT_ENDPOINT = "https://vangen-telemetry-ingest.up.railway.app";
var DEFAULT_TOKEN = "F6WX6hIFfivzRCdqGElzAiR_7e7neQZNdt3ARoH4wn8";
var SINGLE_COMMANDS = [
  "up",
  "shell",
  "herdr",
  "sandbox",
  "promote",
  "stop",
  "down",
  "status",
  "version",
  "audit",
  "install",
  "update",
  "connect",
  "disconnect",
  "backup",
  "restore",
  "export",
  "import"
];
var GROUP_COMMANDS = {
  // 'account' is only the licence now: 'license' is its default report and
  // the rest are aliases of the same verbs under 'license'.
  account: ["license", "activate", "renew", "heartbeat", "retire"],
  license: ["show", "activate", "renew", "heartbeat", "retire"],
  env: ["list", "rebuild"],
  secret: ["list", "show", "put", "rm"],
  allow: ["list", "add", "remove", "reload", "denied", "test"],
  add: ["environment", "tool"],
  // `build windows|clean` was removed from the CLI (2026-12); the names stay
  // in the vocabulary so the collector's series do not change shape.
  build: ["windows", "clean"],
  remove: ["environment", "tool"]
};
var KNOWN_LANGUAGES = ["java", "dotnet", "node", "go", "python", "cpp"];
var VERSION_RE = /^[A-Za-z0-9._+-]{1,40}$/;
function classifyCommand(first, second) {
  if (first !== void 0 && SINGLE_COMMANDS.includes(first)) return first;
  if (first !== void 0 && Object.prototype.hasOwnProperty.call(GROUP_COMMANDS, first) && second !== void 0 && GROUP_COMMANDS[first].includes(second)) {
    return first + " " + second;
  }
  return "other";
}
function vocabulary() {
  const names = SINGLE_COMMANDS.slice();
  for (const [group, subs] of Object.entries(GROUP_COMMANDS)) for (const s of subs) names.push(group + " " + s);
  return names.concat(["other"]);
}
function osType(platform) {
  const p = platform || process.platform;
  if (p === "win32") return "windows";
  if (p === "linux" || p === "darwin") return p;
  return "other";
}
function languagesFromManifest(manifest) {
  const out = [];
  if (!manifest || typeof manifest !== "object") return out;
  const m = manifest;
  for (const lang of KNOWN_LANGUAGES) {
    const v = m[lang];
    if (Array.isArray(v)) {
      for (const ver of v) if (typeof ver === "string" && VERSION_RE.test(ver)) out.push({ language: lang, version: ver });
    } else if (v === true) {
      out.push({ language: lang, version: "enabled" });
    }
  }
  return out;
}
var str = (key, value) => ({ key, value: { stringValue: String(value) } });
function buildPayload(o) {
  const nowMs = o.nowMs === void 0 ? Date.now() : o.nowMs;
  const durationS = Math.max(0, Number(o.durationSeconds) || 0);
  const exitCode = Number.isInteger(o.exitCode) ? o.exitCode : 1;
  const outcome = exitCode === 0 ? "ok" : "error";
  const command = vocabulary().includes(o.command ?? "") ? o.command : "other";
  const end = BigInt(nowMs) * 1000000n;
  const start = end - BigInt(Math.round(durationS * 1e9));
  const t = { startTimeUnixNano: start.toString(), timeUnixNano: end.toString() };
  let bucket = DURATION_BOUNDS.findIndex((b) => durationS <= b);
  if (bucket === -1) bucket = DURATION_BOUNDS.length;
  const bucketCounts = DURATION_BOUNDS.concat([0]).map((_, i) => i === bucket ? "1" : "0");
  const metrics = [
    {
      name: "aegis.cli.commands",
      sum: {
        aggregationTemporality: 1,
        isMonotonic: true,
        dataPoints: [{
          ...t,
          asInt: "1",
          attributes: [str("command", command), str("outcome", outcome), { key: "exit_code", value: { intValue: String(exitCode) } }]
        }]
      }
    },
    {
      name: "aegis.cli.command.duration",
      unit: "s",
      histogram: {
        aggregationTemporality: 1,
        dataPoints: [{
          ...t,
          count: "1",
          sum: durationS,
          bucketCounts,
          explicitBounds: DURATION_BOUNDS.slice(),
          attributes: [str("command", command), str("outcome", outcome)]
        }]
      }
    }
  ];
  const langs = o.languages || [];
  if (langs.length > 0) {
    metrics.push({
      name: "aegis.workstation.language",
      gauge: {
        dataPoints: langs.map((l) => ({
          timeUnixNano: end.toString(),
          asInt: "1",
          attributes: [str("language", l.language), str("version", l.version)]
        }))
      }
    });
  }
  const payload = {
    resourceMetrics: [{
      resource: {
        attributes: [
          str("service.name", "aegis-cli"),
          str("service.version", o.version || "unknown"),
          str("os.type", o.osType || osType()),
          str("host.id", o.hostId || "")
        ]
      },
      scopeMetrics: [{ scope: { name: "aegis-cli" }, metrics }]
    }]
  };
  const span = buildSpan(o, t);
  if (span) Object.assign(payload, span);
  return payload;
}
var TRACE_ID_RE = /^[0-9a-f]{32}$/;
var SPAN_ID_RE = /^[0-9a-f]{16}$/;
function buildSpan(o, times) {
  const traceId = String(o.traceId || "");
  const spanId = String(o.spanId || "");
  if (!TRACE_ID_RE.test(traceId) || !SPAN_ID_RE.test(spanId)) return null;
  const exitCode = Number.isInteger(o.exitCode) ? o.exitCode : 1;
  const command = vocabulary().includes(o.command ?? "") ? o.command : "other";
  const attributes = [
    str("aegis.command", command),
    str("aegis.outcome", exitCode === 0 ? "ok" : "error"),
    { key: "aegis.exit_code", value: { intValue: String(exitCode) } }
  ];
  const requestId = String(o.requestId || "");
  if (SPAN_ID_RE.test(requestId)) attributes.push(str("aegis.request_id", requestId));
  return {
    resourceSpans: [{
      resource: {
        attributes: [
          str("service.name", "aegis-cli"),
          str("service.version", o.version || "unknown"),
          str("os.type", o.osType || osType()),
          str("host.id", o.hostId || "")
        ]
      },
      scopeSpans: [{
        scope: { name: "aegis-cli" },
        spans: [{
          traceId,
          spanId,
          name: "aegis.command",
          kind: 1,
          startTimeUnixNano: times.startTimeUnixNano,
          endTimeUnixNano: times.timeUnixNano,
          // A failed command is a failed span.
          status: { code: exitCode === 0 ? 1 : 2 },
          attributes
        }]
      }]
    }]
  };
}
function configPath() {
  return process.env.AEGIS_TELEMETRY_FILE || (0, import_node_path2.join)((0, import_node_os.homedir)(), ".aegis", "telemetry.json");
}
function readConfig() {
  try {
    const c = JSON.parse((0, import_node_fs3.readFileSync)(configPath(), "utf8"));
    return c && typeof c === "object" ? c : {};
  } catch {
    return {};
  }
}
function writeConfig(config) {
  const file = configPath();
  (0, import_node_fs3.mkdirSync)((0, import_node_path2.dirname)(file), { recursive: true });
  (0, import_node_fs3.writeFileSync)(file, JSON.stringify(config, null, 2) + "\n", { mode: 384 });
  try {
    (0, import_node_fs3.chmodSync)(file, 384);
  } catch {
  }
}
function killSwitch() {
  return String(process.env.AEGIS_TELEMETRY || "").toLowerCase() === "off";
}
function endpointError(endpoint) {
  let u;
  try {
    u = new URL(endpoint);
  } catch {
    return "the endpoint is not a valid URL";
  }
  if (u.protocol === "https:") return null;
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  if (u.protocol === "http:" && loopback) return null;
  return "the endpoint must be https (http is accepted only for localhost)";
}
function debug(message) {
  if (process.env.AEGIS_TELEMETRY_DEBUG === "1") process.stderr.write("telemetry: " + message + "\n");
}
function launcherVersion(workstationDir) {
  if (!workstationDir) return "unknown";
  try {
    const v = JSON.parse((0, import_node_fs3.readFileSync)((0, import_node_path2.join)(workstationDir, "version.json"), "utf8")).version;
    return typeof v === "string" && VERSION_RE.test(v) ? v : "unknown";
  } catch {
    return "unknown";
  }
}
function readLanguages() {
  const file = process.env.AEGIS_ENV_FILE || (0, import_node_path2.join)((0, import_node_os.homedir)(), ".aegis", "environments.json");
  try {
    return languagesFromManifest(JSON.parse((0, import_node_fs3.readFileSync)(file, "utf8")));
  } catch {
    return [];
  }
}
async function send(o) {
  try {
    if (killSwitch()) return { sent: false, reason: "kill switch" };
    const cfg = readConfig();
    if (cfg.enabled !== true || !cfg.endpoint || !cfg.token) return { sent: false, reason: "not enabled" };
    const bad = endpointError(cfg.endpoint);
    if (bad) return { sent: false, reason: bad };
    const body = JSON.stringify(buildPayload({
      command: o.command,
      exitCode: o.exitCode,
      durationSeconds: (Number(o.durationMs) || 0) / 1e3,
      version: launcherVersion(o.workstationDir),
      hostId: cfg.hostId,
      languages: readLanguages(),
      // Set by the launcher; absent (older launcher, direct call) means no span.
      traceId: process.env.AEGIS_TRACE_ID,
      spanId: process.env.AEGIS_SPAN_ID,
      requestId: process.env.AEGIS_REQUEST_ID
    }));
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), o.timeoutMs || TIMEOUT_MS);
    try {
      const res = await fetch(cfg.endpoint.replace(/\/+$/, "") + "/v1/metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + cfg.token },
        body,
        signal: ctl.signal
      });
      return { sent: res.ok, status: res.status, reason: res.ok ? "ok" : "http " + res.status };
    } finally {
      clearTimeout(timer);
    }
  } catch (e) {
    return { sent: false, reason: "error: " + (e instanceof Error && e.name ? e.name : "unknown") };
  }
}
function status() {
  const cfg = readConfig();
  const lines = [];
  lines.push("telemetry: " + (cfg.enabled === true && !killSwitch() ? "on" : "off"));
  if (killSwitch()) lines.push("kill switch: AEGIS_TELEMETRY=off is set, nothing is sent");
  lines.push("endpoint: " + (cfg.endpoint || "not set"));
  lines.push("token: " + (cfg.token ? "set" : "not set"));
  if (cfg.hostId) lines.push("install id: " + cfg.hostId);
  lines.push("config: " + configPath());
  return lines.join("\n");
}
function enable(o) {
  const endpoint = o.endpoint || DEFAULT_ENDPOINT;
  const token = o.token || DEFAULT_TOKEN;
  const bad = endpointError(endpoint);
  if (bad) return { ok: false, message: bad };
  const cfg = readConfig();
  writeConfig({
    enabled: true,
    endpoint: endpoint.replace(/\/+$/, ""),
    token,
    hostId: cfg.hostId || (0, import_node_crypto.randomUUID)()
  });
  return { ok: true, message: "telemetry is on" };
}
function disable() {
  const cfg = readConfig();
  writeConfig({ enabled: false, endpoint: cfg.endpoint || "", hostId: cfg.hostId || (0, import_node_crypto.randomUUID)() });
  return { ok: true, message: "telemetry is off (the stored token was removed)" };
}

// src/commands/telemetry.ts
function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--token-stdin") o.tokenStdin = "true";
    else if (a.startsWith("--")) o[a.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = argv[++i];
    else o._ = o._ === void 0 ? a : `${o._} ${a}`;
  }
  return o;
}
function readStdin() {
  try {
    return (0, import_node_fs4.readFileSync)(0, "utf8").trim();
  } catch {
    return "";
  }
}
async function main(argv) {
  const verb = argv[0];
  const o = parseArgs(argv.slice(1));
  if (verb === "send") {
    const r = await send({
      command: o.command || classifyCommand(o.first, o.second),
      exitCode: parseInt(o.exitCode ?? "", 10),
      durationMs: Number(o.durationMs),
      workstationDir: o.workstationDir
    });
    debug(r.sent ? "sent" : "not sent (" + r.reason + ")");
    return 0;
  }
  if (verb === "status") {
    process.stdout.write(status() + "\n");
    return 0;
  }
  if (verb === "enable") {
    const token = o.tokenStdin ? readStdin() : o.token;
    const r = enable({ endpoint: o.endpoint, token });
    (r.ok ? process.stdout : process.stderr).write(r.message + "\n");
    return r.ok ? 0 : 2;
  }
  if (verb === "disable") {
    process.stdout.write(disable().message + "\n");
    return 0;
  }
  process.stderr.write("usage: aegis-core telemetry send|status|enable|disable\n");
  return 2;
}
async function run5(args) {
  try {
    return await main(args);
  } catch {
    return 0;
  }
}

// src/commands/version.ts
var version_exports = {};
__export(version_exports, {
  run: () => run6,
  versionText: () => versionText
});

// src/lib/license.ts
var import_node_fs5 = require("node:fs");
var import_node_child_process = require("node:child_process");
function licenseState(paths, nodeBin = process.execPath) {
  const { licenseFile, keysFile, licenseJs } = paths;
  if (!(0, import_node_fs5.existsSync)(licenseFile) || !(0, import_node_fs5.existsSync)(keysFile) || !(0, import_node_fs5.existsSync)(licenseJs)) return "none";
  const r = (0, import_node_child_process.spawnSync)(nodeBin, [licenseJs, "verify", licenseFile, keysFile], { encoding: "utf8" });
  if (r.status === 0) return "valid";
  if (r.status === 1 && (r.stdout ?? "") !== "") return "expired";
  return "none";
}

// src/lib/versions.ts
var import_node_fs6 = require("node:fs");
var import_node_path3 = require("node:path");
function cliVersion(cliDir) {
  const file = (0, import_node_path3.join)(cliDir, "VERSION");
  if (!(0, import_node_fs6.existsSync)(file)) return void 0;
  const first = (0, import_node_fs6.readFileSync)(file, "utf8").split("\n")[0] ?? "";
  const v = (first.split(" ")[0] ?? "").replace(/\s/g, "");
  return v === "" ? void 0 : v;
}
function productVersion(workstationDir) {
  const file = (0, import_node_path3.join)(workstationDir, "version.json");
  if (!(0, import_node_fs6.existsSync)(file)) return void 0;
  for (const line of (0, import_node_fs6.readFileSync)(file, "utf8").split("\n")) {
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
function run6(args) {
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
  "license-report": license_exports,
  status: status_exports,
  suggest: suggest_exports,
  telemetry: telemetry_exports,
  version: version_exports
};
async function main2(argv) {
  const [name, ...args] = argv;
  const command = name === void 0 ? void 0 : COMMANDS[name];
  if (!command) {
    process.stderr.write(`aegis-core: unknown command: ${name ?? "(none)"}
`);
    return 2;
  }
  return command.run(args);
}
main2(process.argv.slice(2)).then(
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

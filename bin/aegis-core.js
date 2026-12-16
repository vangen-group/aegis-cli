// GENERATED from src/ by scripts/build-core.sh — do not edit. Source: src/interfaces/cli/main.ts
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

// src/interfaces/cli/main.ts
var main_exports = {};
__export(main_exports, {
  main: () => main2
});
module.exports = __toCommonJS(main_exports);

// src/interfaces/cli/commands/allow-list.ts
var allow_list_exports = {};
__export(allow_list_exports, {
  allowListText: () => allowListText,
  parseDetail: () => parseDetail,
  parseOrigins: () => parseOrigins,
  run: () => run
});
var import_node_fs = require("node:fs");

// src/interfaces/cli/ui.ts
var plain = (s) => s;
var PLAIN = { bold: plain, dim: plain, warn: plain, ok: plain };
var sgr = (code) => (s) => `\x1B[${code}m${s}\x1B[0m`;
var COLOR = { bold: sgr("1"), dim: sgr("2"), warn: sgr("33"), ok: sgr("32") };
function styleFor(stream = process.stdout, env = process.env) {
  return stream.isTTY && env.NO_COLOR === void 0 ? COLOR : PLAIN;
}
function width(s) {
  return s.replace(/\u001b\[[0-9;]*m/g, "").length;
}
var pad = (s, w) => s + " ".repeat(Math.max(0, w - width(s)));
function title(text, summary, st, cols = 72) {
  const gap = Math.max(2, cols - width(text) - width(summary));
  return st.bold(text) + " ".repeat(gap) + st.dim(summary);
}
function section(name, st, note) {
  return st.bold(name.toUpperCase()) + (note ? "  " + st.dim(note) : "");
}
function table(header, rows, st, indent = "  ") {
  const all = [header, ...rows];
  const n = header.length;
  const w = Array.from({ length: n }, (_, i) => Math.max(...all.map((r) => width(r[i] ?? ""))));
  const line = (r) => indent + r.map((c, i) => i === n - 1 ? c : pad(c, w[i])).join("  ").replace(/\s+$/, "");
  return [st.dim(line(header)), ...rows.map(line)].join("\n");
}
function hints(pairs, st) {
  const w = Math.max(...pairs.map(([c]) => c.length));
  return pairs.map(([c, d]) => st.dim("→ ") + c + (d ? " ".repeat(w - c.length + 3) + st.dim(d) : "")).join("\n");
}
function count(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
function tildify(path, home) {
  if (!home) return path;
  for (const h of [home, home.replace(/\\/g, "/")]) {
    if (path === h) return "~";
    if (path.startsWith(h + "/") || path.startsWith(h + "\\")) return "~" + path.slice(h.length).replace(/\\/g, "/");
  }
  return path;
}
function parseFlags(cmd, args) {
  const o = {};
  for (let i = 0; i < args.length; i += 2) {
    const k = args[i];
    const v = args[i + 1];
    if (!k?.startsWith("--") || v === void 0) {
      process.stderr.write(`aegis-core ${cmd}: bad argument: ${k ?? ""}
`);
      return void 0;
    }
    o[k.slice(2)] = v;
  }
  return o;
}

// src/interfaces/cli/commands/allow-list.ts
function parseDetail(detail) {
  const out = [];
  for (const line of detail.split("\n")) {
    const [raw, state, reason = "", , expires = ""] = line.split("	");
    if (!raw || !state) continue;
    const kind = raw.endsWith(" [db]") ? "db" : raw.endsWith(" [ssh]") ? "ssh" : "domain";
    out.push({ label: kind === "domain" ? raw : raw.slice(0, raw.lastIndexOf(" ")), kind, state, reason, expires });
  }
  return out;
}
function parseOrigins(origins) {
  const template = /* @__PURE__ */ new Map();
  let effective = 0;
  for (const line of origins.split("\n")) {
    const [domain, origin] = line.split("	");
    if (!domain || !origin) continue;
    effective++;
    if (origin === "own") continue;
    template.set(origin, [...template.get(origin) ?? [], domain]);
  }
  return { template, effective };
}
var date = (iso) => iso ? iso.slice(0, 10) : "-";
function stateCell(state, st) {
  if (state === "active") return st.ok("active");
  return st.warn(state.startsWith("ignored") ? "ignored" : state);
}
function wrap(items, lead, cols) {
  const lines = [];
  let cur = "";
  for (const it of items) {
    const next = cur === "" ? it : `${cur}, ${it}`;
    if (cur !== "" && lead.length + next.length > cols) {
      lines.push(`${cur},`);
      cur = it;
    } else cur = next;
  }
  if (cur !== "") lines.push(cur);
  return lines.map((l, i) => (i === 0 ? lead : " ".repeat(lead.length)) + l);
}
function allowListText(entries, origins, customFile, st) {
  const domains = entries.filter((e) => e.kind === "domain" && !e.state.startsWith("ignored"));
  const dbs = entries.filter((e) => e.kind === "db");
  const sshs = entries.filter((e) => e.kind === "ssh");
  const legacy = entries.filter((e) => e.state.startsWith("ignored"));
  const fixedCount = [...origins.template.values()].reduce((n, d) => n + d.length, 0);
  const out = [
    title("Egress allowlist", `${count(origins.effective, "domain")} allowed · ${domains.length} yours · ${count(dbs.length, "database")}`, st),
    "",
    section("Your domains", st)
  ];
  if (domains.length === 0) out.push("  (none)");
  else out.push(table(["DOMAIN", "STATE", "EXPIRES", "REASON"], domains.map((e) => [e.label, stateCell(e.state, st), date(e.expires), e.reason || "-"]), st));
  out.push("");
  if (dbs.length > 0) {
    out.push(section("Databases", st, "reached through dbports"));
    out.push(table(["HOST", "PORT", "STATE", "REASON"], dbs.map((e) => {
      const i = e.label.lastIndexOf(":");
      return [i > 0 ? e.label.slice(0, i) : e.label, i > 0 ? e.label.slice(i + 1) : "-", stateCell(e.state, st), e.reason || "-"];
    }), st), "");
  }
  if (sshs.length > 0) {
    out.push(section("SSH servers", st));
    out.push(table(["SERVER", "STATE"], sshs.map((e) => [e.label, stateCell(e.state, st)]), st), "");
  }
  if (legacy.length > 0) {
    out.push(section("Ignored", st, "legacy port entries, never opened"));
    out.push(...legacy.map((e) => `  ${e.label}`), "");
    out.push(hints([["aegis allow migrate", "turn database ports into dbports entries"]], st), "");
  }
  out.push(section("From the template", st, `${fixedCount}, by origin`));
  const groups = [...origins.template.entries()].sort(([a], [b]) => a === "fixed" ? -1 : b === "fixed" ? 1 : a.localeCompare(b));
  const w = Math.max(0, ...groups.map(([g]) => g.length));
  for (const [group, list] of groups) out.push(...wrap(list.sort(), `  ${group.padEnd(w)}  `, 76));
  if (groups.length === 0) out.push("  (none)");
  out.push("");
  out.push(hints([
    ["aegis allow add <domain> [--reason <why>]", "allow a domain"],
    ["aegis allow add db <host> --port <n>", "reach a database"],
    ["aegis allow rm <domain>", "remove one of yours"]
  ], st));
  out.push(st.dim(`  your entries live in ${customFile}`), "");
  return out.join("\n");
}
var read = (f) => f && (0, import_node_fs.existsSync)(f) ? (0, import_node_fs.readFileSync)(f, "utf8") : "";
function run(args) {
  const o = parseFlags("allow-list", args);
  if (!o) return 2;
  process.stdout.write(allowListText(
    parseDetail(read(o.detail)),
    parseOrigins(read(o.origins)),
    tildify(o["custom-file"] ?? "", o.home ?? ""),
    styleFor()
  ));
  return 0;
}

// src/interfaces/cli/commands/canonical.ts
var canonical_exports = {};
__export(canonical_exports, {
  run: () => run2
});

// src/domain/commands.ts
var ALIASES = [
  { from: ["add", "environment"], to: ["env", "add"] },
  { from: ["remove", "environment"], to: ["env", "rm"] },
  { from: ["add", "tool"], to: ["tool", "add"] },
  { from: ["remove", "tool"], to: ["tool", "rm"] },
  { from: ["allow", "remove"], to: ["allow", "rm"] },
  { from: ["secret", "put"], to: ["secret", "add"] },
  { from: ["ssh", "new"], to: ["ssh", "add"] },
  { from: ["profile", "clear"], to: ["profile", "rm"] },
  { from: ["connect"], to: ["net", "connect"] },
  { from: ["disconnect"], to: ["net", "disconnect"] }
];
function canonicalize(argv) {
  for (const a of ALIASES) {
    if (a.from.every((w, i) => argv[i] === w)) {
      return {
        argv: [...a.to, ...argv.slice(a.from.length)],
        renamed: { from: `aegis ${a.from.join(" ")}`, to: `aegis ${a.to.join(" ")}` }
      };
    }
  }
  return { argv: [...argv] };
}

// src/interfaces/cli/commands/canonical.ts
function run2(args) {
  const c = canonicalize(args);
  if (c.renamed) {
    process.stderr.write(`aegis: '${c.renamed.from}' is now '${c.renamed.to}' (the old name still works for now).
`);
  }
  process.stdout.write(c.argv.map((a) => `${a}\0`).join(""));
  return 0;
}

// src/interfaces/cli/commands/help.ts
var help_exports = {};
__export(help_exports, {
  CLIENT: () => CLIENT,
  EXPIRED_APPENDIX: () => EXPIRED_APPENDIX,
  UNLICENSED: () => UNLICENSED,
  helpText: () => helpText,
  run: () => run3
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
  aegis secret add <name> --from <host-file>|--stdin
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
  aegis net connect [network]      Join an internal network
  aegis net disconnect [network]   Leave it
  aegis env list [--remote <lang>] Languages, versions and tools (or versions to add)
  aegis env add <lang> [version...]
                                   Add a language: java, dotnet, node, go, python, cpp
  aegis env rm <lang> [version]    Remove a language or one of its versions
  aegis tool add <name>            Add an opt-in CLI: gh, az, railway, chromium, browser
  aegis tool rm <name>             Take it out of the image again
  aegis profile use <path|name>    Store and apply the OpenCode provider profile
  aegis profile show|rm            Show the stored profile, or remove it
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
function run3(args) {
  process.stdout.write(helpText(args[0] ?? "none"));
  return 0;
}

// src/interfaces/cli/commands/license-report.ts
var license_report_exports = {};
__export(license_report_exports, {
  maskReport: () => maskReport,
  run: () => run4
});
var import_node_fs2 = require("node:fs");

// src/domain/mask.ts
function maskId(id) {
  const v = id.trim();
  if (v.length <= 8) return "****";
  const sep = v.indexOf("_");
  const prefix = sep > 0 && sep <= 6 ? v.slice(0, sep + 1) : "";
  return `${prefix}****${v.slice(-4)}`;
}

// src/interfaces/cli/commands/license-report.ts
var MASKED_FIELDS = ["license_id:", "activation:"];
function maskReport(report, showId = false) {
  if (showId) return report;
  return report.split("\n").map((line) => {
    const field2 = MASKED_FIELDS.find((f) => line.startsWith(f));
    if (!field2) return line;
    const value = line.slice(field2.length);
    const pad2 = value.length - value.trimStart().length;
    return field2 + " ".repeat(pad2) + maskId(value.trim());
  }).join("\n");
}
function run4(args) {
  const showId = args.includes("--show-id");
  let input = "";
  try {
    input = (0, import_node_fs2.readFileSync)(0, "utf8");
  } catch {
  }
  process.stdout.write(maskReport(input, showId));
  return 0;
}

// src/interfaces/cli/commands/status.ts
var status_exports = {};
__export(status_exports, {
  run: () => run5,
  serviceRows: () => serviceRows,
  statusText: () => statusText,
  tildify: () => tildify2,
  volumeSizes: () => volumeSizes
});
var import_node_fs3 = require("node:fs");
var import_node_path = require("node:path");
var tildify2 = tildify;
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
function volumeSizes(du) {
  const names = { "/data/code": "code", "/engram": "engram" };
  const out = [];
  for (const line of du.split("\n")) {
    const [size, path] = line.trim().split(/\s+/);
    const name = path === void 0 ? void 0 : names[path];
    if (size && name) out.push(`${name}	${size}`);
  }
  return out;
}
function statusText(input, st = styleFor({ isTTY: false })) {
  const rows = serviceRows(input.composePs, input.stats);
  const running = rows.filter((r) => r.state === "running").length;
  const out = [
    title("Aegis workstation", rows.length === 0 ? "not running" : `${running} of ${count(rows.length, "service")} running`, st),
    st.dim(`  configuration ${tildify2(input.configDir, input.home)} (${input.configSource})`),
    "",
    section("Services", st)
  ];
  if (rows.length === 0) out.push("  No containers running for this stack.", "", hints([["aegis up", "start the workstation"]], st));
  else out.push(table(
    ["SERVICE", "STATE", "HEALTH", "CPU", "MEMORY"],
    rows.map((r) => [
      r.service,
      r.state === "running" ? st.ok(r.state) : st.warn(r.state),
      r.health === "healthy" ? st.ok(r.health) : r.health === "unhealthy" ? st.warn(r.health) : r.health,
      r.cpu,
      r.memory
    ]),
    st
  ));
  out.push("", section("Volumes", st));
  const sizes = volumeSizes(input.du).map((l) => l.split("	"));
  out.push(sizes.length === 0 ? "  Could not read volume sizes." : table(["VOLUME", "SIZE"], sizes, st));
  out.push("", section("Last backup", st));
  if (input.backupMarker === void 0) {
    out.push("  None recorded yet.", "", hints([["aegis backup", "back up code and Engram"]], st));
  } else {
    const [ts, name] = input.backupMarker.split("\n");
    out.push(table(["WHEN", "ARCHIVE"], [[ts?.trim() || "unknown", name?.trim() ? (0, import_node_path.basename)(name.trim()) : "unknown"]], st));
  }
  return out.join("\n") + "\n";
}
var read2 = (file) => file && (0, import_node_fs3.existsSync)(file) ? (0, import_node_fs3.readFileSync)(file, "utf8") : "";
function run5(args) {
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
    composePs: read2(o.ps),
    stats: read2(o.stats),
    du: read2(o.du),
    backupMarker: marker && (0, import_node_fs3.existsSync)(marker) ? (0, import_node_fs3.readFileSync)(marker, "utf8") : void 0
  }, styleFor()));
  return 0;
}

// src/interfaces/cli/commands/secret-list.ts
var secret_list_exports = {};
__export(secret_list_exports, {
  parseVault: () => parseVault,
  run: () => run6,
  secretListText: () => secretListText
});
var import_node_fs4 = require("node:fs");
var META = ["host", "hostname", "user", "port", "known_hosts", "pub", "tmp-at-rest"];
var LEGACY_KINDS = /* @__PURE__ */ new Set(["legacy-ssh", "legacy-servers", "legacy-envs"]);
function parseVault(listing) {
  const secrets = /* @__PURE__ */ new Map();
  const extras = [];
  const data = [];
  for (const line of listing.split("\n")) {
    const [kind, state, rel] = line.split("	");
    if (!kind || !state || !rel) continue;
    if (kind === "data") {
      data.push(rel);
      continue;
    }
    const name = rel.replace(/^keys\//, "");
    const meta = META.find((m) => name.endsWith(`.${m}`));
    if (meta) {
      extras.push([name.slice(0, -(meta.length + 1)), meta]);
      continue;
    }
    secrets.set(name, { name, kind, sealed: state === "sealed", extras: [] });
  }
  for (const [base, meta] of extras) secrets.get(base)?.extras.push(meta);
  const list = [...secrets.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { secrets: list, data: data.sort(), legacy: list.some((s) => LEGACY_KINDS.has(s.kind)) };
}
function secretListText(v, vault, st) {
  const clear = v.secrets.filter((s) => !s.sealed);
  const summary = v.secrets.length === 0 ? "empty" : `${count(v.secrets.length, "secret")} · ${clear.length === 0 ? "all sealed" : `${clear.length} not sealed`}`;
  const out = [title(`Vault ${vault}`, summary, st), st.dim("  read-only view: names and state only, never values"), ""];
  out.push(section("Secrets", st, "keys/"));
  if (v.secrets.length === 0) {
    out.push("  (empty)", "", hints([["aegis secret add <name>", "seal a token"], ["aegis ssh add <name> --host <host>", "create an SSH key"]], st), "");
  } else {
    out.push(table(
      ["NAME", "KIND", "AT REST", "DETAILS"],
      v.secrets.map((s) => [s.name, s.kind, s.sealed ? st.ok("sealed") : st.warn("clear"), s.extras.sort().join(", ") || "-"]),
      st
    ), "");
    if (clear.length > 0) out.push(st.warn(`  ${count(clear.length, "secret")} stored without encryption (written before sealing existed).`), "");
  }
  if (v.legacy) out.push(st.dim("  legacy-* = stored before kinds existed; keeps working as is (new secrets are stored kinded)."), "");
  out.push(section("Data", st, "data/ (not secret)"));
  out.push(...v.data.length === 0 ? ["  (empty)"] : v.data.map((d) => `  ${d}/`), "");
  const next = [];
  next.push(["aegis secret add <name>", "seal a new secret"], ["aegis secret rm <name>", "delete one"]);
  out.push(hints(next, st), "");
  return out.join("\n");
}
function run6(args) {
  const o = parseFlags("secret-list", args);
  if (!o) return 2;
  const listing = o.listing && (0, import_node_fs4.existsSync)(o.listing) ? (0, import_node_fs4.readFileSync)(o.listing, "utf8") : "";
  process.stdout.write(secretListText(parseVault(listing), o.vault ?? "vault", styleFor()));
  return 0;
}

// src/interfaces/cli/commands/ssh-list.ts
var ssh_list_exports = {};
__export(ssh_list_exports, {
  run: () => run7,
  sshKeys: () => sshKeys,
  sshListText: () => sshListText
});
var import_node_fs5 = require("node:fs");
var KINDS = { "git-ssh": "git", server: "server", ssh: "legacy", servers: "legacy" };
function sshKeys(keys, servers) {
  const where = /* @__PURE__ */ new Map();
  for (const line of servers.split("\n")) {
    const [host, port, name] = line.split("	");
    if (host && port && name) where.set(name, `${host}:${port}`);
  }
  return keys.split("\n").map((k) => k.trim()).filter((k) => k !== "").map((name) => ({ name, kind: KINDS[name.split("/")[0] ?? ""] ?? "other", server: where.get(name) }));
}
function sshListText(keys, st) {
  if (keys.length === 0) {
    return [
      title("SSH keys", "none yet", st),
      "",
      "  No SSH keys in the vault.",
      "",
      hints([
        ["aegis ssh add <name> --host <host> [--port <p>]", "create a key for a server"],
        ["aegis ssh import <name> --from <key> --host <host>", "bring an existing key"]
      ], st),
      ""
    ].join("\n");
  }
  const open = keys.filter((k) => k.server !== void 0).length;
  const rows = keys.map((k) => [k.name, k.kind, k.server ?? st.warn("not set")]);
  const out = [
    title("SSH keys", `${count(keys.length, "key")} · ${open} with a server`, st),
    "",
    section("Keys", st, "keys/git-ssh, keys/server"),
    table(["KEY", "KIND", "SERVER"], rows, st),
    ""
  ];
  if (keys.some((k) => k.kind === "legacy")) out.splice(out.length - 1, 0, st.dim("  legacy = a key stored before kinds existed; it keeps working as is."));
  const unset = keys.filter((k) => k.server === void 0);
  const next = [];
  if (unset.length > 0) next.push([`aegis ssh set ${unset[0].name} --host <host> [--port <p>]`, "open a server for that key"]);
  next.push(["aegis shell --secret <key>", "use a key for one session"]);
  out.push(hints(next, st), "");
  return out.join("\n");
}
var read3 = (f) => f && (0, import_node_fs5.existsSync)(f) ? (0, import_node_fs5.readFileSync)(f, "utf8") : "";
function run7(args) {
  const o = parseFlags("ssh-list", args);
  if (!o) return 2;
  process.stdout.write(sshListText(sshKeys(read3(o.keys), read3(o.servers)), styleFor()));
  return 0;
}

// src/interfaces/cli/commands/suggest.ts
var suggest_exports = {};
__export(suggest_exports, {
  TOP_LEVEL_COMMANDS: () => TOP_LEVEL_COMMANDS,
  run: () => run8,
  suggestCommand: () => suggestCommand
});

// src/domain/edit-distance.ts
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

// src/interfaces/cli/commands/suggest.ts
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
  "tool",
  "net",
  "allow",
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
function run8(args) {
  const guess = suggestCommand(args[0] ?? "");
  if (guess) process.stdout.write(`${guess}
`);
  return 0;
}

// src/interfaces/cli/commands/telemetry.ts
var telemetry_exports = {};
__export(telemetry_exports, {
  run: () => run9
});
var import_node_fs7 = require("node:fs");

// src/infrastructure/telemetry.ts
var import_node_fs6 = require("node:fs");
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
  // `aegis <noun> <verb>` (src/domain/commands.ts): the launcher normalizes old
  // spellings BEFORE telemetry, so only canonical names are ever counted.
  env: ["list", "add", "rm", "rebuild"],
  tool: ["list", "add", "rm"],
  secret: ["list", "show", "add", "rm"],
  ssh: ["list", "show", "add", "import", "set", "rm"],
  allow: ["list", "add", "rm", "reload", "denied", "test"],
  net: ["connect", "disconnect"],
  // `build windows|clean` was removed from the CLI (2026-12); the names stay
  // in the vocabulary so the collector's series do not change shape.
  build: ["windows", "clean"]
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
    const c = JSON.parse((0, import_node_fs6.readFileSync)(configPath(), "utf8"));
    return c && typeof c === "object" ? c : {};
  } catch {
    return {};
  }
}
function writeConfig(config) {
  const file = configPath();
  (0, import_node_fs6.mkdirSync)((0, import_node_path2.dirname)(file), { recursive: true });
  (0, import_node_fs6.writeFileSync)(file, JSON.stringify(config, null, 2) + "\n", { mode: 384 });
  try {
    (0, import_node_fs6.chmodSync)(file, 384);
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
    const v = JSON.parse((0, import_node_fs6.readFileSync)((0, import_node_path2.join)(workstationDir, "version.json"), "utf8")).version;
    return typeof v === "string" && VERSION_RE.test(v) ? v : "unknown";
  } catch {
    return "unknown";
  }
}
function readLanguages() {
  const file = process.env.AEGIS_ENV_FILE || (0, import_node_path2.join)((0, import_node_os.homedir)(), ".aegis", "environments.json");
  try {
    return languagesFromManifest(JSON.parse((0, import_node_fs6.readFileSync)(file, "utf8")));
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

// src/interfaces/cli/commands/telemetry.ts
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
    return (0, import_node_fs7.readFileSync)(0, "utf8").trim();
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
async function run9(args) {
  try {
    return await main(args);
  } catch {
    return 0;
  }
}

// src/interfaces/cli/commands/version.ts
var version_exports = {};
__export(version_exports, {
  run: () => run10,
  versionText: () => versionText
});

// src/infrastructure/license.ts
var import_node_fs8 = require("node:fs");
var import_node_child_process = require("node:child_process");
function licenseState(paths, nodeBin = process.execPath) {
  const { licenseFile, keysFile, licenseJs } = paths;
  if (!(0, import_node_fs8.existsSync)(licenseFile) || !(0, import_node_fs8.existsSync)(keysFile) || !(0, import_node_fs8.existsSync)(licenseJs)) return "none";
  const r = (0, import_node_child_process.spawnSync)(nodeBin, [licenseJs, "verify", licenseFile, keysFile], { encoding: "utf8" });
  if (r.status === 0) return "valid";
  if (r.status === 1 && (r.stdout ?? "") !== "") return "expired";
  return "none";
}

// src/infrastructure/versions.ts
var import_node_fs9 = require("node:fs");
var import_node_path3 = require("node:path");
function cliVersion(cliDir) {
  const file = (0, import_node_path3.join)(cliDir, "VERSION");
  if (!(0, import_node_fs9.existsSync)(file)) return void 0;
  const first = (0, import_node_fs9.readFileSync)(file, "utf8").split("\n")[0] ?? "";
  const v = (first.split(" ")[0] ?? "").replace(/\s/g, "");
  return v === "" ? void 0 : v;
}
function productVersion(workstationDir) {
  const file = (0, import_node_path3.join)(workstationDir, "version.json");
  if (!(0, import_node_fs9.existsSync)(file)) return void 0;
  for (const line of (0, import_node_fs9.readFileSync)(file, "utf8").split("\n")) {
    const m = /"version"\s*:\s*"([0-9][0-9A-Za-z.+-]*)"/.exec(line);
    if (m) return m[1];
  }
  return void 0;
}

// src/interfaces/cli/commands/version.ts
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
function run10(args) {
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

// src/interfaces/cli/main.ts
var COMMANDS = {
  canonical: canonical_exports,
  "allow-list": allow_list_exports,
  "secret-list": secret_list_exports,
  "ssh-list": ssh_list_exports,
  help: help_exports,
  "license-report": license_report_exports,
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

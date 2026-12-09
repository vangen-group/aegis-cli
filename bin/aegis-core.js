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

// src/commands/suggest.ts
var suggest_exports = {};
__export(suggest_exports, {
  TOP_LEVEL_COMMANDS: () => TOP_LEVEL_COMMANDS,
  run: () => run,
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
function run(args) {
  const guess = suggestCommand(args[0] ?? "");
  if (guess) process.stdout.write(`${guess}
`);
  return 0;
}

// src/main.ts
var COMMANDS = {
  suggest: suggest_exports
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

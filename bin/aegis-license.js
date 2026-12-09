#!/usr/bin/env node
// GENERATED from src/ by scripts/build-core.sh — do not edit. Source: src/interfaces/scripts/license.ts
"use strict";

// src/interfaces/scripts/license.ts
var import_node_fs2 = require("node:fs");

// src/domain/license-claims.ts
var PREFIX = "AEGIS1";
var SEGMENT_COUNT = 3;
var DAY_MS = 24 * 60 * 60 * 1e3;
var HOUR_MS = 60 * 60 * 1e3;
function payloadProblem(payload) {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return "the payload is not a JSON object";
  }
  if (typeof payload.v !== "number") return 'the payload is missing "v"';
  if (typeof payload.kid !== "string" || payload.kid === "") return 'the payload is missing "kid"';
  if (typeof payload.license_id !== "string" || payload.license_id === "") return 'the payload is missing "license_id"';
  if (typeof payload.customer !== "string" || payload.customer === "") return 'the payload is missing "customer"';
  if (typeof payload.seats !== "number") return 'the payload is missing "seats"';
  if (!Array.isArray(payload.features) || payload.features.some((f) => typeof f !== "string")) {
    return 'the payload has an invalid "features" list';
  }
  if (typeof payload.issued_at !== "string" || Number.isNaN(Date.parse(payload.issued_at))) {
    return 'the payload has an invalid "issued_at"';
  }
  if (typeof payload.expires_at !== "string" || Number.isNaN(Date.parse(payload.expires_at))) {
    return 'the payload has an invalid "expires_at"';
  }
  if (payload.activation_id !== void 0 && typeof payload.activation_id !== "string") {
    return 'the payload has an invalid "activation_id"';
  }
  return null;
}
function describeRemaining(expiresAt, now) {
  const diff = expiresAt - now;
  if (diff >= 0) {
    const days2 = Math.floor(diff / DAY_MS);
    if (days2 >= 1) return "in " + days2 + (days2 === 1 ? " day" : " days");
    const hours2 = Math.floor(diff / HOUR_MS);
    return hours2 >= 1 ? "in " + hours2 + (hours2 === 1 ? " hour" : " hours") : "in less than an hour";
  }
  const ago = now - expiresAt;
  const days = Math.floor(ago / DAY_MS);
  if (days >= 1) return "expired " + days + (days === 1 ? " day" : " days") + " ago";
  const hours = Math.floor(ago / HOUR_MS);
  return hours >= 1 ? "expired " + hours + (hours === 1 ? " hour" : " hours") + " ago" : "expired less than an hour ago";
}
function licenseReport(payload, status, now) {
  const lines = [
    "status:      " + status,
    "license_id:  " + payload.license_id,
    "customer:    " + payload.customer,
    "seats:       " + payload.seats,
    "features:    " + (payload.features.length ? payload.features.join(", ") : "(none)"),
    "key_id:      " + payload.kid,
    "issued_at:   " + payload.issued_at,
    "expires_at:  " + payload.expires_at,
    "expires_in:  " + describeRemaining(Date.parse(payload.expires_at), now)
  ];
  if (payload.activation_id) {
    lines.splice(6, 0, "activation:  " + payload.activation_id);
  }
  return lines.join("\n") + "\n";
}

// src/application/verify-license.ts
var VerifyLicense = class {
  verifier;
  clock;
  constructor(verifier, clock) {
    this.verifier = verifier;
    this.clock = clock;
  }
  execute(token) {
    const segments = token.split(".");
    if (segments.length !== SEGMENT_COUNT || segments[0] !== PREFIX) {
      return { ok: false, reason: "expected " + SEGMENT_COUNT + " segments starting with " + PREFIX };
    }
    const signedPayload = segments[1];
    let payload;
    try {
      payload = JSON.parse(this.verifier.decodeSegment(signedPayload));
    } catch {
      return { ok: false, reason: "the payload is not valid JSON" };
    }
    const problem = payloadProblem(payload);
    if (problem) {
      return { ok: false, reason: "malformed payload: " + problem };
    }
    const claims = payload;
    const check = this.verifier.verify(claims.kid, signedPayload, segments[2]);
    if (check === "unknown-kid") {
      return { ok: false, reason: "no trusted public key for key id '" + claims.kid + "'" };
    }
    if (check === "unusable-key") {
      return { ok: false, reason: "the trusted public key for key id '" + claims.kid + "' is not usable" };
    }
    if (check !== "valid") {
      return { ok: false, reason: "the signature does not match the payload" };
    }
    if (this.clock.now() > Date.parse(claims.expires_at)) {
      return { ok: false, expired: true, payload: claims, reason: "the license expired on " + claims.expires_at };
    }
    return { ok: true, payload: claims };
  }
};

// src/infrastructure/license-ed25519.ts
var import_node_fs = require("node:fs");
var import_node_crypto = require("node:crypto");
var ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
function fromBase64Url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64");
}
var KeySetError = class extends Error {
};
function loadKeys(file) {
  let text;
  try {
    text = (0, import_node_fs.readFileSync)(file, "utf8");
  } catch (e) {
    throw new KeySetError("cannot read the key set: " + file + ": " + e.message);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new KeySetError("malformed key set JSON: " + file + ": " + e.message);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data) || typeof data.keys !== "object" || data.keys === null || Array.isArray(data.keys)) {
    throw new KeySetError('malformed key set (expected {"keys":{"<kid>":"<base64url public key>"}}): ' + file);
  }
  const keys = /* @__PURE__ */ new Map();
  for (const [kid, value] of Object.entries(data.keys)) {
    if (typeof value !== "string") {
      throw new KeySetError('key set entry "' + kid + '" must be a base64url string');
    }
    const bytes = fromBase64Url(value);
    if (bytes.length !== 32) {
      throw new KeySetError('key set entry "' + kid + '" must be a 32-byte Ed25519 public key (got ' + bytes.length + " bytes)");
    }
    keys.set(kid, bytes);
  }
  return keys;
}
var Ed25519SignatureVerifier = class {
  keys;
  constructor(keys) {
    this.keys = keys;
  }
  decodeSegment(segment) {
    return fromBase64Url(segment).toString("utf8");
  }
  verify(kid, signedText, signature) {
    const publicKeyBytes = this.keys.get(kid);
    if (!publicKeyBytes) return "unknown-kid";
    let publicKey;
    try {
      publicKey = (0, import_node_crypto.createPublicKey)({
        key: Buffer.concat([ED25519_SPKI_PREFIX, publicKeyBytes]),
        format: "der",
        type: "spki"
      });
    } catch {
      return "unusable-key";
    }
    let verified = false;
    try {
      verified = (0, import_node_crypto.verify)(null, Buffer.from(signedText, "utf8"), publicKey, fromBase64Url(signature));
    } catch {
      verified = false;
    }
    return verified ? "valid" : "mismatch";
  }
};
var SystemClock = class {
  now() {
    return Date.now();
  }
};

// src/interfaces/scripts/license.ts
function die(msg) {
  process.stderr.write("aegis-license: " + msg + "\n");
  process.exit(1);
}
function usage() {
  process.stderr.write("usage: node aegis-license.js verify <license-file> <keys-file>\n");
  process.exit(2);
}
function main() {
  const argv = process.argv.slice(2);
  if (argv[0] !== "verify") usage();
  const licenseFile = argv[1];
  const keysFile = argv[2];
  if (!licenseFile || !keysFile) usage();
  let keys;
  try {
    keys = loadKeys(keysFile);
  } catch (e) {
    if (e instanceof KeySetError) die(e.message);
    throw e;
  }
  let token = "";
  try {
    token = (0, import_node_fs2.readFileSync)(licenseFile, "utf8").trim();
  } catch (e) {
    die("cannot read the license file: " + licenseFile + ": " + e.message);
  }
  if (!token) {
    die("the license file is empty: " + licenseFile);
  }
  const clock = new SystemClock();
  const result = new VerifyLicense(new Ed25519SignatureVerifier(keys), clock).execute(token);
  if (!result.ok && result.expired) {
    process.stdout.write(licenseReport(result.payload, "expired", clock.now()));
    process.stderr.write("aegis-license: " + result.reason + "\n");
    process.exit(1);
  }
  if (!result.ok) {
    process.stderr.write("aegis-license: " + result.reason + "\n");
    process.exit(1);
  }
  process.stdout.write(licenseReport(result.payload, "valid", clock.now()));
  process.exit(0);
}
main();

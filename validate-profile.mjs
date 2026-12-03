// validate-profile.mjs — checks ucp-agent-profile.json structurally and
// verifies every spec/schema URL it declares answers 2xx.
// Plain Node, no dependencies. Run: node validate-profile.mjs
import { readFileSync } from "node:fs";

const PROFILE = new URL("./ucp-agent-profile.json", import.meta.url);
const profile = JSON.parse(readFileSync(PROFILE, "utf8"));

const failures = [];
const urls = new Set();
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
};

function collect(entity, name) {
  for (const [field, value] of Object.entries(entity)) {
    if (field === "spec" || field === "schema") {
      check(
        typeof value === "string" && value.startsWith("https://"),
        `${name}: ${field} must be an https URL, got ${JSON.stringify(value)}`
      );
      if (typeof value === "string") urls.add(value);
    }
  }
}

check(
  typeof profile.ucp?.version === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(profile.ucp.version),
  "ucp.version must be a YYYY-MM-DD date"
);

for (const [name, entries] of Object.entries(profile.ucp?.services ?? {})) {
  check(Array.isArray(entries) && entries.length > 0, `services.${name}: empty`);
  for (const e of entries) {
    check(typeof e.version === "string", `services.${name}: missing version`);
    check(typeof e.spec === "string", `services.${name}: missing spec`);
    check(typeof e.transport === "string", `services.${name}: missing transport`);
    // The spec requires schema for REST, MCP and embedded bindings.
    if (["rest", "mcp", "embedded"].includes(e.transport)) {
      check(typeof e.schema === "string", `services.${name}: ${e.transport} binding missing schema`);
    }
    collect(e, `services.${name}@${e.version}`);
  }
}

for (const [name, entries] of Object.entries(profile.ucp?.capabilities ?? {})) {
  check(Array.isArray(entries) && entries.length > 0, `capabilities.${name}: empty`);
  for (const e of entries) {
    check(typeof e.version === "string", `capabilities.${name}: missing version`);
    check(typeof e.spec === "string", `capabilities.${name}: missing spec`);
    check(typeof e.schema === "string", `capabilities.${name}: missing schema`);
    collect(e, `capabilities.${name}@${e.version}`);
  }
}

for (const [name, entries] of Object.entries(profile.ucp?.payment_handlers ?? {})) {
  for (const e of entries) {
    check(typeof e.version === "string", `payment_handlers.${name}: missing version`);
    check(typeof e.spec === "string", `payment_handlers.${name}: missing spec`);
    collect(e, `payment_handlers.${name}@${e.version}`);
  }
}

check(
  Array.isArray(profile.signing_keys) && profile.signing_keys.length > 0,
  "signing_keys must list at least one key"
);
for (const k of profile.signing_keys ?? []) {
  check(typeof k.kid === "string", "signing key missing kid");
  check(k.alg === "ES256" && k.crv === "P-256", `signing key ${k.kid}: expected ES256/P-256`);
  check(typeof k.x === "string" && typeof k.y === "string", `signing key ${k.kid}: missing x/y`);
}

// URL liveness: every declared spec/schema URL must answer 2xx.
// Spec URLs are documentation, so redirects are followed (and reported).
// Schema URLs must not redirect: the spec forbids platforms from following
// a 3xx when fetching a schema, so a redirecting schema is a failure.
for (const url of [...urls].sort()) {
  const isSchema = url.endsWith(".json");
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: isSchema ? "error" : "follow",
    });
    if (!res.ok) failures.push(`${url}: HTTP ${res.status}`);
    else if (res.url !== url) console.log(`ok ${res.status} ${url} -> ${res.url}`);
    else console.log(`ok ${res.status} ${url}`);
    await res.arrayBuffer().catch(() => {});
  } catch (err) {
    failures.push(`${url}: ${err.message}`);
  }
}

if (failures.length > 0) {
  console.error(`\n${failures.length} failure(s):`);
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log(`\nProfile valid: ${urls.size} URLs checked, all 2xx.`);

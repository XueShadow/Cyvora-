const requiredVariables = [
  "ADMIN_ORIGIN",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_SESSION_SECRET",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "TRUSTED_PROXY_HOPS",
];
const missing = requiredVariables.filter((name) => !process.env[name]?.trim());
const invalid = [];

function isHttpsUrl(value, { originOnly = false } = {}) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      url.hostname.length > 0 &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      (!originOnly || (url.pathname === "/" && url.origin === value.replace(/\/+$/, "")));
  } catch {
    return false;
  }
}

const adminOrigin = process.env.ADMIN_ORIGIN?.trim();
if (adminOrigin && !isHttpsUrl(adminOrigin, { originOnly: true })) {
  invalid.push("ADMIN_ORIGIN must be a canonical HTTPS origin without a path.");
}

const supabaseUrl = process.env.SUPABASE_URL?.trim();
if (supabaseUrl && !isHttpsUrl(supabaseUrl, { originOnly: true })) {
  invalid.push("SUPABASE_URL must be a canonical HTTPS project origin.");
}

const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
if (redisUrl && !isHttpsUrl(redisUrl)) {
  invalid.push("UPSTASH_REDIS_REST_URL must use HTTPS and must not embed credentials.");
}

const sessionSecret = process.env.ADMIN_SESSION_SECRET?.trim();
if (sessionSecret) {
  const decoded = Buffer.from(sessionSecret, "base64");
  if (decoded.byteLength !== 32) {
    invalid.push("ADMIN_SESSION_SECRET must decode to exactly 32 bytes.");
  }
}

const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (anonKey && serviceRoleKey && anonKey === serviceRoleKey) {
  invalid.push("SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY must be distinct.");
}

const hops = process.env.TRUSTED_PROXY_HOPS?.trim();
if (hops && (!/^\d+$/.test(hops) || Number(hops) < 1 || Number(hops) > 10)) {
  invalid.push("TRUSTED_PROXY_HOPS must be an integer from 1 to 10, verified against the Render proxy chain.");
}

if (missing.length || invalid.length) {
  console.error("Admin deployment configuration validation failed.");
  if (missing.length) {
    console.error("Missing required configuration:");
    for (const name of missing) console.error(`- ${name}`);
  }
  if (invalid.length) {
    console.error("Invalid configuration:");
    for (const message of invalid) console.error(`- ${message}`);
  }
  process.exitCode = 1;
} else {
  console.log("Admin deployment configuration format checks passed; provider connectivity is not tested.");
}

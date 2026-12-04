import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const scriptPath = fileURLToPath(new URL("../../../scripts/check-deployment.mjs", import.meta.url));
const safeSystemEnvironment = Object.fromEntries(
  ["PATH", "SystemRoot", "WINDIR", "TEMP", "TMP"]
    .filter((name) => process.env[name])
    .map((name) => [name, process.env[name] as string]),
);
const validEnvironment = {
  ADMIN_ORIGIN: "https://admin.example.test",
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_ANON_KEY: "public-fixture-key",
  SUPABASE_SERVICE_ROLE_KEY: "server-fixture-key",
  ADMIN_SESSION_SECRET: Buffer.alloc(32, 7).toString("base64"),
  UPSTASH_REDIS_REST_URL: "https://redis.example.test",
  UPSTASH_REDIS_REST_TOKEN: "redis-fixture-token",
  TRUSTED_PROXY_HOPS: "1",
};

function runPreflight(environment: Record<string, string>) {
  return spawnSync(process.execPath, [scriptPath], {
    encoding: "utf8",
    env: { ...safeSystemEnvironment, NODE_ENV: "production", ...environment },
  });
}

describe("admin deployment configuration preflight", () => {
  it("accepts correctly shaped production settings without printing secrets", () => {
    const result = runPreflight(validEnvironment);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("format checks passed");
    expect(`${result.stdout}${result.stderr}`).not.toContain("server-fixture-key");
    expect(`${result.stdout}${result.stderr}`).not.toContain("redis-fixture-token");
  });

  it("rejects a non-HTTPS admin origin and an invalid proxy hop count", () => {
    const result = runPreflight({
      ...validEnvironment,
      ADMIN_ORIGIN: "http://admin.example.test",
      TRUSTED_PROXY_HOPS: "0",
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("ADMIN_ORIGIN");
    expect(result.stderr).toContain("TRUSTED_PROXY_HOPS");
  });

  it("rejects missing secrets without echoing their values", () => {
    const { SUPABASE_SERVICE_ROLE_KEY: ignored, ...environment } = validEnvironment;
    void ignored;
    const result = runPreflight(environment);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(`${result.stdout}${result.stderr}`).not.toContain("redis-fixture-token");
  });
});

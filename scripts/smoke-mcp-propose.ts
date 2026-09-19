/**
 * Smoke propose using a temporary per-user API key for julian/admintest.
 * Run with Next on :3000: npx tsx scripts/smoke-mcp-propose.ts
 */
import path from "node:path";
import { config } from "dotenv";
import { eq } from "drizzle-orm";

config({ path: path.resolve(process.cwd(), ".env.local"), override: true });

async function main() {
  const { db } = await import("../src/lib/db");
  const { profiles, projects } = await import("../db/schema");
  const { createMcpApiKey, revokeMcpApiKey } = await import(
    "../src/lib/mcp/api-keys"
  );

  const usernames = ["admintest", "julian", "julitest"];
  let profileId: string | null = null;
  let username = "";
  for (const u of usernames) {
    const [p] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.username, u))
      .limit(1);
    if (p) {
      profileId = p.id;
      username = u;
      break;
    }
  }
  if (!profileId) {
    console.log(JSON.stringify({ ok: false, error: "no profile" }));
    process.exit(1);
  }

  const [proj] = await db
    .select({ id: projects.id, title: projects.title })
    .from(projects)
    .where(eq(projects.profileId, profileId))
    .limit(1);
  if (!proj) {
    console.log(JSON.stringify({ ok: false, error: "no projects", username }));
    process.exit(1);
  }

  const key = await createMcpApiKey(profileId, "smoke-propose");
  const res = await fetch("http://127.0.0.1:3000/api/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${key.secret}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "propose_project_update",
        arguments: {
          project_id: proj.id,
          looking_for: "MCP smoke-test collaborator (safe to reject)",
          note: "Smoke test proposal",
        },
      },
    }),
  });
  const text = await res.text();
  await revokeMcpApiKey(profileId, key.id);

  const ok =
    res.ok &&
    /\\?"ok\\?":\s*true/.test(text) &&
    !/\\?"ok\\?":\s*false/.test(text);
  console.log(
    JSON.stringify({
      ok,
      status: res.status,
      username,
      projectId: proj.id,
      bodyPreview: text.slice(0, 700),
    }),
  );
  process.exit(ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

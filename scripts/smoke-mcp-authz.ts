/**
 * Smoke: authz + search_projects + propose_project_create.
 * Run with Next on :3000: npx tsx scripts/smoke-mcp-authz.ts
 */
import path from "node:path";
import { config } from "dotenv";
import { eq } from "drizzle-orm";

config({ path: path.resolve(process.cwd(), ".env.local"), override: true });

async function callTool(
  secret: string,
  name: string,
  args: Record<string, unknown>,
) {
  const res = await fetch("http://127.0.0.1:3000/api/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  const text = await res.text();
  const okTrue =
    /\\?"ok\\?":\s*true/.test(text) && !/\\?"ok\\?":\s*false/.test(text);
  const okFalse = /\\?"ok\\?":\s*false/.test(text);
  const isError =
    text.includes('"isError":true') || text.includes('"isError": true');
  return {
    status: res.status,
    okTrue,
    okFalse,
    isError,
    preview: text.slice(0, 350),
  };
}

async function main() {
  const { db } = await import("../src/lib/db");
  const { profiles, projects } = await import("../db/schema");
  const { createMcpApiKey, revokeMcpApiKey } = await import(
    "../src/lib/mcp/api-keys"
  );

  const names = ["admintest", "julitest", "julian"] as const;
  const found: { username: string; profileId: string; projectId?: string }[] =
    [];

  for (const username of names) {
    const [p] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.username, username))
      .limit(1);
    if (!p) continue;
    const [proj] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.profileId, p.id))
      .limit(1);
    found.push({
      username,
      profileId: p.id,
      projectId: proj?.id,
    });
  }

  if (found.length < 1) {
    console.log(JSON.stringify({ ok: false, error: "no test profiles" }));
    process.exit(1);
  }

  const a = found[0]!;
  const b = found.find((f) => f.username !== a.username);
  const keyA = await createMcpApiKey(a.profileId, "smoke-a");
  const keyB = b ? await createMcpApiKey(b.profileId, "smoke-b") : null;

  const results: Record<string, unknown> = {
    users: found.map((f) => f.username),
  };

  if (a.projectId) {
    results.ownPropose = await callTool(keyA.secret, "propose_project_update", {
      project_id: a.projectId,
      note: "authz smoke",
      looking_for: "authz smoke collaborator",
    });
  }

  if (keyB && b?.projectId) {
    results.crossProposeWithAKeyOnBProject = await callTool(
      keyA.secret,
      "propose_project_update",
      {
        project_id: b.projectId,
        note: "should fail",
        looking_for: "cross-user should deny",
      },
    );
  }

  results.searchProjects = await callTool(keyA.secret, "search_projects", {
    query: "AI software agency builders",
  });

  results.proposeCreate = await callTool(
    keyA.secret,
    "propose_project_create",
    {
      title: "MCP smoke create (reject me)",
      looking_for: "smoke only",
      note: "smoke create",
    },
  );

  results.getMyCroxane = await callTool(keyA.secret, "get_my_croxane", {});

  await revokeMcpApiKey(a.profileId, keyA.id);

  results.revokedSearch = await callTool(keyA.secret, "search_people", {
    query: "authz smoke",
  });

  if (keyB && b) await revokeMcpApiKey(b.profileId, keyB.id);

  const ownOk =
    !a.projectId ||
    (results.ownPropose as { okTrue?: boolean })?.okTrue === true;
  const crossDenied =
    !b?.projectId ||
    (results.crossProposeWithAKeyOnBProject as { okTrue?: boolean })?.okTrue !==
      true;
  const createOk =
    (results.proposeCreate as { okTrue?: boolean })?.okTrue === true;
  const myOk = (results.getMyCroxane as { okTrue?: boolean })?.okTrue === true;
  const revokedFails =
    (results.revokedSearch as { okTrue?: boolean })?.okTrue !== true;

  results.ok = ownOk && crossDenied && createOk && myOk && revokedFails;

  console.log(JSON.stringify(results, null, 2));
  process.exit(results.ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

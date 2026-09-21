import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { searchPeople } from "@/lib/people-search";
import { searchProjects } from "@/lib/project-search";
import { exploreNetwork } from "@/lib/explore-network";
import { explainMatch } from "@/lib/explain-match";
import {
  getPublicMcpProfile,
  getPublicMcpProject,
  listPublicMcpProjects,
} from "@/lib/mcp/get-public-profile";
import {
  getFreshness,
  getMyCroxane,
  listMyPendingProposalsForMcp,
  listMyProjects,
} from "@/lib/mcp/get-my-croxane";
import {
  hasMcpSearchAuth,
  hasMcpWriteProposeAuth,
  resolveMcpOwnerFromAuth,
  verifyMcpBearerToken,
} from "@/lib/mcp/auth";
import {
  createCroxaneUpdateProposal,
  createPassportImportProposal,
  createProfileUpdateProposal,
  createProjectArchiveProposal,
  createProjectCreateProposal,
  createProjectUpdateProposal,
} from "@/lib/actions/mcp-proposals";
import type { McpCroxaneUpdateOp } from "@db/schema";
import {
  personaCategorySchema,
  personaStatusSchema,
} from "@/lib/persona/schema";

const privacyEnum = z.enum([
  "PUBLIC_SAFE",
  "DISCOVERABLE",
  "PRIVATE",
  "UNCERTAIN",
]);

function jsonResult(data: unknown, isError = false) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
    isError,
  };
}

function authSearchError(tool: string) {
  return jsonResult(
    {
      ok: false,
      error: `${tool} requires Authorization: Bearer <your MCP API key>. Create one in Settings → MCP.`,
    },
    true,
  );
}

function authWriteError(tool: string) {
  return jsonResult(
    {
      ok: false,
      error: `${tool} requires Authorization: Bearer <your MCP API key> with write:propose scope.`,
    },
    true,
  );
}

const NEXT_ACCEPT =
  "Open /croxane while signed in as this account to Accept or Reject. Nothing was written yet.";

const handler = createMcpHandler(
  (server) => {
    // ——— Understand me ———
    server.registerTool(
      "get_my_croxane",
      {
        title: "Get my Croxane",
        description:
          "Full owner snapshot of your Croxane (all privacy levels). Requires API key.",
        inputSchema: z.object({}),
      },
      async (_args, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("get_my_croxane");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        return jsonResult(await getMyCroxane(owner.profile.id));
      },
    );

    server.registerTool(
      "list_my_projects",
      {
        title: "List my projects",
        description: "All projects owned by your API key profile.",
        inputSchema: z.object({}),
      },
      async (_args, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("list_my_projects");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        return jsonResult(await listMyProjects(owner.profile.id));
      },
    );

    server.registerTool(
      "get_freshness",
      {
        title: "Get freshness",
        description:
          "What may be outdated on your Croxane (identity, projects, items older than ~30 days).",
        inputSchema: z.object({}),
      },
      async (_args, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("get_freshness");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        return jsonResult(await getFreshness(owner.profile.id));
      },
    );

    server.registerTool(
      "list_my_pending_proposals",
      {
        title: "List my pending proposals",
        description: "Pending MCP proposals awaiting Accept/Reject on /croxane.",
        inputSchema: z.object({}),
      },
      async (_args, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("list_my_pending_proposals");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        return jsonResult(await listMyPendingProposalsForMcp(owner.profile.id));
      },
    );

    // ——— Explore ———
    server.registerTool(
      "search_people",
      {
        title: "Search people",
        description:
          "Natural-language people search with why-match. Costs 1 search token per query (daily allowance). Requires API key.",
        inputSchema: z.object({
          query: z.string().min(1).max(500),
        }),
      },
      async ({ query }, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("search_people");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        const result = await searchPeople(query, {
          viewerProfileId: owner.profile.id,
          persistRecommendations: false,
        });
        return jsonResult(result, !result.ok);
      },
    );

    server.registerTool(
      "search_projects",
      {
        title: "Search projects",
        description:
          "Find projects in Croxane similar to an intent/query, with why-match. Requires API key.",
        inputSchema: z.object({
          query: z.string().min(1).max(500),
        }),
      },
      async ({ query }, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("search_projects");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        const result = await searchProjects(query, {
          viewerProfileId: owner.ok ? owner.profile.id : undefined,
        });
        return jsonResult(result, !result.ok);
      },
    );

    server.registerTool(
      "explore_network",
      {
        title: "Explore network",
        description:
          "Broader Croxane-scoped exploration: people, projects, overlaps, and less-represented angles within this network. Requires API key.",
        inputSchema: z.object({
          intent: z.string().min(1).max(500),
        }),
      },
      async ({ intent }, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("explore_network");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        const result = await exploreNetwork(intent, {
          viewerProfileId: owner.ok ? owner.profile.id : undefined,
        });
        return jsonResult(result, !result.ok);
      },
    );

    server.registerTool(
      "get_profile",
      {
        title: "Get profile",
        description:
          "Fetch a public Croxane by username or croxane_id. No auth required.",
        inputSchema: z.object({
          username: z.string().min(1).optional(),
          croxane_id: z.string().min(1).optional(),
        }),
      },
      async ({ username, croxane_id }) => {
        const result = await getPublicMcpProfile({
          username,
          croxaneId: croxane_id,
        });
        return jsonResult(result, !result.ok);
      },
    );

    server.registerTool(
      "get_project",
      {
        title: "Get project",
        description: "Fetch one PUBLIC_SAFE project by id. No auth required.",
        inputSchema: z.object({
          project_id: z.string().uuid(),
        }),
      },
      async ({ project_id }) => {
        const result = await getPublicMcpProject(project_id);
        return jsonResult(result, !result.ok);
      },
    );

    server.registerTool(
      "list_projects",
      {
        title: "List projects",
        description:
          "List PUBLIC_SAFE projects for a username or croxane_id. No auth required.",
        inputSchema: z.object({
          username: z.string().min(1).optional(),
          croxane_id: z.string().min(1).optional(),
        }),
      },
      async ({ username, croxane_id }) => {
        const result = await listPublicMcpProjects({
          username,
          croxaneId: croxane_id,
        });
        return jsonResult(result, !result.ok);
      },
    );

    server.registerTool(
      "explain_match",
      {
        title: "Explain match",
        description:
          "Explain why a person or project is relevant to a context (query and/or one of your projects). Requires API key.",
        inputSchema: z.object({
          query: z.string().min(1).max(500).optional(),
          my_project_id: z.string().uuid().optional(),
          target_profile_id: z.string().uuid().optional(),
          target_project_id: z.string().uuid().optional(),
        }),
      },
      async (args, ctx) => {
        if (!hasMcpSearchAuth(ctx.http?.authInfo)) {
          return authSearchError("explain_match");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        const result = await explainMatch({
          viewerProfileId: owner.profile.id,
          query: args.query,
          myProjectId: args.my_project_id,
          targetProfileId: args.target_profile_id,
          targetProjectId: args.target_project_id,
        });
        return jsonResult(result, !result.ok);
      },
    );

    // ——— Keep me current ———
    server.registerTool(
      "propose_profile_update",
      {
        title: "Propose profile update",
        description:
          "Propose headline / find_me_for / location changes. Accept on /croxane.",
        inputSchema: z.object({
          headline: z.string().max(160).nullable().optional(),
          find_me_for: z.string().max(300).nullable().optional(),
          location: z.string().max(80).nullable().optional(),
          note: z.string().max(500).optional(),
        }),
      },
      async (args, ctx) => {
        if (!hasMcpWriteProposeAuth(ctx.http?.authInfo)) {
          return authWriteError("propose_profile_update");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);

        const patchRaw = {
          headline: args.headline,
          findMeFor: args.find_me_for,
          location: args.location,
        };
        const patch = Object.fromEntries(
          Object.entries(patchRaw).filter(([, v]) => v !== undefined),
        );

        const result = await createProfileUpdateProposal({
          profileId: owner.profile.id,
          patch,
          note: args.note,
        });
        if (!result.ok) return jsonResult(result, true);
        return jsonResult({
          ok: true,
          proposal_id: result.proposalId,
          preview: result.preview,
          next: NEXT_ACCEPT,
        });
      },
    );

    server.registerTool(
      "propose_project_create",
      {
        title: "Propose project create",
        description: "Propose creating a new project on your Croxane.",
        inputSchema: z.object({
          title: z.string().min(1).max(120),
          type: z.string().min(1).max(40).optional(),
          status: z.string().min(1).max(40).optional(),
          description: z.string().max(2000).nullable().optional(),
          looking_for: z.string().max(500).nullable().optional(),
          privacy_level: privacyEnum.optional(),
          note: z.string().max(500).optional(),
        }),
      },
      async (args, ctx) => {
        if (!hasMcpWriteProposeAuth(ctx.http?.authInfo)) {
          return authWriteError("propose_project_create");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);

        const result = await createProjectCreateProposal({
          profileId: owner.profile.id,
          project: {
            title: args.title,
            type: args.type,
            status: args.status,
            description: args.description,
            lookingFor: args.looking_for,
            privacyLevel: args.privacy_level,
          },
          note: args.note,
        });
        if (!result.ok) return jsonResult(result, true);
        return jsonResult({
          ok: true,
          proposal_id: result.proposalId,
          preview: result.preview,
          next: NEXT_ACCEPT,
        });
      },
    );

    server.registerTool(
      "propose_project_update",
      {
        title: "Propose project update",
        description:
          "Propose changes to one of YOUR projects. Accept or Reject on /croxane.",
        inputSchema: z.object({
          project_id: z.string().uuid(),
          title: z.string().min(1).max(120).optional(),
          status: z.string().min(1).max(40).optional(),
          description: z.string().max(2000).nullable().optional(),
          looking_for: z.string().max(500).nullable().optional(),
          privacy_level: privacyEnum.optional(),
          note: z.string().max(500).optional(),
        }),
      },
      async (args, ctx) => {
        if (!hasMcpWriteProposeAuth(ctx.http?.authInfo)) {
          return authWriteError("propose_project_update");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);

        const patchRaw = {
          title: args.title,
          status: args.status,
          description: args.description,
          lookingFor: args.looking_for,
          privacyLevel: args.privacy_level,
        };
        const patch = Object.fromEntries(
          Object.entries(patchRaw).filter(([, v]) => v !== undefined),
        );

        const result = await createProjectUpdateProposal({
          profileId: owner.profile.id,
          projectId: args.project_id,
          patch,
          note: args.note,
        });
        if (!result.ok) return jsonResult(result, true);
        return jsonResult({
          ok: true,
          proposal_id: result.proposalId,
          owner: owner.profile.username,
          preview: result.preview,
          next: NEXT_ACCEPT,
        });
      },
    );

    server.registerTool(
      "propose_project_archive",
      {
        title: "Propose project archive",
        description: "Propose archiving one of YOUR projects (soft archive).",
        inputSchema: z.object({
          project_id: z.string().uuid(),
          note: z.string().max(500).optional(),
        }),
      },
      async (args, ctx) => {
        if (!hasMcpWriteProposeAuth(ctx.http?.authInfo)) {
          return authWriteError("propose_project_archive");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        const result = await createProjectArchiveProposal({
          profileId: owner.profile.id,
          projectId: args.project_id,
          note: args.note,
        });
        if (!result.ok) return jsonResult(result, true);
        return jsonResult({
          ok: true,
          proposal_id: result.proposalId,
          preview: result.preview,
          next: NEXT_ACCEPT,
        });
      },
    );

    server.registerTool(
      "propose_croxane_update",
      {
        title: "Propose Croxane update",
        description:
          "Propose a package of identity changes (profile, projects, persona items) as one proposal. Accept on /croxane.",
        inputSchema: z.object({
          summary: z.string().max(500).optional(),
          note: z.string().max(500).optional(),
          ops: z
            .array(
              z.discriminatedUnion("op", [
                z.object({
                  op: z.literal("profile"),
                  headline: z.string().max(160).nullable().optional(),
                  find_me_for: z.string().max(300).nullable().optional(),
                  location: z.string().max(80).nullable().optional(),
                }),
                z.object({
                  op: z.literal("project_create"),
                  title: z.string().min(1).max(120),
                  type: z.string().max(40).optional(),
                  status: z.string().max(40).optional(),
                  description: z.string().max(2000).nullable().optional(),
                  looking_for: z.string().max(500).nullable().optional(),
                  privacy_level: privacyEnum.optional(),
                }),
                z.object({
                  op: z.literal("project_update"),
                  project_id: z.string().uuid(),
                  title: z.string().max(120).optional(),
                  status: z.string().max(40).optional(),
                  description: z.string().max(2000).nullable().optional(),
                  looking_for: z.string().max(500).nullable().optional(),
                  privacy_level: privacyEnum.optional(),
                }),
                z.object({
                  op: z.literal("project_archive"),
                  project_id: z.string().uuid(),
                }),
                z.object({
                  op: z.literal("persona_item_create"),
                  category: personaCategorySchema,
                  content: z.string().min(1).max(2000),
                  status: personaStatusSchema.optional(),
                  privacy_level: privacyEnum.optional(),
                }),
                z.object({
                  op: z.literal("persona_item_update"),
                  item_id: z.string().uuid(),
                  content: z.string().min(1).max(2000).optional(),
                  status: personaStatusSchema.optional(),
                  privacy_level: privacyEnum.optional(),
                  category: personaCategorySchema.optional(),
                }),
                z.object({
                  op: z.literal("persona_item_delete"),
                  item_id: z.string().uuid(),
                }),
              ]),
            )
            .min(1)
            .max(40),
        }),
      },
      async (args, ctx) => {
        if (!hasMcpWriteProposeAuth(ctx.http?.authInfo)) {
          return authWriteError("propose_croxane_update");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);

        const ops: McpCroxaneUpdateOp[] = args.ops.map((raw) => {
          if (raw.op === "profile") {
            const patch = Object.fromEntries(
              Object.entries({
                headline: raw.headline,
                findMeFor: raw.find_me_for,
                location: raw.location,
              }).filter(([, v]) => v !== undefined),
            );
            return { op: "profile" as const, patch };
          }
          if (raw.op === "project_create") {
            return {
              op: "project_create" as const,
              project: {
                title: raw.title,
                type: raw.type,
                status: raw.status,
                description: raw.description,
                lookingFor: raw.looking_for,
                privacyLevel: raw.privacy_level,
              },
            };
          }
          if (raw.op === "project_update") {
            const patch = Object.fromEntries(
              Object.entries({
                title: raw.title,
                status: raw.status,
                description: raw.description,
                lookingFor: raw.looking_for,
                privacyLevel: raw.privacy_level,
              }).filter(([, v]) => v !== undefined),
            );
            return {
              op: "project_update" as const,
              projectId: raw.project_id,
              patch,
            };
          }
          if (raw.op === "project_archive") {
            return {
              op: "project_archive" as const,
              projectId: raw.project_id,
            };
          }
          if (raw.op === "persona_item_create") {
            return {
              op: "persona_item_create" as const,
              item: {
                category: raw.category,
                content: raw.content,
                status: raw.status,
                privacyLevel: raw.privacy_level,
              },
            };
          }
          if (raw.op === "persona_item_update") {
            const patch = Object.fromEntries(
              Object.entries({
                content: raw.content,
                status: raw.status,
                privacyLevel: raw.privacy_level,
                category: raw.category,
              }).filter(([, v]) => v !== undefined),
            );
            return {
              op: "persona_item_update" as const,
              itemId: raw.item_id,
              patch,
            };
          }
          return {
            op: "persona_item_delete" as const,
            itemId: raw.item_id,
          };
        });

        const result = await createCroxaneUpdateProposal({
          profileId: owner.profile.id,
          summary: args.summary,
          ops,
          note: args.note,
        });
        if (!result.ok) return jsonResult(result, true);
        return jsonResult({
          ok: true,
          proposal_id: result.proposalId,
          preview: result.preview,
          next: NEXT_ACCEPT,
        });
      },
    );

    server.registerTool(
      "propose_passport_import",
      {
        title: "Propose passport import",
        description:
          "Propose importing a CROXANE_PASSPORT JSON/paste (replaces persona items on Accept).",
        inputSchema: z.object({
          passport: z
            .string()
            .min(20)
            .max(100_000)
            .describe("Raw passport paste or JSON"),
          source_ai: z.string().max(80).optional(),
          note: z.string().max(500).optional(),
        }),
      },
      async (args, ctx) => {
        if (!hasMcpWriteProposeAuth(ctx.http?.authInfo)) {
          return authWriteError("propose_passport_import");
        }
        const owner = await resolveMcpOwnerFromAuth(ctx.http?.authInfo);
        if (!owner.ok) return jsonResult(owner, true);
        const result = await createPassportImportProposal({
          profileId: owner.profile.id,
          passportRaw: args.passport,
          sourceAi: args.source_ai,
          note: args.note,
        });
        if (!result.ok) return jsonResult(result, true);
        return jsonResult({
          ok: true,
          proposal_id: result.proposalId,
          preview: result.preview,
          next: NEXT_ACCEPT,
        });
      },
    );
  },
  {
    serverInfo: {
      name: "croxane",
      version: "0.2.0",
    },
  },
);

const authHandler = withMcpAuth(handler, verifyMcpBearerToken, {
  required: false,
});

export { authHandler as GET, authHandler as POST, authHandler as DELETE };

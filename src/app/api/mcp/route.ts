import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  profiles,
  croxanes,
  personas,
  personaItems,
  projects,
} from "@db/schema";
import { and, desc, inArray } from "drizzle-orm";
import { searchPeople } from "@/lib/people-search";
import { getOptionalActor } from "@/lib/session";

/**
 * MCP-facing JSON tools scaffold.
 * Clients can POST { tool, arguments } once auth is wired.
 */
const bodySchema = z.object({
  tool: z.enum(["search_people", "get_profile"]),
  arguments: z.record(z.string(), z.unknown()).default({}),
});

export async function GET() {
  return NextResponse.json({
    name: "croxane",
    version: "0.1.0",
    tools: [
      {
        name: "search_people",
        description:
          "Natural-language people search with why-match explanations",
        input: { query: "string" },
      },
      {
        name: "get_profile",
        description: "Fetch a public Croxane by username or croxane_id",
        input: { username: "string?", croxane_id: "string?" },
      },
    ],
    auth: "Create a Croxane account; session or API key required for search.",
  });
}

export async function POST(req: Request) {
  const session = await auth();
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { tool, arguments: args } = parsed.data;

  if (tool === "search_people") {
    if (!session?.user) {
      return NextResponse.json(
        { error: "Create a Croxane and sign in to search via MCP." },
        { status: 401 },
      );
    }
    const query = String(args.query ?? "").trim();
    if (!query) {
      return NextResponse.json({ error: "query required" }, { status: 400 });
    }
    const actor = await getOptionalActor();
    const result = await searchPeople(query, {
      viewerProfileId: actor?.profile.id,
      persistRecommendations: Boolean(actor),
    });
    return NextResponse.json(result);
  }

  if (tool === "get_profile") {
    const username = String(args.username ?? "")
      .trim()
      .toLowerCase();
    const croxaneId = String(args.croxane_id ?? "").trim();
    if (!username && !croxaneId) {
      return NextResponse.json(
        { error: "username or croxane_id required" },
        { status: 400 },
      );
    }

    const [profile] = await db
      .select()
      .from(profiles)
      .where(
        username
          ? eq(profiles.username, username)
          : eq(profiles.croxaneId, croxaneId),
      )
      .limit(1);

    if (!profile) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const [croxane] = await db
      .select()
      .from(croxanes)
      .where(eq(croxanes.profileId, profile.id))
      .limit(1);

    const [persona] = croxane
      ? await db
          .select()
          .from(personas)
          .where(eq(personas.croxaneId, croxane.id))
          .limit(1)
      : [];

    const items = persona
      ? await db
          .select()
          .from(personaItems)
          .where(
            and(
              eq(personaItems.personaId, persona.id),
              eq(personaItems.privacyLevel, "PUBLIC_SAFE"),
            ),
          )
      : [];

    const publicProjects = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.profileId, profile.id),
          inArray(projects.privacyLevel, ["PUBLIC_SAFE"]),
        ),
      )
      .orderBy(desc(projects.updatedAt));

    return NextResponse.json({
      ok: true,
      profile: {
        croxaneId: profile.croxaneId,
        username: profile.username,
        displayName: profile.displayName,
        headline: profile.headline,
        findMeFor: profile.findMeFor,
        location: profile.location,
        identityVerifiedAt: profile.identityVerifiedAt,
        status: croxane?.status ?? "inactive",
      },
      items: items.map((i) => ({
        category: i.category,
        content: i.content,
        status: i.status,
      })),
      projects: publicProjects.map((p) => ({
        title: p.title,
        type: p.type,
        status: p.status,
        description: p.description,
        lookingFor: p.lookingFor,
        verifiedAt: p.verifiedAt,
      })),
    });
  }

  return NextResponse.json({ error: "Unknown tool" }, { status: 400 });
}

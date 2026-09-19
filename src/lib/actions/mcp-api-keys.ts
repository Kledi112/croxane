"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/session";
import {
  createMcpApiKey,
  listMcpApiKeys,
  revokeMcpApiKey,
} from "@/lib/mcp/api-keys";

export type CreateMcpKeyResult =
  | {
      ok: true;
      id: string;
      name: string;
      tokenPrefix: string;
      secret: string;
    }
  | { ok: false; error: string };

export type RevokeMcpKeyResult = { ok: true } | { ok: false; error: string };

export async function createMcpApiKeyAction(
  name: string,
): Promise<CreateMcpKeyResult> {
  const actor = await requireActor();
  try {
    const created = await createMcpApiKey(actor.profile.id, name);
    revalidatePath("/settings");
    return {
      ok: true,
      id: created.id,
      name: created.name,
      tokenPrefix: created.tokenPrefix,
      secret: created.secret,
    };
  } catch {
    return { ok: false, error: "Could not create API key" };
  }
}

export async function revokeMcpApiKeyAction(
  keyId: string,
): Promise<RevokeMcpKeyResult> {
  const actor = await requireActor();
  const result = await revokeMcpApiKey(actor.profile.id, keyId);
  if (result.ok) revalidatePath("/settings");
  return result;
}

export async function getMcpApiKeysForSettings() {
  const actor = await requireActor();
  return listMcpApiKeys(actor.profile.id);
}

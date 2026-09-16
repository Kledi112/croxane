"use client";

import { useEffect } from "react";
import { publishE2eePublicKeyAction } from "@/lib/actions/dm";
import { ensureLocalIdentity } from "@/lib/e2ee/client";

export function E2eeKeyBootstrap({ profileId }: { profileId: string }) {
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const identity = await ensureLocalIdentity(profileId);
        if (cancelled) return;
        await publishE2eePublicKeyAction(identity.publicJwk);
      } catch {
        /* Keys retry on the next authenticated load. */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  return null;
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const MIN_VISIBLE_MS = 560;

/**
 * Branded loader while moving between app sections.
 * Call `startLoading` from nav clicks so the overlay appears before the route swaps.
 */
export function useSectionLoading() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const prevPathRef = useRef(pathname);
  const isFirstRef = useRef(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef(0);
  const loadingRef = useRef(false);

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    const elapsed = Date.now() - startedAtRef.current;
    const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);
    hideTimerRef.current = setTimeout(() => {
      loadingRef.current = false;
      setLoading(false);
      hideTimerRef.current = null;
    }, remaining);
  }, []);

  const startLoading = useCallback(() => {
    startedAtRef.current = Date.now();
    loadingRef.current = true;
    setLoading(true);
    clearHideTimer();
  }, []);

  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false;
      prevPathRef.current = pathname;
      return;
    }

    if (pathname === prevPathRef.current) return;
    prevPathRef.current = pathname;

    if (!loadingRef.current) {
      startedAtRef.current = Date.now();
      loadingRef.current = true;
      setLoading(true);
    }
    scheduleHide();
  }, [pathname, scheduleHide]);

  useEffect(() => () => clearHideTimer(), []);

  return { loading, startLoading };
}

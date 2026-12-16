import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  emptyBundle,
  mergeAcademy,
  mergeBranches,
  mergeCourses,
  mergeNews,
  mergeTeam,
  type CmsRow,
  type SiteBundle,
} from "@/shared";
import { supabase } from "./supabase";

/**
 * Stale-while-revalidate: the last download is read from disk and painted at once,
 * then a fresh copy is fetched behind it. Before the first download the built-in
 * data (same as the website's) fills the screens, so nothing ever waits on network.
 */
type Raw = { bundle: SiteBundle; courses: CmsRow[]; news: CmsRow[]; at: number };

const CACHE_KEY = "hanz-content-v1";
const EMPTY: Raw = { bundle: emptyBundle(), courses: [], news: [], at: 0 };

async function fetchRaw(): Promise<Raw> {
  const visible = (table: string) =>
    supabase.from(table).select("*").eq("hidden", false).order("sort_order", { ascending: true });
  const [site, courses, news] = await Promise.all([
    supabase.from("site_content").select("data").eq("id", 1).maybeSingle(),
    visible("courses"),
    visible("news"),
  ]);
  if (site.error && courses.error && news.error) throw new Error(site.error.message);
  const bundle =
    site.data?.data && typeof site.data.data === "object"
      ? { ...emptyBundle(), ...(site.data.data as SiteBundle) }
      : emptyBundle();
  return {
    bundle,
    courses: (courses.data as CmsRow[] | null) ?? [],
    news: (news.data as CmsRow[] | null) ?? [],
    at: Date.now(),
  };
}

type Ctx = {
  courses: ReturnType<typeof mergeCourses>;
  news: ReturnType<typeof mergeNews>;
  team: ReturnType<typeof mergeTeam>;
  academy: ReturnType<typeof mergeAcademy>;
  branches: ReturnType<typeof mergeBranches>;
  /** True until the first fresh download (cached or built-in data is showing). */
  stale: boolean;
  offline: boolean;
  refreshing: boolean;
  refresh: () => Promise<void>;
};

const ContentCtx = createContext<Ctx | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [stale, setStale] = useState(true);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      fetchRaw().then(
        (next) => {
          setRaw(next);
          setOffline(false);
          setStale(false);
          void AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next));
        },
        () => {
          setOffline(true);
          setStale(false);
        },
      ),
    [],
  );

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(CACHE_KEY).then((json) => {
      if (!alive || !json) return;
      try {
        // Only take the cache if the network hasn't already answered.
        setRaw((cur) => (cur.at ? cur : (JSON.parse(json) as Raw)));
      } catch {
        /* corrupt cache: ignore */
      }
    });
    void fetchRaw().then(
      (next) => {
        if (!alive) return;
        setRaw(next);
        setStale(false);
        void AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next));
      },
      () => {
        if (!alive) return;
        setOffline(true);
        setStale(false);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const value = useMemo<Ctx>(
    () => ({
      courses: mergeCourses(raw.bundle, raw.courses),
      news: mergeNews(raw.bundle, raw.news),
      team: mergeTeam(raw.bundle),
      academy: mergeAcademy(raw.bundle),
      branches: mergeBranches(raw.bundle),
      stale,
      offline,
      refreshing,
      refresh,
    }),
    [raw, stale, offline, refreshing, refresh],
  );

  return <ContentCtx.Provider value={value}>{children}</ContentCtx.Provider>;
}

export function useContent() {
  const ctx = useContext(ContentCtx);
  if (!ctx) throw new Error("useContent outside ContentProvider");
  return ctx;
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const KEY = "hanz-saved-courses";
const listeners = new Set<(ids: string[]) => void>();
let cache: string[] | null = null;

/** Bookmarked course ids, kept on the phone and shared by every card. */
export function useSavedCourses() {
  const [saved, setSaved] = useState<string[]>(cache ?? []);
  useEffect(() => {
    listeners.add(setSaved);
    if (cache === null)
      void AsyncStorage.getItem(KEY).then((v) => {
        cache = v ? (JSON.parse(v) as string[]) : [];
        listeners.forEach((l) => l(cache!));
      });
    return () => void listeners.delete(setSaved);
  }, []);
  const toggle = useCallback((id: string) => {
    const cur = cache ?? [];
    cache = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    void AsyncStorage.setItem(KEY, JSON.stringify(cache));
    listeners.forEach((l) => l(cache!));
  }, []);
  return { saved, toggle };
}

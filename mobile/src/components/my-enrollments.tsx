import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/shared";
import { radius, space, useTheme } from "@/theme";
import { EmptyState } from "./empty";
import { Tap, Txt } from "./ui";

type Row = { id: string; created_at: string; hsk_level: string | null; plan: string | null; plan_price: number | null; status: string };

const OPEN = new Set(["new", "contacted", "placed"]);

/**
 * The signed-in user's enrolments with their status, and a Pay button while one
 * is unpaid. Needs supabase/enrollments-user.sql; until that has run the query
 * fails quietly and the section simply doesn't show.
 */
export function MyEnrollments() {
  const c = useTheme();
  const { t } = useI18n();
  const { session } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!session) return;
      let alive = true;
      void supabase
        .from("enrollments")
        .select("id,created_at,hsk_level,plan,plan_price,status")
        .order("created_at", { ascending: false })
        .limit(10)
        .then(({ data, error }) => {
          if (alive) setRows(error ? null : ((data as Row[]) ?? []));
        });
      return () => {
        alive = false;
      };
    }, [session]),
  );

  if (!session || rows === null) return null;

  const tone = (s: string) => (s === "paid" || s === "enrolled" ? c.success : s === "declined" || s === "spam" ? c.muted : s === "new" ? "#E08A1E" : "#2F6FEB");

  return (
    <View style={{ gap: space.sm }}>
      <Txt v="label" muted style={{ marginLeft: 4 }}>
        {t("e_mine")}
      </Txt>
      <View style={{ backgroundColor: c.card, borderRadius: radius.lg, overflow: "hidden" }}>
        {rows.length === 0 ? (
          <EmptyState title={t("e_t_enroll")} body={t("e_d_enroll")} action={t("e_browse")} onAction={() => router.navigate("/courses")} />
        ) : (
          rows.map((r, i) => (
            <View key={r.id} style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderTopWidth: i ? 0.5 : 0, borderTopColor: c.line }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.sealSoft, alignItems: "center", justifyContent: "center" }}>
                <Txt v="h3" color={c.seal}>
                  {r.hsk_level?.replace("hsk", "") ?? "汉"}
                </Txt>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="h3">
                  {r.hsk_level ? r.hsk_level.toUpperCase() : t("nav_courses")}
                  {r.plan_price ? ` · ${formatPrice(r.plan_price)}` : ""}
                </Txt>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: tone(r.status) }} />
                  <Txt v="caption" color={tone(r.status)}>
                    {t(`e_st_${r.status}`)}
                  </Txt>
                  <Txt v="caption" muted>
                    · {r.created_at.slice(0, 10)}
                  </Txt>
                </View>
              </View>
              {r.plan_price && OPEN.has(r.status) ? (
                <Tap onPress={() => router.push({ pathname: "/pay", params: { id: r.id } })} style={{ paddingHorizontal: 14, height: 34, justifyContent: "center", borderRadius: radius.pill, backgroundColor: c.seal }}>
                  <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
                    {t("e_pay")}
                  </Txt>
                </Tap>
              ) : null}
            </View>
          ))
        )}
      </View>
    </View>
  );
}

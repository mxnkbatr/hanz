import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { SkeletonList } from "../../components/PageSkeleton";
import { computerApps, levelLabels, skillLabels, tableDefs, type Job } from "../../data/jobAnket";
import { printJob } from "../../lib/jobPrint";

type Status = "new" | "seen" | "interview" | "hired" | "declined";
type JobRow = { id: string; created_at: string; name: string; phone: string; position: string; status: Status; data: Job };

const STATUSES: Status[] = ["new", "seen", "interview", "hired", "declined"];
const LABEL: Record<Status, string> = { new: "Шинэ", seen: "Үзсэн", interview: "Ярилцлага", hired: "Авсан", declined: "Татгалзсан" };
const BADGE: Record<Status, string> = { new: "new", seen: "contacted", interview: "placed", hired: "done", declined: "declined" };

const fmtDate = (s: string) => new Date(s).toLocaleString("mn-MN", { dateStyle: "medium", timeStyle: "short" });

/** /admin/jobs — job applications sent from /ajil. */
export function AdminJobs() {
  const [rows, setRows] = useState<JobRow[]>([]);
  const [err, setErr] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = async () => {
    const { data, error } = await supabase
      .from("job_applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    setErr(error ? error.message : "");
    setRows((data as JobRow[]) ?? []);
    setLoaded(true);
  };
  useEffect(() => {
    void load();
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    rows.forEach((r) => (c[r.status] = (c[r.status] ?? 0) + 1));
    return c;
  }, [rows]);

  const list = rows.filter(
    (r) =>
      (filter === "all" || r.status === filter) &&
      (!q.trim() || `${r.name} ${r.phone} ${r.position}`.toLowerCase().includes(q.trim().toLowerCase())),
  );

  const setStatus = async (id: string, status: Status) => {
    setBusyId(id);
    const { error } = await supabase.from("job_applications").update({ status }).eq("id", id);
    setBusyId("");
    if (error) return setErr(error.message);
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const remove = async (id: string) => {
    if (!window.confirm("Энэ анкетыг бүр мөсөн устгах уу? Буцаах боломжгүй.")) return;
    setBusyId(id);
    const { error } = await supabase.from("job_applications").delete().eq("id", id);
    setBusyId("");
    if (error) return setErr(error.message);
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <h1>Ажлын анкет</h1>
        <p>
          Сайтын <a href="/ajil" target="_blank" rel="noreferrer">/ajil</a> хуудсаар ирсэн ажилд орох хүсэлтүүд.
        </p>
      </header>

      {err && (
        <p className="admin-err">
          {err}
          {/job_applications|relation|does not exist/i.test(err) && (
            <>
              <br />
              supabase/job-applications.sql файлыг Supabase SQL Editor-т ажиллуулна уу.
            </>
          )}
        </p>
      )}

      <div className="admin-toolbar">
        <input className="admin-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Нэр, утас, албан тушаал…" />
        <div className="admin-chips">
          {(["all", ...STATUSES] as const).map((s) => (
            <button key={s} type="button" className={`admin-chip${filter === s ? " is-on" : ""}`} onClick={() => setFilter(s)}>
              {s === "all" ? "Бүгд" : LABEL[s]}
              <i>{counts[s] ?? 0}</i>
            </button>
          ))}
        </div>
        <button type="button" className="admin-ghost-btn" onClick={() => void load()}>
          ↻ Шинэчлэх
        </button>
      </div>

      {!loaded ? (
        <SkeletonList n={4} />
      ) : list.length === 0 ? (
        <p className="admin-empty">Анкет алга.</p>
      ) : (
        <div className="admin-orders">
          {list.map((r) => (
            <article key={r.id} className={`admin-order is-${r.status}`}>
              <header>
                <div>
                  <strong>{r.name}</strong>
                  <em>
                    {r.position} · {fmtDate(r.created_at)}
                  </em>
                </div>
                <span className={`admin-badge is-${BADGE[r.status]}`}>{LABEL[r.status]}</span>
              </header>

              <div className="admin-order-actions">
                <select value={r.status} disabled={busyId === r.id} onChange={(e) => void setStatus(r.id, e.target.value as Status)} aria-label="Төлөв">
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {LABEL[s]}
                    </option>
                  ))}
                </select>
                <button type="button" className="admin-ghost-btn" onClick={() => setOpen(open === r.id ? "" : r.id)}>
                  {open === r.id ? "Хураах" : "Анкет харах"}
                </button>
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => {
                    if (!printJob(r.data, r.created_at)) setErr("Хэвлэх цонх нээгдсэнгүй. Браузерын popup зөвшөөрлийг шалгана уу.");
                    else if (r.status === "new") void setStatus(r.id, "seen");
                  }}
                >
                  🖨 Хэвлэх
                </button>
                <a className="admin-btn" href={`tel:${r.phone}`}>
                  ☎ {r.phone}
                </a>
                <button type="button" className="admin-ghost-btn" disabled={busyId === r.id} onClick={() => void remove(r.id)}>
                  Устгах
                </button>
              </div>

              {open === r.id && <JobDetail j={r.data} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function JobDetail({ j }: { j: Job }) {
  const pairs: [string, string][] = [
    ["Ургийн овог", j.surname],
    ["Эцгийн нэр, нэр", `${j.fatherName} ${j.name}`],
    ["Албан тушаал", j.position],
    ["Ажилд орох хугацаа", j.startDate],
    ["Хүсч буй цалин", j.salaryMin || j.salaryMax ? `${j.salaryMin || "—"} – ${j.salaryMax || "—"} ₮` : ""],
    ["Төрсөн газар", j.birthPlace],
    ["Үндсэн захиргаа", j.homeAdmin],
    ["Үндэс угсаа", j.ethnicity],
    ["Хүйс", j.gender === "male" ? "Эрэгтэй" : j.gender === "female" ? "Эмэгтэй" : ""],
    ["Төрсөн огноо", j.birthDate],
    ["Регистр", j.regNo],
    ["НДД №", j.socialNo],
    ["ЭМДД №", j.healthNo],
    ["Хаяг", j.address],
    ["Утас", [j.phoneMobile, j.phoneHome && `гэр: ${j.phoneHome}`, j.phoneOther && `бусад: ${j.phoneOther}`].filter(Boolean).join(" · ")],
    ["Имэйл", j.email],
    ["Яаралтай үед", j.emergencyPhone],
  ];
  const computer = computerApps
    .filter(([k]) => j.computer?.[k])
    .map(([k, label]) => `${k === "other" && j.computerOther ? j.computerOther : label}: ${skillLabels[j.computer[k] as keyof typeof skillLabels]}`);

  return (
    <div className="admin-job-detail" style={{ marginTop: 12, fontSize: 14, lineHeight: 1.5 }}>
      <dl>
        {pairs
          .filter(([, v]) => v && v.trim())
          .map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>

      {tableDefs.map((def) => {
        const rows = j.tables?.[def.id] ?? [];
        if (!rows.length) return null;
        return (
          <div key={def.id} style={{ marginTop: 12 }}>
            <b>{def.title}</b>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 6 }}>
                <thead>
                  <tr>
                    {def.columns.map((c) => (
                      <th key={c.key} style={{ textAlign: "left", padding: "4px 6px", borderBottom: "1px solid var(--line)", fontWeight: 600 }}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      {def.columns.map((c) => (
                        <td key={c.key} style={{ padding: "4px 6px", borderBottom: "1px solid var(--line)" }}>
                          {row[c.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {j.languages?.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <b>19. Гадаад хэл</b>
          <ul>
            {j.languages.map((l, i) => (
              <li key={i}>
                {l.name} ({l.years}) — сонсох: {levelLabels[l.listen as keyof typeof levelLabels] ?? "—"}, ярих:{" "}
                {levelLabels[l.speak as keyof typeof levelLabels] ?? "—"}, унших: {levelLabels[l.read as keyof typeof levelLabels] ?? "—"}, бичих:{" "}
                {levelLabels[l.write as keyof typeof levelLabels] ?? "—"}
              </li>
            ))}
          </ul>
        </div>
      )}

      {j.jobs?.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <b>20. Ажлын туршлага</b>
          {j.jobs.map((w, i) => (
            <div key={i} style={{ borderLeft: "3px solid var(--line)", paddingLeft: 10, marginTop: 8 }}>
              <div>
                <b>{w.org}</b> · {w.business} · {w.role}
              </div>
              <div>
                {w.from} – {w.to} {w.salary && `· ${w.salary} ₮`}
              </div>
              {w.duties && <div>Үүрэг: {w.duties}</div>}
              {w.achievements && <div>Амжилт: {w.achievements}</div>}
              {(w.bossName || w.bossPhone) && (
                <div>
                  Удирдлага: {w.bossName} {w.bossRole && `(${w.bossRole})`} {w.bossPhone}
                </div>
              )}
              {w.reason && <div>Гарсан шалтгаан: {w.reason}</div>}
            </div>
          ))}
        </div>
      )}

      {j.otherSkills?.length > 0 && (
        <p style={{ marginTop: 12 }}>
          <b>22. Бусад сонирхол, чадвар:</b> {j.otherSkills.join("; ")}
        </p>
      )}
      {(j.strengths || j.weaknesses) && (
        <p>
          <b>23. Давуу тал:</b> {j.strengths || "—"}
          <br />
          <b>Сул тал:</b> {j.weaknesses || "—"}
        </p>
      )}
      {computer.length > 0 && (
        <p>
          <b>24. Компьютер:</b> {computer.join("; ")}
        </p>
      )}
      {j.health && (
        <p>
          <b>25. Эрүүл мэнд:</b> {j.health}
        </p>
      )}
      {j.driving && (
        <p>
          <b>28. Жолооны эрх:</b> {j.driving === "yes" ? `Тийм · ${j.driveClasses.join(", ") || "—"} · ${j.driveYears || "—"}` : "Үгүй"}
        </p>
      )}
    </div>
  );
}

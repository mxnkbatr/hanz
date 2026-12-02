import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { getSupabase } from "../lib/supabase";
import {
  blankJob,
  blankLanguage,
  blankRowFor,
  compactJob,
  computerApps,
  driveClassList,
  emptyJob,
  jobMissing,
  levelLabels,
  skillLabels,
  tableDefs,
  type Job,
  type Level3,
  type Row,
  type Skill3,
  type TableId,
} from "../data/jobAnket";

const DRAFT_KEY = "khanz-job-draft-v1";

function loadDraft(): Job {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return { ...emptyJob(), ...JSON.parse(raw), agreed: false };
  } catch {
    /* private mode or bad JSON: start empty */
  }
  return emptyJob();
}

/** /ajil — the job application form (CV.docx) as a web form. Mongolian only. */
export function JobApply() {
  const [j, setJ] = useState<Job>(loadDraft);
  const [phase, setPhase] = useState<"form" | "sending" | "done">("form");
  const [error, setError] = useState("");
  const set = (patch: Partial<Job>) => setJ((prev) => ({ ...prev, ...patch }));

  // keep a draft on this device so a long form survives a reload
  useEffect(() => {
    if (phase !== "form") return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(j));
      } catch {
        /* storage full or blocked */
      }
    }, 400);
    return () => clearTimeout(id);
  }, [j, phase]);

  const submit = async () => {
    const missing = jobMissing(j);
    if (missing) {
      setError(missing);
      return;
    }
    setError("");
    setPhase("sending");
    const data = compactJob(j);
    const name = [j.fatherName.trim(), j.name.trim()].join(" ");
    try {
      const supabase = await getSupabase();
      const { error: err } = await supabase.from("job_applications").insert({
        name: name.slice(0, 120),
        phone: j.phoneMobile.trim().slice(0, 40),
        position: j.position.trim().slice(0, 160),
        data,
      });
      if (err) throw err;
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      setPhase("done");
      window.scrollTo({ top: 0 });
    } catch (e) {
      console.error("[job]", e);
      setError("Илгээж чадсангүй. Интернэтээ шалгаад дахин оролдоно уу, эсвэл 9999-1573 дугаарт залгана уу.");
      setPhase("form");
    }
  };

  if (phase === "done") {
    return (
      <PageShell className="page-job">
        <div className="ja-wrap">
          <div className="ja-done">
            <div className="ja-done-ico" aria-hidden>✓</div>
            <h1>Анкет амжилттай илгээгдлээ</h1>
            <p>Баярлалаа, танд амжилт хүсье. Бид таны анкетыг хянаад холбогдох болно.</p>
            <p className="ja-note">
              Ерөнхий боловсролын гэрчилгээ, их дээд сургуулийн диплом, мэргэжлийн үнэмлэхний хуулбар болон 4×3 хэмжээтэй
              цээж зургаа ярилцлагад ирэхдээ авчирна уу.
            </p>
            <Link to="/" className="ja-btn">Нүүр хуудас руу буцах</Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell className="page-job">
      <div className="ja-wrap">
        <header className="ja-head">
          <p className="ja-kicker">ХАНЗ · Хятад хэлний академи</p>
          <h1>Ажилд орохыг хүсэгчийн анкет</h1>
          <p className="ja-lead">
            <b>*</b> тэмдэгтэй талбарыг заавал бөглөнө. Бөглөсөн мэдээлэл тань энэ төхөөрөмж дээр түр хадгалагдах тул
            дараа нь үргэлжлүүлж болно.
          </p>
        </header>

        <Section title="1. Хувийн мэдээлэл">
          <Grid>
            <Field label="Ургийн овог" value={j.surname} onChange={(v) => set({ surname: v })} />
            <Field label="Эцгийн нэр" req value={j.fatherName} onChange={(v) => set({ fatherName: v })} />
            <Field label="Өөрийн нэр" req value={j.name} onChange={(v) => set({ name: v })} />
          </Grid>
          <Grid>
            <Field label="Сонирхож буй албан тушаал" req wide value={j.position} onChange={(v) => set({ position: v })} />
            <Field label="Ажилд орох боломжтой хугацаа" value={j.startDate} onChange={(v) => set({ startDate: v })} ph="Жишээ нь: 2027.01.05-аас" />
          </Grid>
          <Grid>
            <Field label="Хүсч буй цалин — доод (₮)" value={j.salaryMin} onChange={(v) => set({ salaryMin: v })} numeric />
            <Field label="Хүсч буй цалин — дээд (₮)" value={j.salaryMax} onChange={(v) => set({ salaryMax: v })} numeric />
          </Grid>
          <Grid>
            <Field label="Төрсөн газар" value={j.birthPlace} onChange={(v) => set({ birthPlace: v })} />
            <Field label="Үндсэн захиргаа" value={j.homeAdmin} onChange={(v) => set({ homeAdmin: v })} />
            <Field label="Үндэс угсаа" value={j.ethnicity} onChange={(v) => set({ ethnicity: v })} />
          </Grid>
          <Grid>
            <Choice label="Хүйс" req>
              {(["male", "female"] as const).map((g) => (
                <Pill key={g} on={j.gender === g} onClick={() => set({ gender: g })}>
                  {g === "male" ? "Эрэгтэй" : "Эмэгтэй"}
                </Pill>
              ))}
            </Choice>
            <Field label="Төрсөн он, сар, өдөр" req type="date" value={j.birthDate} onChange={(v) => set({ birthDate: v })} />
          </Grid>
          <Grid>
            <Field label="Регистрийн дугаар" req value={j.regNo} onChange={(v) => set({ regNo: v.toUpperCase() })} ph="УБ00000000" max={12} />
            <Field label="НДД №" value={j.socialNo} onChange={(v) => set({ socialNo: v })} />
            <Field label="ЭМДД №" value={j.healthNo} onChange={(v) => set({ healthNo: v })} />
          </Grid>
          <Field label="Гэрийн хаяг" req area value={j.address} onChange={(v) => set({ address: v })} ph="Дүүрэг, хороо, байр, тоот" />
          <Grid>
            <Field label="Утас (гэр)" type="tel" value={j.phoneHome} onChange={(v) => set({ phoneHome: v })} />
            <Field label="Утас (гар)" req type="tel" value={j.phoneMobile} onChange={(v) => set({ phoneMobile: v })} />
            <Field label="Утас (бусад)" type="tel" value={j.phoneOther} onChange={(v) => set({ phoneOther: v })} />
          </Grid>
          <Grid>
            <Field label="Имэйл" type="email" value={j.email} onChange={(v) => set({ email: v })} />
            <Field label="Яаралтай үед холбоо барих хүний утас" req type="tel" value={j.emergencyPhone} onChange={(v) => set({ emergencyPhone: v })} />
          </Grid>
        </Section>

        <TableSection id="family" j={j} setJ={setJ} />
        <TableSection id="relatives" j={j} setJ={setJ} />
        <TableSection id="education" j={j} setJ={setJ} req />
        <TableSection id="trainings" j={j} setJ={setJ} />

        <Section title="19. Гадаад хэлний мэдлэг">
          {j.languages.map((l, i) => {
            const setL = (patch: Partial<typeof l>) =>
              set({ languages: j.languages.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
            return (
              <div className="ja-card" key={i}>
                <div className="ja-card-head">
                  <b>{i + 1}</b>
                  {j.languages.length > 1 && (
                    <button type="button" className="ja-x" onClick={() => set({ languages: j.languages.filter((_, k) => k !== i) })}>
                      Устгах
                    </button>
                  )}
                </div>
                <Grid>
                  <Field label="Гадаад хэлний нэр" value={l.name} onChange={(v) => setL({ name: v })} ph="Хятад, англи…" />
                  <Field label="Үзсэн хугацаа" value={l.years} onChange={(v) => setL({ years: v })} ph="2 жил" />
                </Grid>
                {(
                  [
                    ["listen", "Сонсож ойлгох"],
                    ["speak", "Өөрөө ярих"],
                    ["read", "Уншиж ойлгох"],
                    ["write", "Бичиж орчуулах"],
                  ] as const
                ).map(([k, label]) => (
                  <Choice key={k} label={label} inline>
                    {(Object.keys(levelLabels) as Exclude<Level3, "">[]).map((lv) => (
                      <Pill key={lv} on={l[k] === lv} onClick={() => setL({ [k]: lv } as Partial<typeof l>)}>
                        {levelLabels[lv]}
                      </Pill>
                    ))}
                  </Choice>
                ))}
              </div>
            );
          })}
          {j.languages.length < 6 && (
            <button type="button" className="ja-add" onClick={() => set({ languages: [...j.languages, blankLanguage()] })}>
              + Хэл нэмэх
            </button>
          )}
        </Section>

        <Section title="20. Таны ажлын туршлага" hint="Одоо эрхэлж буй ажлаасаа эхлэн бөглөнө үү">
          {j.jobs.map((w, i) => {
            const setW = (patch: Partial<typeof w>) => set({ jobs: j.jobs.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
            return (
              <div className="ja-card" key={i}>
                <div className="ja-card-head">
                  <b>{i + 1}</b>
                  {j.jobs.length > 1 && (
                    <button type="button" className="ja-x" onClick={() => set({ jobs: j.jobs.filter((_, k) => k !== i) })}>
                      Устгах
                    </button>
                  )}
                </div>
                <Grid>
                  <Field label="Байгууллагын нэр" value={w.org} onChange={(v) => setW({ org: v })} />
                  <Field label="Бизнесийн төрөл" value={w.business} onChange={(v) => setW({ business: v })} />
                  <Field label="Эрхэлж байсан албан тушаал" value={w.role} onChange={(v) => setW({ role: v })} />
                </Grid>
                <Grid>
                  <Field label="Ажилд орсон он, сар" value={w.from} onChange={(v) => setW({ from: v })} ph="2021.03" />
                  <Field label="Ажлаас гарсан он, сар" value={w.to} onChange={(v) => setW({ to: v })} ph="2024.08" />
                  <Field label="Сарын цалин (₮)" value={w.salary} onChange={(v) => setW({ salary: v })} numeric />
                </Grid>
                <Field label="Таны ажлын үндсэн үүргүүд" area value={w.duties} onChange={(v) => setW({ duties: v })} />
                <Field label="Таны гаргаж байсан амжилтууд" area value={w.achievements} onChange={(v) => setW({ achievements: v })} />
                <p className="ja-sub">Байгууллагын удирдах албан тушаалтан</p>
                <Grid>
                  <Field label="Нэр" value={w.bossName} onChange={(v) => setW({ bossName: v })} />
                  <Field label="Албан тушаал" value={w.bossRole} onChange={(v) => setW({ bossRole: v })} />
                  <Field label="Утас" type="tel" value={w.bossPhone} onChange={(v) => setW({ bossPhone: v })} />
                </Grid>
                <Field label="Ажлаас гарсан шалтгаан" area value={w.reason} onChange={(v) => setW({ reason: v })} />
              </div>
            );
          })}
          {j.jobs.length < 6 && (
            <button type="button" className="ja-add" onClick={() => set({ jobs: [...j.jobs, blankJob()] })}>
              + Ажлын туршлага нэмэх
            </button>
          )}
        </Section>

        <TableSection id="references" j={j} setJ={setJ} />

        <Section
          title="22. Үндсэн мэргэжлээсээ гадна ямар чиглэлийн ажил хийх сонирхолтой, чадвар туршлагатай вэ?"
          hint="Жишээ нь: инженерээс гадна хангамжийн асуудлыг бүрэн хариуцаж чадна гэх мэт"
        >
          <Grid>
            {j.otherSkills.map((s, i) => (
              <Field
                key={i}
                label={`${i + 1}.`}
                value={s}
                onChange={(v) => set({ otherSkills: j.otherSkills.map((x, k) => (k === i ? v : x)) })}
              />
            ))}
          </Grid>
        </Section>

        <Section title="23. Таны давуу ба сул тал">
          <Grid>
            <Field label="Таны давуу тал" area value={j.strengths} onChange={(v) => set({ strengths: v })} />
            <Field label="Таны сул тал" area value={j.weaknesses} onChange={(v) => set({ weaknesses: v })} />
          </Grid>
        </Section>

        <Section title="24. Компьютерийн программ дээр ажиллах таны чадвар">
          {computerApps.map(([k, label]) => (
            <Choice key={k} label={label} inline>
              {(Object.keys(skillLabels) as Exclude<Skill3, "">[]).map((lv) => (
                <Pill key={lv} on={j.computer[k] === lv} onClick={() => set({ computer: { ...j.computer, [k]: lv } })}>
                  {skillLabels[lv]}
                </Pill>
              ))}
            </Choice>
          ))}
          {j.computer.other && (
            <Field label="Бусад программын нэр" value={j.computerOther} onChange={(v) => set({ computerOther: v })} ph="SPSS, Photoshop…" />
          )}
        </Section>

        <Section title="25. Эрүүл мэндийн хувьд анхаарах ямар нэгэн зовиуртай эсэх">
          <Field label="Хариулт" area value={j.health} onChange={(v) => set({ health: v })} ph="Байхгүй бол «Үгүй» гэж бичнэ үү" />
        </Section>

        <TableSection id="arts" j={j} setJ={setJ} />
        <TableSection id="awards" j={j} setJ={setJ} />

        <Section title="28. Та жолооны эрхтэй юу?">
          <Choice label="Жолооны эрхтэй эсэх" inline>
            {(["yes", "no"] as const).map((v) => (
              <Pill key={v} on={j.driving === v} onClick={() => set({ driving: v, ...(v === "no" ? { driveClasses: [], driveYears: "" } : {}) })}>
                {v === "yes" ? "Тийм" : "Үгүй"}
              </Pill>
            ))}
          </Choice>
          {j.driving === "yes" && (
            <>
              <Choice label="Ангилал" inline>
                {driveClassList.map((c) => (
                  <Pill
                    key={c}
                    on={j.driveClasses.includes(c)}
                    onClick={() =>
                      set({ driveClasses: j.driveClasses.includes(c) ? j.driveClasses.filter((x) => x !== c) : [...j.driveClasses, c] })
                    }
                  >
                    {c}
                  </Pill>
                ))}
              </Choice>
              <Field label="Хэдэн жил машин барьж байна вэ?" value={j.driveYears} onChange={(v) => set({ driveYears: v })} />
            </>
          )}
        </Section>

        <section className="ja-section ja-final">
          <p className="ja-legal">
            Анкетад ерөнхий боловсролын гэрчилгээ, их дээд сургуулийн диплом, мэргэжлийн үнэмлэхний хуулбарыг хавсаргана
            (ярилцлагад ирэхдээ авчирна уу). Компанийн зүгээс өргөдлийг тань хүлээн авснаар таны өмнө хууль тогтоомжид
            зааснаас бусад ямар нэгэн хариуцлага хүлээхгүй бөгөөд энэхүү анкетыг буцаан олгохгүй. Мэдээлэл тань манай
            хүний нөөцийн санд хадгалагдана.
          </p>
          <label className={`ja-agree${j.agreed ? " is-on" : ""}`}>
            <input type="checkbox" checked={j.agreed} onChange={(e) => set({ agreed: e.target.checked })} />
            <span>Дээрх мэдээллийг үнэн зөв бөглөсөн бөгөөд дээрх нөхцөлийг зөвшөөрч байна.</span>
          </label>
          {error && (
            <p className="ja-error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="ja-btn ja-submit" onClick={submit} disabled={phase === "sending"}>
            {phase === "sending" ? "Илгээж байна…" : "Анкет илгээх"}
          </button>
        </section>
      </div>
    </PageShell>
  );
}

function TableSection({ id, j, setJ, req }: { id: TableId; j: Job; setJ: (f: (p: Job) => Job) => void; req?: boolean }) {
  const def = tableDefs.find((d) => d.id === id)!;
  const rows = j.tables[id];
  const setRows = (next: Row[]) => setJ((p) => ({ ...p, tables: { ...p.tables, [id]: next } }));
  return (
    <Section title={def.title} hint={def.hint} req={req}>
      {rows.map((r, i) => (
        <div className="ja-card" key={i}>
          <div className="ja-card-head">
            <b>{i + 1}</b>
            {rows.length > def.min && (
              <button type="button" className="ja-x" onClick={() => setRows(rows.filter((_, k) => k !== i))}>
                Устгах
              </button>
            )}
          </div>
          <div className="ja-grid">
            {def.columns.map((c) => (
              <Field
                key={c.key}
                label={c.label}
                wide={c.wide}
                ph={c.ph}
                value={r[c.key]}
                onChange={(v) => setRows(rows.map((x, k) => (k === i ? { ...x, [c.key]: v } : x)))}
              />
            ))}
          </div>
        </div>
      ))}
      {rows.length < def.max && (
        <button type="button" className="ja-add" onClick={() => setRows([...rows, blankRowFor(id)])}>
          + Мөр нэмэх
        </button>
      )}
    </Section>
  );
}

function Section({ title, hint, req, children }: { title: string; hint?: string; req?: boolean; children: ReactNode }) {
  return (
    <section className="ja-section">
      <h2>
        {title}
        {req && <i className="ja-req">*</i>}
      </h2>
      {hint && <p className="ja-hint">{hint}</p>}
      {children}
    </section>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="ja-grid">{children}</div>;
}

function Field({
  label,
  value,
  onChange,
  req,
  type = "text",
  ph,
  area,
  wide,
  numeric,
  max = 300,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  req?: boolean;
  type?: string;
  ph?: string;
  area?: boolean;
  wide?: boolean;
  numeric?: boolean;
  max?: number;
}) {
  return (
    <label className={`ja-field${wide || area ? " is-wide" : ""}`}>
      <span>
        {label}
        {req && <i className="ja-req">*</i>}
      </span>
      {area ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={ph} rows={3} maxLength={1500} />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(numeric ? e.target.value.replace(/[^\d\s,.]/g, "") : e.target.value)}
          placeholder={ph}
          maxLength={max}
          inputMode={numeric ? "numeric" : type === "tel" ? "tel" : type === "email" ? "email" : undefined}
        />
      )}
    </label>
  );
}

function Choice({ label, req, inline, children }: { label: string; req?: boolean; inline?: boolean; children: ReactNode }) {
  return (
    <fieldset className={`ja-choice${inline ? " is-inline" : ""}`}>
      <legend>
        {label}
        {req && <i className="ja-req">*</i>}
      </legend>
      <div className="ja-pills">{children}</div>
    </fieldset>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`ja-pill${on ? " is-on" : ""}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

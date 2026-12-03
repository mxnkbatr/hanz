import { useEffect, useState } from "react";
import { anketLines, emptyAnket, personalMissing, questionsMissing } from "../data/anket";
import { formatPrice } from "../data/content";
import {
  hskLevelChoices,
  kidsLevelChoices,
  plansForLevel,
  programFromInterest,
  programs,
  type Choice,
  type Program,
} from "../data/enroll";
import { useI18n } from "../i18n/I18nContext";
import type { CourseLive, TeamMemberCms } from "../lib/cms";
import { loc } from "../lib/i18nText";
import { checkQpayPaid, requestQpayInvoice, type QpayInvoice } from "../lib/qpay";
import { useSiteContent } from "../lib/SiteContentContext";
import { getSupabase } from "../lib/supabase";
import { hapticLight } from "../lib/native";
import { AnketPersonal, AnketQuestions } from "./AnketForm";
import { SafeImage } from "./SafeImage";
import { MemberAvatar } from "./TeachersSection";

type Step = "program" | "details" | "you" | "anket" | "pay" | "confirm";
type Phase = "form" | "sending" | "paying" | "pay_fail" | "paid" | "done";

/** Columns from supabase/enrollments-v2.sql; dropped on retry if the DB doesn't have them yet. */
const V2_COLUMNS = ["hsk_level", "schedule", "plan", "plan_price", "child_name", "anket"] as const;

/** Only courses have a details screen (level, teachers); everything else goes straight to the form. */
const firstStepOf = (programId: string): Step =>
  programs.find((p) => p.id === programId)?.kind === "course" ? "details" : "you";

/** The course page behind a programme: the HSK class shows the chosen level (HSK 1 until one is picked). */
const courseIdOf = (programId: string, level = "") =>
  programId === "intensive" ? (/^hsk[1-6]$/.test(level) ? level : "hsk1") : programId;

/**
 * App-style enrollment: programme → details (teachers, advantages, level,
 * schedule) → your details → payment plan → confirm, then QPay. Starting from a
 * course or HSK card skips the first screen.
 */
export function EnrollWizard({
  defaultInterest,
  defaultLevel = "",
  context,
}: {
  defaultInterest?: string | null;
  defaultLevel?: string;
  /** Extra line saved at the top of the lead message, e.g. the chosen university. */
  context?: string;
}) {
  const { t } = useI18n();
  const { coursesLive, teamLive } = useSiteContent();
  const startProgram = defaultInterest ? programFromInterest(defaultInterest) : "";

  const [programId, setProgramId] = useState(startProgram);
  const [level, setLevel] = useState(defaultLevel);
  // Arriving from a level page (HSK 2 → Enrol) the level is already known: show it, don't ask again.
  const [levelFixed, setLevelFixed] = useState(Boolean(defaultLevel));
  const [schedule, setSchedule] = useState("");
  const [plan, setPlan] = useState("");
  const [you, setYou] = useState({ name: "", phone: "", childName: "", childAge: "", note: "" });
  const [anket, setAnket] = useState(emptyAnket);
  const [step, setStep] = useState<Step>(startProgram ? firstStepOf(startProgram) : "program");
  const [phase, setPhase] = useState<Phase>("form");
  const [error, setError] = useState("");
  const [invoice, setInvoice] = useState<QpayInvoice | null>(null);
  const [leadId, setLeadId] = useState("");
  const [payBusy, setPayBusy] = useState(false);

  const program = programs.find((p) => p.id === programId);
  const isKids = program?.levels === "kids";
  const isCourse = program?.kind === "course";
  // The academy's student form, for the HSK class and university applications.
  const useAnket = Boolean(program) && !isKids && (isCourse || program?.id === "university");
  const applicantName = useAnket ? `${anket.surname.trim()} ${anket.name.trim()}` : you.name.trim();
  const applicantPhone = useAnket ? anket.phone.trim() : you.phone.trim();
  const levelChoices: Choice[] =
    program?.levels === "hsk" ? hskLevelChoices : isKids ? kidsLevelChoices : [];
  const levelId = levelChoices.some((c) => c.id === level) ? level : "";
  const course = program && coursesLive.find((c) => c.id === courseIdOf(program.id, levelId));
  const plans = plansForLevel(program, levelId);
  const scheduleId =
    program?.schedules.length === 1
      ? program.schedules[0].id
      : program?.schedules.some((s) => s.id === schedule)
        ? schedule
        : "";
  const planMeta = plans.length === 1 ? plans[0] : plans.find((p) => p.id === plan);
  const discount =
    course?.discountPercent != null && course.discountPercent > 0 ? course.discountPercent : 0;
  const chargeOf = (amount: number) =>
    discount > 0 ? Math.round(amount * (1 - discount / 100)) : amount;
  const charge = planMeta ? chargeOf(planMeta.amount) : 0;
  const label = (c: Choice) => (c.labelKey.startsWith("HSK") ? c.labelKey : t(c.labelKey));

  // Short leads (travel / consult): just the contact form — no confirm screen.
  const needsConfirm = useAnket || plans.length > 0;
  // Deep links (?interest=…) skip the programme picker so the count starts at 1.
  const steps: Step[] = [
    ...(startProgram ? [] : (["program"] as Step[])),
    ...(isCourse ? (["details"] as Step[]) : []),
    "you",
    ...(useAnket ? (["anket"] as Step[]) : []),
    ...(plans.length ? (["pay"] as Step[]) : []),
    ...(needsConfirm ? (["confirm"] as Step[]) : []),
  ];
  const index = Math.max(0, steps.indexOf(step));
  const isLast = index >= steps.length - 1;

  /** What still blocks "Continue" on this screen (empty = ready). */
  const missing = (() => {
    if (step === "program") return program ? "" : t("wz_pick");
    if (step === "details") {
      if (levelChoices.length && !levelId) return t("wz_pick_level");
      if ((program?.schedules.length ?? 0) > 1 && !scheduleId) return t("wz_pick_schedule");
      return "";
    }
    if (step === "you" && useAnket) return personalMissing(anket) && t(personalMissing(anket));
    if (step === "anket") return questionsMissing(anket, isCourse) && t(questionsMissing(anket, isCourse));
    if (step === "you") {
      if (!you.name.trim() || you.phone.trim().length < 6) return t("wz_fill_contact");
      if (isKids && (!you.childName.trim() || !you.childAge.trim())) return t("wz_fill_child");
      return "";
    }
    if (step === "pay") return planMeta ? "" : t("wz_pick_plan");
    return "";
  })();

  const go = (delta: number) => {
    setError("");
    const next = steps[index + delta];
    if (next) {
      setStep(next);
      void hapticLight();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // While the QR is on screen, ask every 5 s whether the payment went through.
  useEffect(() => {
    if (phase !== "paying" || !leadId) return;
    const timer = window.setInterval(async () => {
      if (await checkQpayPaid(leadId, "enroll")) setPhase("paid");
    }, 5000);
    return () => window.clearInterval(timer);
  }, [phase, leadId]);

  async function submit() {
    if (!program) return;
    setPhase("sending");
    setError("");
    const id = crypto.randomUUID();
    const levelLabel = levelChoices.find((c) => c.id === levelId);
    const scheduleLabel = program.schedules.find((s) => s.id === scheduleId);
    const message = [
      context,
      `${t("enroll_program")}: ${t(program.labelKey)}`,
      isKids ? `${t("kids_form_child")}: ${you.childName.trim()} (${you.childAge.trim()})` : "",
      levelLabel ? `${t("enroll_level")}: ${label(levelLabel)}` : "",
      scheduleLabel ? `${t("enroll_schedule")}: ${t(scheduleLabel.labelKey)}` : "",
      planMeta
        ? `${t("enroll_plan")}: ${t(planMeta.labelKey)} · ${formatPrice(charge)}${
            discount > 0 ? ` (−${discount}%)` : ""
          }`
        : "",
      ...(useAnket ? anketLines(anket, t, isCourse) : []),
      useAnket ? "" : you.note.trim(),
    ]
      .filter(Boolean)
      .join("\n");

    const base = {
      id,
      name: applicantName,
      phone: applicantPhone,
      kind: program.kind,
      interest: program.id,
      child_age: isKids ? you.childAge.trim() || null : null,
      message,
    };
    const structured = {
      hsk_level: levelId || null,
      schedule: (useAnket && isCourse ? anket.schedule : scheduleId) || null,
      plan: planMeta?.id ?? null,
      plan_price: charge > 0 ? charge : null,
      child_name: isKids ? you.childName.trim() || null : null,
      anket: useAnket ? anket : null,
    };

    const supabase = await getSupabase();
    let { error: err } = await supabase.from("enrollments").insert({ ...base, ...structured });
    // Older DBs may lack `anket` / some v2 columns — keep plan + price so QPay still works.
    if (err && V2_COLUMNS.some((c) => err!.message.includes(c))) {
      const { anket: _a, ...withoutAnket } = structured;
      ({ error: err } = await supabase.from("enrollments").insert({ ...base, ...withoutAnket }));
    }
    if (err && V2_COLUMNS.some((c) => err!.message.includes(c))) {
      ({ error: err } = await supabase
        .from("enrollments")
        .insert({ ...base, plan: structured.plan, plan_price: structured.plan_price }));
    }
    if (err) {
      console.error("[enroll]", err);
      setError(t("form_err"));
      setPhase("form");
      return;
    }
    setLeadId(id);
    void hapticLight();

    if (!planMeta || charge <= 0) {
      setPhase("done");
      return;
    }
    await openQpay(id);
  }

  async function openQpay(id: string) {
    setError("");
    setPayBusy(true);
    try {
      const { invoice: inv, error: qerr } = await requestQpayInvoice(id, "enroll");
      if (qerr === "already_paid") {
        setPhase("paid");
        return;
      }
      if (inv) {
        setInvoice(inv);
        setPhase("paying");
        return;
      }
      console.error("[enroll qpay]", qerr);
      setError(t("wz_pay_fail"));
      setPhase("pay_fail");
    } finally {
      setPayBusy(false);
    }
  }

  /* ── After sending ── */
  if (phase === "pay_fail" && leadId) {
    return (
      <section className="wz wz-pay">
        <h2 className="wz-title">{t("wz_pay_title")}</h2>
        <p className="wz-lead">{t("wz_pay_fail")}</p>
        {charge > 0 && <p className="wz-amount">{formatPrice(charge)}</p>}
        {error && <p className="form-err">{error}</p>}
        <div className="wz-actions">
          <button
            type="button"
            className="btn btn-seal"
            disabled={payBusy}
            onClick={() => void openQpay(leadId)}
          >
            <span>{payBusy ? t("form_sending") : t("wz_pay_retry")}</span>
          </button>
          <button type="button" className="btn hsk-btn-ghost" onClick={() => setPhase("done")}>
            <span>{t("wz_pay_later")}</span>
          </button>
        </div>
      </section>
    );
  }

  if (phase === "paying" && invoice) {
    return (
      <section className="wz wz-pay">
        <h2 className="wz-title">{t("wz_pay_title")}</h2>
        <p className="wz-lead">{t("wz_pay_lead")}</p>
        <p className="wz-amount">{formatPrice(invoice.amount)}</p>

        {invoice.urls.length > 0 && (
          <div className="ck-pay-block">
            <h3>{t("ck_pay_app")}</h3>
            <p>{t("ck_pay_app_d")}</p>
            <ul className="wz-banks ck-banks">
              {invoice.urls.map((u) => (
                <li key={u.link}>
                  <a href={u.link}>
                    <img src={u.logo} alt="" loading="lazy" />
                    <span>{u.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="ck-pay-block">
          <h3>{t("ck_pay_qr")}</h3>
          <p>{t("ck_pay_qr_d")}</p>
          <img className="wz-qr ck-qr" src={`data:image/png;base64,${invoice.qr_image}`} alt="QPay QR" />
        </div>

        <p className="wz-waiting ck-waiting" role="status">
          <span className="ck-spinner" aria-hidden />
          {t("ck_auto")}
        </p>
        <div className="wz-actions">
          <button
            type="button"
            className="btn btn-seal"
            onClick={async () => {
              if (await checkQpayPaid(leadId, "enroll")) setPhase("paid");
            }}
          >
            <span>{t("wz_pay_check")}</span>
          </button>
          <button type="button" className="btn hsk-btn-ghost" onClick={() => setPhase("done")}>
            <span>{t("wz_pay_later")}</span>
          </button>
        </div>
      </section>
    );
  }

  if (phase === "paid" || phase === "done") {
    return (
      <section className="wz wz-done">
        <span className="wz-done-mark" aria-hidden>
          ✓
        </span>
        <h2 className="wz-title">{phase === "paid" ? t("wz_paid_title") : t("form_success_title")}</h2>
        <p className="wz-lead">
          {phase === "paid"
            ? t("wz_paid_msg")
            : planMeta
              ? t("wz_nopay_msg")
              : t("wz_done_msg")}
        </p>
        {phase === "done" && planMeta && leadId && (
          <div className="wz-actions">
            <button type="button" className="btn btn-seal" onClick={() => void openQpay(leadId)}>
              <span>{t("wz_pay_retry")}</span>
            </button>
          </div>
        )}
      </section>
    );
  }

  /* ── The five screens ── */
  return (
    <section className="wz enroll-form">
      {steps.length > 1 && (
        <header className="wz-head">
          <ol className="wz-progress" aria-label={`${index + 1} / ${steps.length}`}>
            {steps.map((s, i) => (
              <li key={s} className={i <= index ? "is-on" : undefined} />
            ))}
          </ol>
          <p className="wz-count">
            {index + 1} / {steps.length} · {t(`wz_step_${step}`)}
          </p>
        </header>
      )}

      {step === "program" && (
        <div className="wz-programs">
          {programs.map((p) => (
            <ProgramCard
              key={p.id}
              program={p}
              course={coursesLive.find((c) => c.id === courseIdOf(p.id))}
              active={p.id === programId}
              onPick={() => {
                setProgramId(p.id);
                setLevel("");
                setLevelFixed(false);
                setSchedule("");
                setPlan("");
              }}
            />
          ))}
        </div>
      )}

      {step === "details" && program && (
        <div className="wz-details">
          <div className="wz-course">
            {course && (
              <span className="wz-course-media">
                <SafeImage src={course.poster || course.image} alt="" />
              </span>
            )}
            <div>
              <h2 className="wz-title">{t(program.labelKey)}</h2>
              {course?.unitKey && (levelChoices.length === 0 || levelId) && <p className="wz-lead">{t(course.unitKey)}</p>}
            </div>
          </div>

          {/* A level's points only once a level is picked: before that they would be HSK 1's. */}
          {course?.highlights && course.highlights.length > 0 && (levelChoices.length === 0 || levelId) && (
            <ul className="wz-points">
              {course.highlights.map((h) => (
                <li key={h}>{t(h)}</li>
              ))}
            </ul>
          )}

          <TeacherStrip course={course} team={teamLive} />

          {levelChoices.length > 0 && levelFixed && levelId ? (
            <p className="enroll-fixed">
              <span>{t("enroll_level")}</span>
              <strong>{label(levelChoices.find((c) => c.id === levelId)!)}</strong>
              <button type="button" className="enroll-change" onClick={() => setLevelFixed(false)}>
                {t("wz_change")}
              </button>
            </p>
          ) : levelChoices.length > 0 && (
            <fieldset className="enroll-choices">
              <legend>{t("enroll_level")}</legend>
              {levelChoices.map((c) => (
                <label key={c.id} className={`enroll-chip${levelId === c.id ? " is-on" : ""}`}>
                  <input type="radio" name="level" checked={levelId === c.id} onChange={() => setLevel(c.id)} />
                  <span>{label(c)}</span>
                </label>
              ))}
            </fieldset>
          )}

          {program.schedules.length === 1 && (
            <p className="enroll-fixed">
              <span>{t("enroll_schedule")}</span>
              <strong>{t(program.schedules[0].labelKey)}</strong>
            </p>
          )}
          {program.schedules.length > 1 && (
            <fieldset className="enroll-choices is-stacked">
              <legend>{t("enroll_schedule")}</legend>
              {program.schedules.map((s) => (
                <label key={s.id} className={`enroll-chip${scheduleId === s.id ? " is-on" : ""}`}>
                  <input type="radio" name="schedule" checked={scheduleId === s.id} onChange={() => setSchedule(s.id)} />
                  <span>{t(s.labelKey)}</span>
                </label>
              ))}
            </fieldset>
          )}
        </div>
      )}

      {step === "you" && useAnket && <AnketPersonal value={anket} onChange={setAnket} />}

      {step === "anket" && <AnketQuestions value={anket} onChange={setAnket} isCourse={isCourse} />}

      {step === "you" && !useAnket && program && (
        <div className="wz-fields consult-form">
          <p className="enroll-fixed">
            <span>{t("enroll_program")}</span>
            <strong>{t(program.labelKey)}</strong>
          </p>
          <label>
            <span>{isKids ? t("kids_form_parent") : t("form_name")}</span>
            <input
              value={you.name}
              onChange={(e) => setYou({ ...you, name: e.target.value })}
              autoComplete="name"
              maxLength={80}
            />
          </label>
          <label>
            <span>{t("form_phone")}</span>
            <input
              value={you.phone}
              onChange={(e) => setYou({ ...you, phone: e.target.value })}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
            />
          </label>
          {isKids && (
            <>
              <label>
                <span>{t("kids_form_child")}</span>
                <input
                  value={you.childName}
                  onChange={(e) => setYou({ ...you, childName: e.target.value })}
                  maxLength={80}
                />
              </label>
              <label>
                <span>{t("form_child_age")}</span>
                <input
                  value={you.childAge}
                  onChange={(e) => setYou({ ...you, childAge: e.target.value })}
                  inputMode="numeric"
                  placeholder="7–14"
                  maxLength={10}
                />
              </label>
            </>
          )}
          <label>
            <span>{t("form_msg")}</span>
            <textarea
              value={you.note}
              onChange={(e) => setYou({ ...you, note: e.target.value })}
              rows={3}
              maxLength={1000}
            />
          </label>
        </div>
      )}

      {step === "pay" && program && (
        <div className="wz-plans">
          <fieldset className="enroll-choices enroll-plans">
            <legend>{t("enroll_plan")}</legend>
            {plans.map((p) => {
              const sale = chargeOf(p.amount);
              return (
                <label key={p.id} className={`enroll-plan${planMeta?.id === p.id ? " is-on" : ""}`}>
                  <input type="radio" name="plan" checked={planMeta?.id === p.id} onChange={() => setPlan(p.id)} />
                  <span>{t(p.labelKey)}</span>
                  <strong className={sale < p.amount ? "cd-price-sale" : undefined}>
                    {sale < p.amount ? (
                      <>
                        <s>{formatPrice(p.amount)}</s>
                        {formatPrice(sale)}
                      </>
                    ) : (
                      formatPrice(p.amount)
                    )}
                  </strong>
                </label>
              );
            })}
          </fieldset>
          <p className="wz-note">{t("wz_qpay_note")}</p>
        </div>
      )}

      {step === "confirm" && program && (
        <dl className="wz-summary">
          <div>
            <dt>{t("enroll_program")}</dt>
            <dd>{t(program.labelKey)}</dd>
          </div>
          {levelId && (
            <div>
              <dt>{t("enroll_level")}</dt>
              <dd>{label(levelChoices.find((c) => c.id === levelId)!)}</dd>
            </div>
          )}
          {useAnket && isCourse && anket.schedule ? (
            <div>
              <dt>{t("enroll_schedule")}</dt>
              <dd>{anket.schedule === "other" ? anket.scheduleOther : t(`ak_sch_${anket.schedule}`)}</dd>
            </div>
          ) : (
            scheduleId && (
              <div>
                <dt>{t("enroll_schedule")}</dt>
                <dd>{t(program.schedules.find((s) => s.id === scheduleId)!.labelKey)}</dd>
              </div>
            )
          )}
          <div>
            <dt>{isKids ? t("kids_form_parent") : t("form_name")}</dt>
            <dd>
              {applicantName} · {applicantPhone}
            </dd>
          </div>
          {isKids && (
            <div>
              <dt>{t("kids_form_child")}</dt>
              <dd>
                {you.childName} ({you.childAge})
              </dd>
            </div>
          )}
          {planMeta && (
            <div>
              <dt>{t("enroll_plan")}</dt>
              <dd>
                {t(planMeta.labelKey)} ·{" "}
                <strong className={charge < planMeta.amount ? "cd-price-sale" : undefined}>
                  {charge < planMeta.amount ? (
                    <>
                      <s>{formatPrice(planMeta.amount)}</s>
                      {formatPrice(charge)}
                    </>
                  ) : (
                    formatPrice(charge)
                  )}
                </strong>
              </dd>
            </div>
          )}
          {!planMeta && <p className="wz-note">{t("wz_no_payment")}</p>}
        </dl>
      )}

      {error && <p className="form-err">{error}</p>}

      <footer className="wz-foot">
        {index > 0 ? (
          <button type="button" className="btn hsk-btn-ghost" onClick={() => go(-1)}>
            <span>{t("wz_back")}</span>
          </button>
        ) : program ? (
          <p className="wz-foot-picked">
            <span>{t("wz_picked")}</span>
            <strong>{t(program.labelKey)}</strong>
          </p>
        ) : (
          <span />
        )}
        {planMeta && step !== "program" && (
          <p className="wz-foot-total">
            <span>{t("enroll_total")}</span>
            <strong>{formatPrice(charge)}</strong>
          </p>
        )}
        {isLast || step === "confirm" ? (
          <button
            type="button"
            className="btn btn-seal"
            disabled={phase === "sending" || payBusy}
            onClick={() => {
              if (missing) {
                setError(missing);
                return;
              }
              void submit();
            }}
          >
            <span>
              {phase === "sending" || payBusy
                ? t("form_sending")
                : planMeta
                  ? t("wz_submit_pay")
                  : t("wz_submit")}
            </span>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-seal"
            onClick={() => (missing ? setError(missing) : go(1))}
          >
            <span>{t("wz_next")}</span>
          </button>
        )}
      </footer>
    </section>
  );
}

function ProgramCard({
  program,
  course,
  active,
  onPick,
}: {
  program: Program;
  course?: CourseLive;
  active: boolean;
  onPick: () => void;
}) {
  const { t } = useI18n();
  const { travelLive } = useSiteContent();
  const from = program.plans.length ? Math.min(...program.plans.map((p) => p.amount)) : 0;
  // A photo for every option where the site has one (course, trip, study abroad).
  const trip = program.kind === "travel" ? travelLive.find((x) => `travel_${x.id}` === program.id) : undefined;
  const image =
    course?.image ?? trip?.image ?? (program.id === "university" ? "/images/hero-palace.webp" : "");
  const sub = program.schedules.length > 0 ? t(program.schedules[0].labelKey) : t(`wz_sub_${program.id}`);
  return (
    <button type="button" className={`wz-program${active ? " is-on" : ""}`} onClick={onPick} aria-pressed={active}>
      <span className={`wz-program-media${image ? "" : " is-icon"}`}>
        {image ? (
          <SafeImage src={image} alt="" />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 3.5 13.5" />
            <path d="M8 8.5h8M8 11.5h5" />
          </svg>
        )}
      </span>
      <span className="wz-program-body">
        <strong>{t(program.labelKey)}</strong>
        {sub && <small>{sub}</small>}
        {from > 0 && (
          <em>
            {program.plans.length > 1 ? t("wz_from").replace("{p}", formatPrice(from)) : formatPrice(from)}
          </em>
        )}
      </span>
      <span className="wz-program-tick" aria-hidden>
        <svg viewBox="0 0 24 24">
          <path d="M6 12.5l4 4 8-9" />
        </svg>
      </span>
    </button>
  );
}

/** Small teacher row for the details screen. */
function TeacherStrip({ course, team }: { course?: CourseLive; team: TeamMemberCms[] }) {
  const { t, lang } = useI18n();
  const members = (course?.teacherIds ?? [])
    .map((id) => team.find((m) => m.id === id))
    .filter((m): m is TeamMemberCms => Boolean(m));
  if (!members.length) return null;
  return (
    <div className="wz-teachers">
      <p className="wz-label">{t("course_teachers")}</p>
      <ul>
        {members.map((m) => {
          const name = loc(lang, t, m.name, m.nameKey);
          return (
            <li key={m.id}>
              <MemberAvatar photo={m.photo} name={name} className="wz-teacher-photo" />
              <span>
                <strong>{name}</strong>
                <small>
                  {loc(lang, t, m.role, m.roleKey)}
                  {m.hsk.length > 0 && ` · HSK${m.hsk.join(", ")}`}
                </small>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

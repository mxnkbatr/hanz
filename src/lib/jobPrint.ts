import { computerApps, levelLabels, skillLabels, tableDefs, type Job, type Level3, type Skill3, type TableId } from "../data/jobAnket";

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const v = (s: unknown) => (String(s ?? "").trim() ? esc(s) : "&nbsp;");

function table(id: TableId, j: Job) {
  const def = tableDefs.find((d) => d.id === id)!;
  const rows = j.tables?.[id]?.length ? j.tables[id] : [];
  const padded = [...rows, ...Array(Math.max(0, 2 - rows.length)).fill({})];
  return `
  <h3>${esc(def.title)}${def.hint ? ` <small>(${esc(def.hint)})</small>` : ""}</h3>
  <table class="grid"><thead><tr>${def.columns.map((c) => `<th>${esc(c.label)}</th>`).join("")}</tr></thead>
  <tbody>${padded.map((r) => `<tr>${def.columns.map((c) => `<td>${v((r as Record<string, string>)[c.key])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

const mark = (on: boolean) => (on ? "✔" : "");

/** The application laid out like the paper form (CV.docx), ready for A4 printing. */
export function jobPrintHtml(j: Job, submittedAt: string) {
  const date = new Date(submittedAt);
  const gender = j.gender === "male" ? "Эрэгтэй" : j.gender === "female" ? "Эмэгтэй" : "";
  const [by, bm, bd] = (j.birthDate || "").split("-");
  const levels = Object.keys(levelLabels) as Exclude<Level3, "">[];
  const skills = Object.keys(skillLabels) as Exclude<Skill3, "">[];
  const langs = j.languages?.length ? j.languages : [];
  const langRows = [...langs, ...Array(Math.max(0, 2 - langs.length)).fill(null)];
  const jobs = j.jobs?.length ? j.jobs : [];
  const other = [...(j.otherSkills ?? []), "", "", "", ""].slice(0, 4);

  return `<!doctype html><html lang="mn"><head><meta charset="utf-8"><title>Анкет — ${esc(j.fatherName)} ${esc(j.name)}</title>
<style>
  @page { size: A4; margin: 11mm 12mm; }
  * { box-sizing: border-box; }
  html { background: #fff; color-scheme: light; }
  body { background: #fff; font-family: "Times New Roman", Times, serif; font-size: 10.5pt; color: #000; margin: 0; }
  h1 { text-align: center; font-size: 15pt; margin: 0 0 10px; letter-spacing: .5px; }
  h3 { font-size: 10.5pt; margin: 9px 0 3px; break-after: avoid; page-break-after: avoid; }
  .keep { break-inside: avoid; page-break-inside: avoid; }
  h3 small { font-weight: normal; font-size: 9.5pt; }
  .top { display: grid; grid-template-columns: 1fr 32mm; gap: 10px; }
  .photo { width: 30mm; height: 40mm; border: 1px solid #000; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 8pt; padding: 4px; }
  .line { display: flex; gap: 6px; margin: 2px 0; align-items: baseline; }
  .line b { font-weight: normal; white-space: nowrap; }
  .line span { flex: 1; border-bottom: 1px dotted #000; min-height: 16px; padding: 0 4px; font-weight: bold; }
  .row { display: flex; gap: 14px; }
  .row .line { flex: 1; }
  table { width: 100%; border-collapse: collapse; page-break-inside: auto; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #000; padding: 2px 5px; vertical-align: top; font-size: 9.5pt; }
  th { font-weight: bold; text-align: center; background: #f2f2f2; }
  td.c { text-align: center; }
  .job { margin-top: 6px; page-break-inside: avoid; }
  .job td.k { width: 34%; font-weight: bold; background: #fafafa; }
  .sign { margin-top: 18px; display: flex; justify-content: space-between; }
  .thanks { text-align: center; font-weight: bold; margin-top: 14px; }
  .note { font-size: 9pt; margin-top: 8px; line-height: 1.35; }
  .meta { font-size: 8pt; color: #555; text-align: right; margin-bottom: 4px; }
  @media screen { body { max-width: 210mm; margin: 16px auto; padding: 0 12px; } .bar { position: sticky; top: 0; background: #fff; padding: 8px 0; text-align: right; } .bar button { font-size: 14px; padding: 8px 16px; cursor: pointer; } }
  @media print { .bar { display: none; } }
</style></head><body>
<div class="bar"><button onclick="window.print()">🖨 Хэвлэх</button></div>
<div class="meta">Онлайнаар илгээсэн: ${esc(date.toLocaleString("mn-MN"))}</div>
<h1>АЖИЛД ОРОХЫГ ХҮСЭГЧИЙН АНКЕТ</h1>
<div class="top">
  <div>
    <div class="line"><b>Ургийн овог:</b><span>${v(j.surname)}</span></div>
    <div class="row"><div class="line"><b>Эцгийн нэр:</b><span>${v(j.fatherName)}</span></div><div class="line"><b>Өөрийн нэр:</b><span>${v(j.name)}</span></div></div>
    <div class="line"><b>Сонирхож буй албан тушаал:</b><span>${v(j.position)}</span></div>
    <div class="line"><b>Ажилд орох боломжтой хугацаа:</b><span>${v(j.startDate)}</span></div>
    <div class="row"><div class="line"><b>Хүсч буй цалин: доод</b><span>${v(j.salaryMin)}</span></div><div class="line"><b>дээд</b><span>${v(j.salaryMax)}</span><b>/₮/</b></div></div>
  </div>
  <div class="photo">Сүүлийн 6 сарын дотор авахуулсан 4×3 хэмжээтэй цээж зураг</div>
</div>
<div class="line"><b>Төрсөн газар:</b><span>${v(j.birthPlace)}</span></div>
<div class="row"><div class="line"><b>Үндсэн захиргаа:</b><span>${v(j.homeAdmin)}</span></div><div class="line"><b>Үндэс угсаа:</b><span>${v(j.ethnicity)}</span></div></div>
<div class="row"><div class="line"><b>Хүйс:</b><span>${v(gender)}</span></div><div class="line"><b>Төрсөн он</b><span>${v(by)}</span><b>сар</b><span>${v(bm)}</span><b>өдөр</b><span>${v(bd)}</span></div></div>
<div class="row"><div class="line"><b>Регистрийн дугаар:</b><span>${v(j.regNo)}</span></div><div class="line"><b>НДД №:</b><span>${v(j.socialNo)}</span></div><div class="line"><b>ЭМДД:</b><span>${v(j.healthNo)}</span></div></div>
<div class="line"><b>Гэрийн хаяг:</b><span>${v(j.address)}</span></div>
<div class="row"><div class="line"><b>Утас: (г)</b><span>${v(j.phoneHome)}</span></div><div class="line"><b>(гар)</b><span>${v(j.phoneMobile)}</span></div><div class="line"><b>(бусад)</b><span>${v(j.phoneOther)}</span></div></div>
<div class="line"><b>Email:</b><span>${v(j.email)}</span></div>
<div class="line"><b>Чухал шаардлагатай үед холбоо барих хүний утас:</b><span>${v(j.emergencyPhone)}</span></div>

${table("family", j)}
${table("relatives", j)}
${table("education", j)}
${table("trainings", j)}

<h3>19. Гадаад хэлний мэдлэг</h3>
<table><thead>
<tr><th rowspan="2">Гадаад хэлний нэр</th><th rowspan="2">Үзсэн хугацаа</th><th colspan="3">Сонсож ойлгох</th><th colspan="3">Өөрөө ярих</th><th colspan="3">Уншиж ойлгох</th><th colspan="3">Бичиж орчуулах</th></tr>
<tr>${["listen", "speak", "read", "write"].map(() => levels.map((l) => `<th>${levelLabels[l].toLowerCase()}</th>`).join("")).join("")}</tr>
</thead><tbody>
${langRows
  .map((l) =>
    l
      ? `<tr><td>${v(l.name)}</td><td>${v(l.years)}</td>${(["listen", "speak", "read", "write"] as const)
          .map((k) => levels.map((lv) => `<td class="c">${mark(l[k] === lv)}</td>`).join(""))
          .join("")}</tr>`
      : `<tr><td>&nbsp;</td><td></td>${"<td></td>".repeat(12)}</tr>`,
  )
  .join("")}
</tbody></table>

${(jobs.length ? jobs : [null])
  .map(
    (w, i) => `<div class="keep">${i === 0 ? "<h3>20. Таны ажлын туршлага <small>(Одоо эрхэлж буй ажлаасаа эхлэн)</small></h3>" : ""}<table class="job"><tbody>
<tr><td class="k">${i + 1}. Байгууллагын нэр</td><td>${v(w?.org)}</td></tr>
<tr><td class="k">Бизнесийн төрөл</td><td>${v(w?.business)}</td></tr>
<tr><td class="k">Эрхэлж байсан албан тушаал</td><td>${v(w?.role)}</td></tr>
<tr><td class="k">Ажилд орсон / гарсан он, сар</td><td>${v(w?.from)} — ${v(w?.to)}</td></tr>
<tr><td class="k">Сарын цалин /₮/</td><td>${v(w?.salary)}</td></tr>
<tr><td class="k">Таны ажлын үндсэн үүргүүд</td><td>${v(w?.duties)}</td></tr>
<tr><td class="k">Таны гаргаж байсан амжилтууд</td><td>${v(w?.achievements)}</td></tr>
<tr><td class="k">Байгууллагын удирдах албан тушаалтан</td><td>Нэр: ${v(w?.bossName)} · Албан тушаал: ${v(w?.bossRole)} · Утас: ${v(w?.bossPhone)}</td></tr>
<tr><td class="k">Ажлаас гарсан шалтгаан</td><td>${v(w?.reason)}</td></tr>
</tbody></table></div>`,
  )
  .join("")}

${table("references", j)}

<h3>22. Та үндсэн мэргэжлээсээ гадна ямар чиглэлийн ажил хийх сонирхолтой ба чадвар туршлагатай вэ?</h3>
<div class="row"><div class="line"><b>1.</b><span>${v(other[0])}</span></div><div class="line"><b>2.</b><span>${v(other[1])}</span></div></div>
<div class="row"><div class="line"><b>3.</b><span>${v(other[2])}</span></div><div class="line"><b>4.</b><span>${v(other[3])}</span></div></div>

<h3>23. Таны давуу ба сул тал</h3>
<table><thead><tr><th>Таны давуу тал</th><th>Таны сул тал</th></tr></thead><tbody><tr><td style="height:40px">${v(j.strengths)}</td><td>${v(j.weaknesses)}</td></tr></tbody></table>

<h3>24. Компьютерийн программ дээр ажиллах таны чадвар</h3>
<table><thead><tr><th></th>${computerApps.map(([k, label]) => `<th>${esc(k === "other" ? `Бусад${j.computerOther ? ` (${j.computerOther})` : " /SPSS/"}` : label)}</th>`).join("")}</tr></thead>
<tbody>${skills.map((s) => `<tr><td>${esc(skillLabels[s])}</td>${computerApps.map(([k]) => `<td class="c">${mark(j.computer?.[k] === s)}</td>`).join("")}</tr>`).join("")}</tbody></table>

<div class="line" style="margin-top:10px"><b>25. Та эрүүл мэндийн хувьд анхаарах ямар нэгэн зовиуртай эсэх:</b><span>${v(j.health)}</span></div>

${table("arts", j)}
${table("awards", j)}

<h3>28. Та жолооны эрхтэй юу?</h3>
<table><thead><tr><th>Жолооны эрхтэй эсэх</th><th>Ангилал</th><th>Хэдэн жил машин барьж байна вэ?</th></tr></thead>
<tbody><tr><td class="c">${j.driving === "yes" ? "Тийм" : j.driving === "no" ? "Үгүй" : "&nbsp;"}</td><td class="c">${v((j.driveClasses ?? []).join(", "))}</td><td class="c">${v(j.driveYears)}</td></tr></tbody></table>

<div class="keep"><div class="sign"><div class="line" style="width:45%"><b>Гарын үсэг</b><span></span></div>
<div class="line" style="width:50%"><b>Анкет бөглөсөн: он</b><span>${date.getFullYear()}</span><b>сар</b><span>${date.getMonth() + 1}</span><b>өдөр</b><span>${date.getDate()}</span></div></div>
<p class="thanks">БАЯРЛАЛАА, ТАНД АМЖИЛТ ХҮСЬЕ.</p>
<p class="note"><b>Жич:</b> Та анкетанд ерөнхий боловсролын гэрчилгээ, их дээд сургуулийн диплом, мэргэжлийн үнэмлэхний хуулбарыг хавсаргана.
Компанийн зүгээс өргөдлийг тань хүлээн авснаар таны өмнө хууль тогтоомжинд зааснаас бусад ямар нэгэн хариуцлага хүлээхгүй ба энэхүү анкетыг буцаан олгохгүй. Мэдээлэл тань манай хүний нөөцийн санд хадгалагдах болно.</p></div>
</body></html>`;
}

/** Opens the printable form in a new tab and starts printing. */
export function printJob(j: Job, submittedAt: string) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(jobPrintHtml(j, submittedAt));
  w.document.close();
  // one print call after layout settles (document.write pages may never fire onload)
  setTimeout(() => {
    try {
      w.focus();
      w.print();
    } catch {
      /* closed */
    }
  }, 600);
  return true;
}

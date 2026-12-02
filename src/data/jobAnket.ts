/**
 * The academy's paper job application ("Ажилд орохыг хүсэгчийн анкет", CV.docx) as data:
 * every question of the form, the repeating tables as column lists, and the check
 * that blocks sending. The page is Mongolian only, like the paper form.
 */

export type Level3 = "" | "good" | "mid" | "poor";
export type Skill3 = "" | "full" | "user" | "basic";

export type Row = Record<string, string>;
export type Column = { key: string; label: string; wide?: boolean; ph?: string };
export type TableDef = { id: TableId; title: string; hint?: string; columns: Column[]; min: number; max: number };

export type TableId = "family" | "relatives" | "education" | "trainings" | "references" | "arts" | "awards";

export type Job = {
  surname: string; // Ургийн овог
  fatherName: string; // Эцгийн нэр
  name: string; // Өөрийн нэр
  position: string;
  startDate: string;
  salaryMin: string;
  salaryMax: string;
  birthPlace: string;
  homeAdmin: string; // Үндсэн захиргаа
  ethnicity: string;
  gender: "" | "male" | "female";
  birthDate: string;
  regNo: string;
  socialNo: string; // НДД №
  healthNo: string; // ЭМДД
  address: string;
  phoneHome: string;
  phoneMobile: string;
  phoneOther: string;
  email: string;
  emergencyPhone: string;
  tables: Record<TableId, Row[]>;
  languages: { name: string; years: string; listen: Level3; speak: Level3; read: Level3; write: Level3 }[];
  jobs: {
    org: string; business: string; role: string; from: string; to: string; salary: string;
    duties: string; achievements: string; reason: string;
    bossName: string; bossRole: string; bossPhone: string;
  }[];
  otherSkills: string[];
  strengths: string;
  weaknesses: string;
  computer: Record<string, Skill3>;
  computerOther: string;
  health: string;
  driving: "" | "yes" | "no";
  driveClasses: string[];
  driveYears: string;
  agreed: boolean;
};

export const tableDefs: TableDef[] = [
  {
    id: "family",
    title: "15. Гэр бүлийн байдал",
    hint: "Зөвхөн ам бүлд байгаа хүмүүс",
    min: 1,
    max: 10,
    columns: [
      { key: "who", label: "Таны юу болох", ph: "Эхнэр, хүү…" },
      { key: "name", label: "Овог нэр" },
      { key: "born", label: "Төрсөн аймаг, хот" },
      { key: "profession", label: "Мэргэжил" },
      { key: "work", label: "Одоо эрхэлж буй ажил" },
      { key: "phone", label: "Холбоо барих утас" },
    ],
  },
  {
    id: "relatives",
    title: "16. Ураг төрлийн байдал",
    hint: "Таны болон таны гэр бүлийн хүний эцэг эх, ах дүү, өрх тусгаарласан хүүхэд",
    min: 1,
    max: 12,
    columns: [
      { key: "who", label: "Таны юу болох", ph: "Аав, эгч…" },
      { key: "name", label: "Овог нэр" },
      { key: "work", label: "Одоо эрхэлж буй ажил" },
      { key: "phone", label: "Холбоо барих утас" },
    ],
  },
  {
    id: "education",
    title: "17. Таны эзэмшсэн мэргэжил, боловсрол",
    hint: "Ерөнхий боловсролын сургуулийг оруулан бичнэ",
    min: 1,
    max: 8,
    columns: [
      { key: "school", label: "Хаана, ямар сургууль төгссөн", wide: true },
      { key: "from", label: "Элссэн он, сар", ph: "2015.09" },
      { key: "to", label: "Төгссөн он, сар", ph: "2019.06" },
      { key: "degree", label: "Эзэмшсэн мэргэжил, боловсролын зэрэг цол", wide: true },
      { key: "gpa", label: "Голч" },
    ],
  },
  {
    id: "trainings",
    title: "18. Мэргэжлээрээ болон бусад чиглэлээр хамрагдаж байсан сургалтууд",
    min: 1,
    max: 8,
    columns: [
      { key: "where", label: "Хаана" },
      { key: "year", label: "Хэдэн онд" },
      { key: "topic", label: "Ямар чиглэлээр" },
      { key: "length", label: "Хугацаа" },
    ],
  },
  {
    id: "references",
    title: "21. Таны ажил мэргэжил, туршлага, ур чадварын талаарх бусад хүмүүсийн тодорхойлолт",
    min: 1,
    max: 5,
    columns: [
      { key: "name", label: "Тодорхойлолт гаргах хүний нэр" },
      { key: "org", label: "Байгууллагын нэр" },
      { key: "role", label: "Албан тушаал" },
      { key: "phone", label: "Утас" },
    ],
  },
  {
    id: "arts",
    title: "26. Урлаг, спортын авьяас",
    min: 1,
    max: 6,
    columns: [
      { key: "kind", label: "Урлаг, спортын төрөл" },
      { key: "years", label: "Хэдэн жил хичээллэсэн" },
      { key: "award", label: "Зэрэг, шагналтай эсэх" },
    ],
  },
  {
    id: "awards",
    title: "27. Таны гаргаж байсан амжилт болон гавьяа шагнал",
    min: 1,
    max: 8,
    columns: [
      { key: "org", label: "Ямар байгууллагаас тодорхойлсон" },
      { key: "year", label: "Хэдэн онд" },
      { key: "award", label: "Шагналын нэр" },
    ],
  },
];

export const computerApps = [
  ["word", "Microsoft Word"],
  ["excel", "Microsoft Excel"],
  ["access", "Microsoft Access"],
  ["project", "Microsoft Project"],
  ["powerpoint", "Microsoft PowerPoint"],
  ["other", "Бусад (SPSS г.м.)"],
] as const;

export const skillLabels: Record<Exclude<Skill3, "">, string> = {
  full: "Бүрэн эзэмшсэн",
  user: "Хэрэглээний түвшинд",
  basic: "Анхан шатны",
};
export const levelLabels: Record<Exclude<Level3, "">, string> = { good: "Сайн", mid: "Дунд", poor: "Муу" };
export const driveClassList = ["B", "C", "D"] as const;

const blankRow = (def: TableDef): Row => Object.fromEntries(def.columns.map((c) => [c.key, ""]));
export const blankRowFor = (id: TableId): Row => blankRow(tableDefs.find((d) => d.id === id)!);
export const blankLanguage = (): Job["languages"][number] => ({ name: "", years: "", listen: "", speak: "", read: "", write: "" });
export const blankJob = (): Job["jobs"][number] => ({
  org: "", business: "", role: "", from: "", to: "", salary: "",
  duties: "", achievements: "", reason: "", bossName: "", bossRole: "", bossPhone: "",
});

export const emptyJob = (): Job => ({
  surname: "", fatherName: "", name: "", position: "", startDate: "", salaryMin: "", salaryMax: "",
  birthPlace: "", homeAdmin: "", ethnicity: "", gender: "", birthDate: "", regNo: "", socialNo: "", healthNo: "",
  address: "", phoneHome: "", phoneMobile: "", phoneOther: "", email: "", emergencyPhone: "",
  tables: Object.fromEntries(tableDefs.map((d) => [d.id, [blankRow(d)]])) as Record<TableId, Row[]>,
  languages: [blankLanguage()],
  jobs: [blankJob()],
  otherSkills: ["", "", "", ""],
  strengths: "",
  weaknesses: "",
  computer: Object.fromEntries(computerApps.map(([k]) => [k, ""])) as Record<string, Skill3>,
  computerOther: "",
  health: "",
  driving: "",
  driveClasses: [],
  driveYears: "",
  agreed: false,
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const digits = (s: string) => s.replace(/\D/g, "").length;

/** What still blocks sending, as a Mongolian sentence, or "" when the form can go. */
export function jobMissing(j: Job): string {
  if (!j.fatherName.trim() || !j.name.trim()) return "Эцгийн нэр, өөрийн нэрээ бичнэ үү.";
  if (!j.position.trim()) return "Сонирхож буй албан тушаалаа бичнэ үү.";
  if (!j.gender) return "Хүйсээ сонгоно уу.";
  if (!j.birthDate) return "Төрсөн огноогоо оруулна уу.";
  if (!j.regNo.trim()) return "Регистрийн дугаараа бичнэ үү.";
  if (!j.address.trim()) return "Гэрийн хаягаа бичнэ үү.";
  if (digits(j.phoneMobile) < 8) return "Гар утасны дугаараа зөв оруулна уу.";
  if (j.email.trim() && !EMAIL.test(j.email.trim())) return "Имэйл хаяг буруу байна.";
  if (digits(j.emergencyPhone) < 8) return "Яаралтай үед холбоо барих хүний утсыг оруулна уу.";
  if (!j.tables.education.some((r) => r.school.trim())) return "Боловсролын хэсэгт дор хаяж нэг сургууль бичнэ үү.";
  if (!j.agreed) return "Мэдээллээ үнэн зөв бөглөсөн гэдгээ баталгаажуулна уу.";
  return "";
}

/** The form without empty table rows, as stored in job_applications.data. */
export function compactJob(j: Job): Job {
  const filled = (r: Row) => Object.values(r).some((v) => v.trim());
  return {
    ...j,
    tables: Object.fromEntries(Object.entries(j.tables).map(([k, rows]) => [k, rows.filter(filled)])) as Record<TableId, Row[]>,
    languages: j.languages.filter((l) => l.name.trim()),
    jobs: j.jobs.filter((x) => x.org.trim() || x.role.trim()),
    otherSkills: j.otherSkills.filter((s) => s.trim()),
  };
}

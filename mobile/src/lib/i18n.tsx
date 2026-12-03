import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { anketCopy, dictionaries, featureKeys, siteCopy, type Lang } from "@/shared";

/** Strings only the app has; everything else comes from the website's copy. */
const appCopy: Record<"mn" | "en", Record<string, string>> = {
  mn: {
    a_hello: "Сайн байна уу",
    a_hero_1: "Хятад хэлээ",
    a_hero_2: "Ханз-тай.",
    a_hero_sub: "HSK1–6 · Мэргэжлийн багш нар · 2014 оноос",
    a_graduates: "Төгсөгч",
    a_years: "Жил",
    a_unis: "Их сургууль",
    a_courses: "Сургалтууд",
    a_see_all: "Бүгд",
    a_teachers: "Багш нар",
    a_news: "Мэдээ",
    a_quick_enroll: "Бүртгүүлэх",
    a_quick_call: "Залгах",
    a_quick_chat: "Чат",
    a_quick_map: "Байршил",
    a_all: "Бүгд",
    a_seats_left: "{n} суудал үлдсэн",
    a_from: "эхлэх үнэ",
    a_enroll: "Бүртгүүлэх",
    a_highlights: "Юу сурах вэ",
    a_taught_by: "Заах багш нар",
    a_info_level: "Түвшин",
    a_info_seats: "Суудал",
    a_info_hours: "Хичээл",
    a_hours_v: "10:00–18:00",
    a_choose_plan: "Төлбөрийн сонголт",
    a_your_name: "Таны нэр",
    a_your_phone: "Утасны дугаар",
    a_send: "Илгээх",
    a_sending: "Илгээж байна…",
    a_sent_t: "Хүсэлт илгээгдлээ",
    a_sent_d: "Манай багийнхан удахгүй тантай холбогдоно.",
    a_done: "Болсон",
    a_need_name: "Нэрээ оруулна уу",
    a_need_phone: "8 оронтой утасны дугаар оруулна уу",
    a_profile: "Профайл",
    a_guest_t: "Нэвтрээгүй байна",
    a_guest_d: "Утасны дугаараараа нэвтэрч бүртгэлээ хадгална уу.",
    a_sign_in: "Нэвтрэх",
    a_sign_up: "Бүртгүүлэх",
    a_sign_out: "Гарах",
    a_password: "Нууц үг",
    a_have_account: "Бүртгэлтэй юу? Нэвтрэх",
    a_no_account: "Бүртгэлгүй юу? Бүртгүүлэх",
    a_bad_login: "Утас эсвэл нууц үг буруу байна",
    a_pw_short: "Нууц үг 6-аас дээш тэмдэгт байна",
    a_language: "Хэл",
    a_contact: "Холбоо барих",
    a_website: "Вэбсайт",
    a_offline: "Сүлжээгүй байна — хадгалсан мэдээллийг харуулж байна",
    a_read_more: "Дэлгэрэнгүй",
    a_signed_in_as: "Нэвтэрсэн",
    a_month: "сар",
    a_inbox: "Мэдэгдэл",
    a_in_start_t: "{c} анги удахгүй эхэлнэ",
    a_in_start_d: "Эхлэх өдөр: {d}. Суудлаа эртхэн баталгаажуулаарай.",
    a_in_seats_t: "{c} — суудал дуусах дөхлөө",
    a_in_seats_d: "Ердөө {n} суудал үлдлээ.",
    a_remind_cta: "Өдрийн ханз сануулах",
    a_remind_d: "Өглөө бүр 9:00 цагт шинэ ханз",
    a_menu: "Цэс",
    a_programs: "Хөтөлбөрүүд",
    a_settings: "Тохиргоо",
    a_about_us: "Бидний тухай",
    a_uni: "Их сургууль · Гадаадад сурах",
    a_travel: "Аялал · Зуны, өвлийн хөтөлбөр",
    a_translation: "Орчуулга",
    a_shop: "Дэлгүүр",
    a_branches: "Салбарууд",
    a_theme: "Горим",
    a_theme_system: "Систем",
    a_theme_light: "Цайвар",
    a_theme_dark: "Харанхуй",
    a_notify: "Өдрийн ханз сануулга",
    a_level_mine: "Миний түвшин",
    a_level_none: "Тест өгөх",
    a_version: "Хувилбар",
    a_daily: "Өдрийн ханз",
    a_daily_q: "Энэ ханзыг мэдэх үү?",
    a_daily_tap: "Дарж хариуг харах",
    a_ob_skip: "Алгасах",
    a_ob_next: "Цааш",
    a_ob1_t: "Хятад хэл — гарт чинь",
    a_ob1_d: "HSK1–6 сургалт, багш нар, мэдээ бүгд нэг дор. Хурдан, хялбар.",
    a_ob2_t: "Өдөр бүр нэг ханз",
    a_ob2_d: "Өдрийн ханзаа нээж, дуудлагыг нь сонсоорой. Бага багаар, тогтмол.",
    a_ob3_t: "Түвшингээ 1 минутад",
    a_ob3_d: "6 асуултад хариулаад өөрт тохирох HSK курсаа олоорой.",
    a_quiz_start: "Түвшингээ тодорхойлох",
    a_quiz_meaning: "Энэ ямар утгатай вэ?",
    a_quiz_pinyin: "Зөв дуудлагыг сонго",
    a_quiz_of: "{i} / {n}",
    a_quiz_dunno: "Мэдэхгүй байна",
    a_result_t: "Танд тохирох түвшин",
    a_result_d: "{n} асуултаас {c}-д зөв хариуллаа.",
    a_result_go: "Курсыг үзэх",
    a_result_home: "Нүүр хуудас руу",
    a_for_you: "Танд санал болгох",
    a_test_t: "Аль түвшин танд тохирох вэ?",
    a_test_d: "6 асуулт · 1 минут",
    a_retake: "Дахин өгөх",
  },
  en: {
    a_hello: "Hello",
    a_hero_1: "Learn Chinese",
    a_hero_2: "with Hanz.",
    a_hero_sub: "HSK1–6 · Expert teachers · Since 2014",
    a_graduates: "Graduates",
    a_years: "Years",
    a_unis: "Universities",
    a_courses: "Courses",
    a_see_all: "All",
    a_teachers: "Teachers",
    a_news: "News",
    a_quick_enroll: "Enrol",
    a_quick_call: "Call",
    a_quick_chat: "Chat",
    a_quick_map: "Visit",
    a_all: "All",
    a_seats_left: "{n} seats left",
    a_from: "from",
    a_enroll: "Enrol now",
    a_highlights: "What you'll learn",
    a_taught_by: "Taught by",
    a_info_level: "Level",
    a_info_seats: "Seats",
    a_info_hours: "Classes",
    a_hours_v: "10:00–18:00",
    a_choose_plan: "Choose a plan",
    a_your_name: "Your name",
    a_your_phone: "Phone number",
    a_send: "Send",
    a_sending: "Sending…",
    a_sent_t: "Request sent",
    a_sent_d: "Our team will contact you shortly.",
    a_done: "Done",
    a_need_name: "Please enter your name",
    a_need_phone: "Enter an 8-digit phone number",
    a_profile: "Profile",
    a_guest_t: "Not signed in",
    a_guest_d: "Sign in with your phone number to keep your account.",
    a_sign_in: "Sign in",
    a_sign_up: "Create account",
    a_sign_out: "Sign out",
    a_password: "Password",
    a_have_account: "Have an account? Sign in",
    a_no_account: "New here? Create an account",
    a_bad_login: "Wrong phone or password",
    a_pw_short: "Password needs at least 6 characters",
    a_language: "Language",
    a_contact: "Contact",
    a_website: "Website",
    a_offline: "Offline — showing saved content",
    a_read_more: "Read more",
    a_signed_in_as: "Signed in",
    a_month: "mo",
    a_inbox: "Notifications",
    a_in_start_t: "{c} class starts soon",
    a_in_start_d: "Starts {d}. Book your seat early.",
    a_in_seats_t: "{c} is nearly full",
    a_in_seats_d: "Only {n} seats left.",
    a_remind_cta: "Remind me daily",
    a_remind_d: "A new hanzi every morning at 9:00",
    a_menu: "Menu",
    a_programs: "Programmes",
    a_settings: "Settings",
    a_about_us: "About us",
    a_uni: "Universities · Study abroad",
    a_travel: "Travel · Summer & winter camps",
    a_translation: "Translation",
    a_shop: "Shop",
    a_branches: "Branches",
    a_theme: "Appearance",
    a_theme_system: "System",
    a_theme_light: "Light",
    a_theme_dark: "Dark",
    a_notify: "Hanzi of the day reminder",
    a_level_mine: "My level",
    a_level_none: "Take the test",
    a_version: "Version",
    a_daily: "Hanzi of the day",
    a_daily_q: "Do you know this one?",
    a_daily_tap: "Tap to reveal",
    a_ob_skip: "Skip",
    a_ob_next: "Next",
    a_ob1_t: "Chinese, in your pocket",
    a_ob1_d: "HSK1–6 courses, teachers and news in one fast, simple app.",
    a_ob2_t: "One character a day",
    a_ob2_d: "Open today's hanzi and hear how it sounds. Little and often.",
    a_ob3_t: "Find your level in a minute",
    a_ob3_d: "Answer 6 questions and get the HSK course that fits you.",
    a_quiz_start: "Find my level",
    a_quiz_meaning: "What does this mean?",
    a_quiz_pinyin: "Pick the right pinyin",
    a_quiz_of: "{i} / {n}",
    a_quiz_dunno: "I don't know",
    a_result_t: "Your level",
    a_result_d: "You got {c} of {n} right.",
    a_result_go: "See the course",
    a_result_home: "Go to home",
    a_for_you: "For you",
    a_test_t: "Which level fits you?",
    a_test_d: "6 questions · 1 minute",
    a_retake: "Retake",
  },
};

/** Chinese is off on the website for now, so the app offers the same two. */
export const appLangs: { code: "mn" | "en"; label: string }[] = [
  { code: "mn", label: "Монгол" },
  { code: "en", label: "English" },
];

const copy = siteCopy as Partial<Record<Lang, Record<string, string>>>;
const anket = anketCopy as Partial<Record<Lang, Record<string, string>>>;

function lookup(lang: "mn" | "en", key: string) {
  const features = featureKeys[lang] as Record<string, string>;
  const fbFeatures = featureKeys.mn as Record<string, string>;
  return (
    appCopy[lang][key] ??
    anket[lang]?.[key] ??
    copy[lang]?.[key] ??
    features[key] ??
    dictionaries[lang][key] ??
    appCopy.mn[key] ??
    copy.mn?.[key] ??
    fbFeatures[key] ??
    dictionaries.mn[key] ??
    key
  );
}

type Ctx = { lang: "mn" | "en"; setLang: (l: "mn" | "en") => void; t: (key: string) => string };
const I18nCtx = createContext<Ctx | null>(null);
const KEY = "hanz-lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<"mn" | "en">("mn");

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((v) => {
      if (v === "mn" || v === "en") setLangState(v);
    });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang: (l) => {
        setLangState(l);
        void AsyncStorage.setItem(KEY, l);
      },
      t: (key) => lookup(lang, key),
    }),
    [lang],
  );
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error("useI18n outside I18nProvider");
  return ctx;
}

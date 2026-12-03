/**
 * The one door to the website's code (../../src). Everything here is plain
 * TypeScript data and pure functions — no DOM, no React — so it runs as is.
 */
export {
  mergeCourses,
  mergeNews,
  mergeTeam,
  mergeAcademy,
  mergeBranches,
  emptyBundle,
  type CourseLive,
  type NewsLive,
  type TeamMemberCms,
  type BranchCms,
  type SiteBundle,
} from "../../src/lib/cms";
export type { CmsRow } from "../../src/lib/cmsApi";
export { loc, type I18nText } from "../../src/lib/i18nText";
export { dictionaries, type Lang } from "../../src/i18n/translations";
export { featureKeys } from "../../src/i18n/featureKeys";
export { siteCopy } from "../../src/i18n/siteCopy";
export { anketCopy } from "../../src/i18n/anketCopy";
export { formatPrice, academy } from "../../src/data/content";
export { programs, plansForLevel, programFromInterest, type Plan } from "../../src/data/enroll";
export { authEmailFor, displayIdentity, normalizePhone } from "../../src/lib/phoneAuth";
export { quizQuestions, shuffleIndices, type QuizQuestion } from "../../src/data/quiz";
export { whyHanzMeta } from "../../src/data/content";
export { universities, cityLabel, type University } from "../../src/data/universities";

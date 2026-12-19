// Locale-invariant data: URLs, handles, company names, tech stacks.
// Kept out of the per-locale files so they can never drift apart.

export const SITE_URL = "https://diegobarrioh.dev";
export const EMAIL = "diegobarrioh@gmail.com";
export const CALENDLY_URL = "https://calendly.com/diegobarrioh/30min";
/**
 * Both PDFs are printed from the CV page by `npm run cv:pdf`. English keeps the
 * original path because that link is already out in the world; Spanish is a
 * suffixed sibling.
 */
export const CV_PDF = "/cv/diego-barrio-hortiguela-cv.pdf";
export const CV_PDF_ES = "/cv/diego-barrio-hortiguela-cv-es.pdf";
export const LINKEDIN_URL = "https://www.linkedin.com/in/diegobarrioh";
export const GITHUB_URL = "https://github.com/guilu";
export const X_URL = "https://x.com/guilu";
export const LAB_URL = "https://backendtothefuture.com";
export const AKADEMIA_URL = "https://akademia.backendtothefuture.com";
export const TOKENMETER_URL = "https://tokenmeter.backendtothefuture.com";
export const FORMA_URL = "https://forma.backendtothefuture.com";
export const AKADEMIA_REPO = "https://github.com/guilu/akadem.ia";
export const TOKENMETER_REPO = "https://github.com/guilu/tokenmeter";
export const FORMA_REPO = "https://github.com/guilu/forma";
export const SKYNET_REPO = "https://github.com/guilu/skynet";

/**
 * Screenshots copied from each project's README into public/img/projects/.
 * Skynet's are taken from its web build with demo data, not from a real install.
 * Paths and sizes live here; the per-locale files add the caption.
 */
const shot = (slug: string, name: string, width: number, height: number, dark = false) => ({
  src: `/img/projects/${slug}/${name}${dark ? "-light" : ""}.webp`,
  ...(dark ? { dark: `/img/projects/${slug}/${name}-dark.webp` } : {}),
  width,
  height,
});

export const shots = {
  akademia: {
    home: shot("akademia", "home", 1419, 1227, true),
    ragUpload: shot("akademia", "rag-upload", 1440, 1023),
    questionGeneration: shot("akademia", "question-generation", 1440, 1021),
    examSession: shot("akademia", "exam-session", 1440, 1025),
    flashcards: shot("akademia", "flashcards-study", 1440, 1022),
  },
  tokenmeter: {
    home: shot("tokenmeter", "home", 1059, 1225),
    analysis: shot("tokenmeter", "analysis", 1054, 1228),
    result: shot("tokenmeter", "result", 1056, 1227),
  },
  forma: {
    dashboard: shot("forma", "dashboard", 1440, 1666, true),
    planGenerator: shot("forma", "plan-generator-step-1", 1440, 1174, true),
    measurements: shot("forma", "measurements", 1440, 1318, true),
    training: shot("forma", "training", 1440, 900, true),
  },
  skynet: {
    home: shot("skynet", "home", 1440, 990, true),
    run: shot("skynet", "run", 1440, 990, true),
    approval: shot("skynet", "approval", 1440, 990, true),
    workflow: shot("skynet", "workflow", 1440, 990, true),
    mobile: shot("skynet", "mobile", 1440, 990, true),
  },
};

export const socials = [
  { ico: "in", label: "LinkedIn", handle: "in/diegobarrioh", href: LINKEDIN_URL },
  { ico: "gh", label: "GitHub", handle: "github.com/guilu", href: GITHUB_URL },
  { ico: "✕", label: "X / Twitter", handle: "x.com/guilu", href: X_URL },
  { ico: "@", label: "Email", handle: EMAIL, href: `mailto:${EMAIL}` },
];

export const companies = [
  "Europcar Mobility Group",
  "Accenture",
  "Banco Sabadell",
  "SABIS",
  "Caja Mediterráneo",
];

/**
 * The lab site serves Spanish unprefixed and English under `/en/`, the mirror
 * image of this site. Build the URL from the locale rather than storing both.
 */
export function labArticleUrl(slug: string, locale: "en" | "es"): string {
  return locale === "en" ? `${LAB_URL}/en/blog/${slug}/` : `${LAB_URL}/blog/${slug}/`;
}

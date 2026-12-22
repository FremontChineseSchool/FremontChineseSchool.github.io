// Weekly eNews issues — the source of truth for /enews and /zh/enews.
//
// Written by the `fcs-weekly-newsletter` skill (.claude/skills/), which the
// principal runs each week. Adding an issue is the ONLY edit a normal week
// needs: prepend an object to `issues` below, drop any flyer images into
// public/images/news/, and run `npm run build`. No new route files, no slug
// table entry, no meta-description entry — the routes and the archive are
// generated from this array.
//
// Unlike most page copy — which lives in src/i18n/content.ts split into
// `content.en` / `content.zh` — each issue here carries BOTH locales inline,
// the same shape calendar.ts and teachers.ts use, and for the same reason:
// keeping a week's Chinese and English adjacent is what stops the two from
// drifting. Here the type also *enforces* it — `Localized` requires both keys,
// so a half-translated issue is a build error rather than a silent gap.
// Page-level chrome (the page title, archive labels) still lives in content.ts
// under `enews`.
//
// Issue dates are the SEND date, which is normally the Thursday or Friday
// before the Saturday the issue is about — so consecutive issues are not
// reliably 7 days apart. Nothing here assumes a weekly cadence; `date` is just
// a unique sort key and slug.
//
// The email is generated from THIS file too, by src/lib/email.ts, and served
// at /enews-email/<slug>.html. One edit updates both artifacts, so they cannot
// drift. Never hand-write email HTML.
//
// Flyer images: commit them to public/images/news/ so the SITE hosts them.
// That is what makes them usable in the email — mail clients need an absolute,
// publicly reachable URL. Because public/ is copied wholesale at build time,
// pushing an issue deploys its images even while it is still a DRAFT, which is
// what lets the email be reviewed at the same time as the page. Recurring,
// non-issue-specific art (sponsor logos) lives in public/images/sponsors/
// instead, undated, because the same file is reused across issues.

import { GAP, isGapHref } from "../lib/inline";

/** A string that must exist in both locales. Missing one is a type error. */
export type Localized = { en: string; zh: string };

/** A link whose label is translated but whose target is shared. */
export type LocalizedLink = { label: Localized; href: string };

/**
 * One block inside a section. Sections are documents, not paragraphs: a single
 * "Week 2 School Update" routinely carries a sub-heading, some prose, a list,
 * an image, another sub-heading, and more prose. Blocks render in array order,
 * so the array IS the running order.
 *
 * Prose, list items, sub-headings, and captions all accept the two inline
 * constructs from src/lib/inline.ts — `[label](href)` and `**emphasis**` — so a
 * link mid-sentence stays mid-sentence instead of being demoted to the link row.
 */
export type Block =
  /** A bold sub-heading within a section. Numbered when the section says so. */
  | { block: "subhead"; text: Localized }
  /** One paragraph. */
  | { block: "prose"; text: Localized }
  /** A bullet or numbered list. */
  | { block: "list"; items: Localized[]; ordered?: boolean }
  /**
   * An image mid-section — a campus map, a schedule table, a photo. `alt` is
   * required; describe what the image is FOR, not what it is called.
   */
  | { block: "image"; src: string; alt: Localized; caption?: Localized };

/**
 * Shared by every section. `links` renders as a row of underlined links below
 * the body — use it for downloads and supporting documents, and `cta` (callout
 * only) for the one action the section is actually asking for. A link that
 * belongs inside a sentence goes in the prose, not here.
 */
type SectionBase = {
  title: Localized;
  links?: LocalizedLink[];
  /**
   * Restrict a section to one artifact. Both are rendered from this data, so
   * they stay in step by default — this is the escape hatch for the rare
   * section that genuinely belongs to only one.
   *
   * `"email"` — goes in the email, not on the page. `"web"` — the reverse.
   * Evergreen email boilerplate (the social icons) is NOT this: it
   * lives in src/lib/email.ts because it never changes issue to issue.
   */
  only?: "web" | "email";
};

/**
 * One section of an issue. Sections render in array order.
 *
 * `prose` and `callout` are the general-purpose kinds and differ only in
 * presentation — callout gets a tinted box and a CTA button. `flyer` and
 * `sponsors` stay separate because their shape is genuinely fixed and their
 * presentation is worth defaulting rather than re-deciding weekly.
 *
 * If a week needs a shape none of these covers, add a kind here and a branch in
 * NewsletterIssuePage.astro — never smuggle markup into a string.
 */
export type IssueSection =
  /**
   * Narrative. The principal's note, a weekly update, general announcements.
   * Set `numbered: true` to number the sub-headings — that is how the school's
   * "General Announcements" section reads, as an ordered list of mini-items.
   */
  | (SectionBase & {
      kind: "prose";
      blocks: Block[];
      numbered?: boolean;
      /** e.g. "Warmly,\nAngela\nPrincipal" — rendered in a lighter style; `\n` breaks the line. */
      signoff?: Localized;
    })
  /** A highlighted block with an optional button — volunteer calls, donations. */
  | (SectionBase & {
      kind: "callout";
      blocks: Block[];
      cta?: LocalizedLink;
    })
  /**
   * A pre-made flyer graphic (usually Canva). The same image is used in both
   * locales and in the email — only title, alt, and caption are translated.
   * `image` and `alt` are required: the graphic IS the section.
   */
  | (SectionBase & {
      kind: "flyer";
      /** Site-absolute path, e.g. "/images/news/enews-2026-08-14-flyer.jpg". */
      image: string;
      /**
       * Alt text. Flyers carry their own words, so describe the flyer's
       * PURPOSE for a screen reader rather than restating the title.
       */
      alt: Localized;
      /**
       * The flyer's key facts as real text — times, room numbers, join codes.
       * Text baked into a graphic is invisible to screen readers, to site
       * search, and to anyone who blocks images.
       */
      caption?: Localized;
    })
  /**
   * Sponsor logos. Recurring — the school's gold sponsors appear most weeks —
   * but confirm the roster each issue rather than assuming it is unchanged.
   * Omit a logo's `href` when the correct destination is not certain.
   */
  | (SectionBase & {
      kind: "sponsors";
      logos: { name: string; image: string; href?: string }[];
    });

export type NewsletterIssue = {
  /**
   * Issue date, ISO `YYYY-MM-DD`. Doubles as the URL slug
   * (/enews/2026-08-14/) and as the sort key, so it must be unique.
   */
  date: string;
  /** Human-readable date for display. */
  label: Localized;
  /**
   * Optional urgent one-liner, e.g. "NO SCHOOL 11/28". Appended to the email
   * subject and shown in red under the masthead, so it reads before opening.
   */
  headline?: Localized;
  /**
   * One sentence, ~120–160 chars: used as the page's meta description and as
   * the blurb in the archive list. Lead with what's actually in the issue.
   */
  summary: Localized;
  /**
   * Present = this issue is a DRAFT, staged for review but not announced. The
   * value is a random review token, and while the issue is a draft that token
   * is the ENTIRE URL segment:
   *
   *   draft: "9f3a1c"  ->  /enews/9f3a1c/
   *
   * Two reasons it is not the date, or date + token:
   *
   *   1. A bare dated URL is trivially guessable. Once any issue is published
   *      the pattern is public, and there are only seven plausible dates in a
   *      week — a parent idly editing the URL bar should not be able to land on
   *      an unfinished draft.
   *   2. The send date is not known early in the week. Drafting starts before
   *      anyone knows whether the issue goes out Thursday or Friday, so a date
   *      in the URL would move mid-review and break links already circulated.
   *
   * Generate one per issue with:
   *
   *   openssl rand -hex 3
   *
   * It must be stored here rather than generated at build time, or every build
   * would move the URL and break those same links. `date` may be edited freely
   * while an issue is a draft — the review URL does not depend on it.
   *
   * A draft is built at that tokenized permalink in both locales, so it renders
   * on the real site rather than someone's laptop. But it is excluded from
   * /enews/ (which keeps showing the previous issue), from the archive, from
   * the footer link, and from the sitemap, and it carries `noindex`. The page
   * shows a "draft" banner so no reviewer mistakes it for published.
   *
   * Delete the field when the issue is approved and push again. The issue then
   * moves from /enews/9f3a1c/ to its clean dated URL (/enews/2026-08-21/) and
   * becomes the current issue — which also means the review URL starts 404ing.
   * That is intended: a review link should not outlive the review.
   */
  draft?: string;
  /**
   * The review token for the EMAIL preview page (`/enews-email/<token>.html`),
   * kept independent of `draft` so the two can diverge at publish time.
   * `emailSlug()` (below) falls back to `draft` when this is unset, so a
   * plain draft-in-progress needs nothing extra — this field only matters at
   * Step 7 (Go live): instead of just deleting `draft`, MOVE its value here
   * (`emailToken: "<the same token>"`) before removing it. That keeps the
   * email-preview page — what actually gets copy-pasted into Gmail — at the
   * SAME unguessable-hex URL after publish, rather than jumping to a
   * guessable dated one the moment the issue goes live.
   *
   * A later, separate, deliberate cleanup pass removes this field once an old
   * issue's email preview is no longer needed for reference, which is what
   * retires that issue's `/enews-email/` page for good. Never remove it as a
   * side effect of publishing — only publishing ever ADDS it.
   */
  emailToken?: string;
  /**
   * Known unresolved items, in plain internal prose — "the classroom-use flyer
   * is being regenerated", "Chinese captions need the principal's read". Listed
   * loudly at the top of the draft page so a reviewer cannot miss them, and
   * they BLOCK publication (see the check below).
   *
   * Not `Localized`, unlike everything else here: these are operational notes
   * for whoever reviews the draft, never published copy — an issue carrying
   * gaps cannot be published at all.
   *
   * A missing link URL does NOT belong here. Mark it in place with the `TODO`
   * href sentinel (see src/lib/inline.ts) so the hole is visible in the
   * sentence it belongs to; it is collected automatically.
   */
  gaps?: string[];
  /**
   * Escape hatch: publish DESPITE open gaps, stating why. A string, not a
   * boolean, so the reason is recorded next to the decision.
   *
   * Requires an explicit instruction from the user. Never set this to clear a
   * build failure on your own initiative — the failure is the feature.
   */
  publishWithGaps?: string;
  sections: IssueSection[];
};

/**
 * Issues, newest first. Prepend new ones.
 *
 * While this is empty NO eNews pages are generated at all — /enews/ and
 * /enews/archive/ simply do not exist, rather than existing as empty shells.
 * The footer link is likewise suppressed until the first issue lands (see
 * Footer.astro). The first real issue turns the whole section on.
 */
export const issues: NewsletterIssue[] = [
  {
    // Drafted by Angela on mobile and handed over as an HTML file (2026-12-21).
    // Copy is as drafted. Card contest and OCAC program carried forward under
    // the keep-until-deadline rule; Donate and Sponsors are the standing blocks.
    // Sent Tue 12/22 at 10 AM (Angela), off the usual Friday send; drafted as
    // 12/23, so the image filenames carry that date.
    date: "2026-12-22",
    label: { en: "December 22, 2026", zh: "2026年12月22日" },
    headline: {
      en: "Academic Contest Winners; No School 12/26 & 1/2",
      zh: "學術比賽優勝名單；12/26、1/2 不上課",
    },
    summary: {
      en: "Congratulations to our Academic Contest winners! No school on 12/26 or 1/2 for Winter Break; the 2nd semester starts 1/9.",
      zh: "恭喜校內學術比賽得獎同學！12/26 與 1/2 寒假不上課，1/9 第二學期開學。",
    },
    emailToken: "b5fa0c",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "Our Academic Contest on 12/19 was a success! Congratulations to all our winners, and a round of applause for every student who took part. Thank you to our teachers, staff and parent volunteers.",
              zh: "12/19 的校內學術比賽圓滿結束！恭喜所有得獎同學，也為每一位勇敢參賽的孩子鼓掌。感謝老師、工作人員及志工家長的付出。",
            },
          },
          {
            block: "prose",
            text: {
              en: "A reminder: there is **no school on 12/26 or 1/2** (Winter Break). We return on **1/9** for the 2nd semester. Happy holidays and Happy New Year!",
              zh: "提醒大家：**12/26 與 1/2 寒假停課兩週**，**1/9** 第二學期開學。祝大家佳節愉快、新年快樂！",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Academic Contest Winners", zh: "校內學術比賽優勝名單" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "First-place winners will go on to represent FCS at the ANCCS (北加州中文學校聯合會) academic contest.",
              zh: "各項第一名同學將代表本校參加北加州中文學校聯合會學術比賽。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-23-contest-winners.png",
            alt: {
              en: "Table of the 2026-2027 FCS Academic Contest winners by category and age group. The same list is in the PDF linked below.",
              zh: "2026-2027 校內學術比賽優勝名單表格，依比賽項目及組別列出；同一份名單請見下方 PDF。",
            },
          },
        ],
        links: [
          {
            label: { en: "Download the winners list (PDF)", zh: "下載優勝名單 PDF" },
            href: "/FCS_2026-2027_Academic_Contest_Winners.pdf",
          },
          {
            label: { en: "View contest photos", zh: "看比賽照片" },
            href: "https://photos.app.goo.gl/5Yzxy41zbWWiXSNw8",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              {
                en: "**12/26/2026 & 1/2/2027**: No school (Winter Break)",
                zh: "**12/26/2026、1/2/2027**：不上課（寒假）",
              },
              {
                en: "**1/9/2027**: First Day of 2nd Semester; 1st Semester Report Card",
                zh: "**1/9/2027**：第二學期開學日；第一學期成績單",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: { en: "🔥 NCACLS Video Singing Contest 🔥", zh: "🔥《歌唱影片大賽》開放報名 🔥" },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-23-singing-contest.jpg",
            alt: {
              en: "Flyer for the Video Singing Contest, with contest groups, the $20 fee, the December 31, 2026 deadline and a registration QR code.",
              zh: "歌唱影片大賽宣傳單，列出比賽組別、報名費 $20、2026 年 12 月 31 日截止日期及報名 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Open to students and TAs of member schools, and TCML students. Record one complete Chinese song (between 11/1 and 12/31, no editing) and upload it to YouTube as \"Unlisted.\" $20 fee, **due by 8:00 PM Pacific on 12/31**. Winners get gift cards and e-certificates.",
              zh: "全美中文學校聯合總會主辦。在校生、助教及 TCML 學生皆可參加：錄製一首完整中文歌曲（11/1–12/31 間錄製、不可後製），以「非公開」上傳 YouTube。報名費 $20，**12/31 美西時間晚上 8 點截止**，得獎者有禮卡及電子獎狀。",
            },
          },
          {
            block: "prose",
            text: {
              en: "[Contest details](https://drive.google.com/file/d/1DgLaDXxFJyv7JaDHxpZjHYe4Xfpq_FKu/view) · [Register](https://docs.google.com/forms/d/e/1FAIpQLSfDHWWjjl0zra3vJO-0hETN5n7US1BA9t5f8CEnS-pkvauK7g/viewform) · Questions: [ltc@ncacls.net](mailto:ltc@ncacls.net)",
              zh: "[比賽簡章](https://drive.google.com/file/d/1wELmgrUIHKnKN2g_OYSsCO1aMYattK2m/view) · [報名](https://docs.google.com/forms/d/e/1FAIpQLSfDHWWjjl0zra3vJO-0hETN5n7US1BA9t5f8CEnS-pkvauK7g/viewform) · 問題請洽 [ltc@ncacls.net](mailto:ltc@ncacls.net)",
            },
          },
          {
            block: "subhead",
            text: {
              en: "NCACLS 2027 Year of the Sheep Greeting Card Design Contest",
              zh: "全美總會 2027 羊年春節賀年卡設計比賽",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-11-sheep-card-contest.jpg",
            alt: {
              en: "Flyer for the 2027 Year of the Sheep Lunar New Year Greeting Card Design Contest, with contest groups, the entry deadline, and a QR code for online registration.",
              zh: "2027 羊年春節賀年卡設計比賽宣傳單，列出比賽組別、報名截止日期及線上報名 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The National Council of Associations of Chinese Language Schools (NCACLS) invites students under 18 to design a Lunar New Year card. Make your card, take up to three photos, and upload them with the [entry form](https://forms.gle/axWm9aintjfQDLkB9) by **8:00 PM Pacific on 1/31/2027**. Entry is free, and each group has prizes.",
              zh: "全美中文學校聯合總會邀請 18 歲以下在校生設計春節賀年卡。創作賀年卡並拍下照片（最多三張），於 **2027/1/31 美西時間晚上 8 點**前在線上[報名表](https://forms.gle/axWm9aintjfQDLkB9)上傳作品。免費參加，每組都有獎品！",
            },
          },
          {
            block: "prose",
            text: {
              en: "[Contest rules (English)](https://drive.google.com/file/d/1qVHKNn5m4v5gppUXeofCfx_mh_RWqah4/view) · [Contest rules (Chinese)](https://drive.google.com/file/d/1BcEIT9dvfJzRKSP92-VkLxIiCd8i4VKK/view) · Questions: [ltc@ncacls.net](mailto:ltc@ncacls.net)",
              zh: "[中文簡章](https://drive.google.com/file/d/1BcEIT9dvfJzRKSP92-VkLxIiCd8i4VKK/view) · [英文簡章](https://drive.google.com/file/d/1qVHKNn5m4v5gppUXeofCfx_mh_RWqah4/view) · 問題請洽 [ltc@ncacls.net](mailto:ltc@ncacls.net)",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Taiwan OCAC 2027 Language Study Program for Compatriot Youth",
              zh: "僑委會 2027 海外青年語文研習班",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-18-ocac-language-program.jpg",
            alt: {
              en: "Flyer for Taiwan OCAC's 2027 Language Study Program for Compatriot Youth, showing a Formosan black bear reading a Mandarin book, with applications opening January 1, 2027.",
              zh: "僑委會 2027 海外青年語文研習班宣傳單，台灣黑熊捧讀華語書，2027 年 1 月 1 日開放報名。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Taiwan's Overseas Community Affairs Council (OCAC) offers Mandarin study programs for teens and young adults. For families in the U.S., the **Global Program** includes an online Spring Class (weekends, 3/6–4/25, ages 14–19) and in-person Summer Classes in Taiwan (6/20–7/10 or 7/18–8/14, ages 14–21). Applications open **1/1/2027**; deadlines vary by class, starting **2/12** for the Spring Class.",
              zh: "僑務委員會為海外青年開設華語文研習班。美國地區可報名**全球班**：遠距視訊春季班（3/6–4/25 每週六、日，14 至未滿 20 歲）及赴臺實體暑期班（6/20–7/10 或 7/18–8/14，14 至未滿 22 歲）。**2027/1/1** 開放報名，各梯次截止日不同，春季班最早於 **2/12** 截止。",
            },
          },
          {
            block: "prose",
            text: {
              en: "[Program details (English)](https://www.ocac.gov.tw/OCAC/Eng/Pages/VDetail.aspx?nodeid=7848&pid=92359119) · [Program details (Chinese)](https://www.ocac.gov.tw/OCAC/Pages/VDetail.aspx?nodeid=1378&pid=92358212)",
              zh: "[活動詳情（中文）](https://www.ocac.gov.tw/OCAC/Pages/VDetail.aspx?nodeid=1378&pid=92358212) · [活動詳情（英文）](https://www.ocac.gov.tw/OCAC/Eng/Pages/VDetail.aspx?nodeid=7848&pid=92359119)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from Angela's notes in conversation (2026-12-17): headline makes
    // clear 12/19 is the Academic Contest only (no language or elective
    // classes); contest details are in the portal ("log into the website" read
    // as the school portal; Angela gave the URL fcsapp.faypier.com/users/login).
    // Holiday greeting added at her request. Contest section from Carol Wu's
    // 校內學術比賽通知 email (12/17): tickets, app shutdown, room changes. General
    // update: principal, vice principal, Deborah and 尹清賢 attended the ANCCS
    // board meeting at Green Mountain Retreat on Sun 12/13; photo, no caption.
    // Calendar: every Google Calendar event 12/18–1/18.
    // Draft token generated with `openssl rand -hex 3`.
    date: "2026-12-18",
    label: { en: "December 18, 2026", zh: "2026年12月18日" },
    headline: { en: "12/19: ACADEMIC CONTEST ONLY, NO CLASSES", zh: "12/19 僅舉行學術比賽，不上課" },
    summary: {
      en: "Saturday, 12/19 is the Academic Contest only, with no language or elective classes. Print your admission ticket from the FCS app by 9 AM Saturday.",
      zh: "12/19（六）僅舉行學術比賽，中文課及選修課均不上課。請於週六上午 9 點前在 FCS 系統列印准考證。",
    },
    emailToken: "52cefa",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "This Saturday, **12/19**, is our **Academic Contest only**. There are **no language or elective classes** that day. Please see the contest details below, and remember to **print your admission ticket**.",
              zh: "本週六 **12/19** **僅舉行學術比賽**，當天**中文課及選修課均不上課**。比賽詳情請見下方，並請記得**列印准考證**。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Good luck to all our contestants! Wishing you and your family a happy holiday season, and we look forward to seeing everyone back on **1/9** for the 2nd semester.",
              zh: "祝所有參賽同學比賽順利！也祝大家佳節愉快、新年快樂，**1/9** 第二學期開學再見！",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Academic Contest: Saturday, 12/19", zh: "校內學術比賽：12/19（六）" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "**9:00 AM to 1:00 PM** at Irvington High School. **No ticket, no test:** every contestant must bring a printed **admission ticket**. One ticket covers all the contests your student registered for, and must be shown to the proctor before entering the classroom.",
              zh: "**上午 9 點至下午 1 點**於 Irvington High School 舉行。**沒有准考證不能應考：**請參賽學生列印**准考證**備查。所有比賽項目都用同一張准考證，進入考場前需出示給監考老師。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Print your ticket by 9:00 AM Saturday.** The FCS app shuts down permanently on 12/19. Log into the [FCS app](https://fcsapp.faypier.com/users/login), click **Schedule** under your student on the My Students page, then **PRINT**. [Step-by-step guide](https://drive.google.com/file/d/1dw8TimFXRXkcTLLKsja-vij4n7dFp1c4/view)",
                zh: "**請於週六上午 9 點前列印准考證。**FCS 系統將於 12/19 永久關閉。登入 [FCS 系統](https://fcsapp.faypier.com/users/login)，在 My Students 網頁點選學生資料框裡的 **Schedule**，再點選 **PRINT**。[列印步驟說明](https://drive.google.com/file/d/1dw8TimFXRXkcTLLKsja-vij4n7dFp1c4/view)",
              },
              {
                en: "**Room change:** Western Drawing has moved to **Room 232**.",
                zh: "**教室更改：**西畫改到 **232 號教室**。",
              },
              {
                en: "**Room 228** is the student and parent lounge.",
                zh: "**228 號教室**為學生及家長休息室。",
              },
            ],
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Update", zh: "學校動態" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "This past Sunday, our Principal and Vice Principal, along with Deborah and 尹清賢老師, attended the ANCCS (北加州中文學校聯合會) board meeting at Green Mountain Retreat. It was a great chance to represent FCS and connect with other Chinese school leaders.",
              zh: "上週日，校長、副校長與 Deborah 老師、尹清賢老師出席於 Green Mountain Retreat 舉行的北加聯合會理事會，代表本校與其他中文學校的負責人交流聯誼。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-18-anccs-board-meeting.jpg",
            alt: {
              en: "FCS representatives on the lawn at Green Mountain Retreat for the ANCCS board meeting.",
              zh: "本校代表在 Green Mountain Retreat 北加聯合會理事會會場草坪合影。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              {
                en: "**12/19/2026**: Academic Contest; no classes (1st semester ends)",
                zh: "**12/19/2026**：學術比賽；不上課（第一學期結束）",
              },
              {
                en: "**12/26/2026 & 1/2/2027**: No school (Winter Break)",
                zh: "**12/26/2026、1/2/2027**：不上課（寒假）",
              },
              {
                en: "**1/9/2027**: First Day of 2nd Semester; 1st Semester Report Card",
                zh: "**1/9/2027**：第二學期開學日；第一學期成績單",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "NCACLS 2027 Year of the Sheep Greeting Card Design Contest",
              zh: "全美總會 2027 羊年春節賀年卡設計比賽",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-11-sheep-card-contest.jpg",
            alt: {
              en: "Flyer for the 2027 Year of the Sheep Lunar New Year Greeting Card Design Contest, with contest groups, the entry deadline, and a QR code for online registration.",
              zh: "2027 羊年春節賀年卡設計比賽宣傳單，列出比賽組別、報名截止日期及線上報名 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The National Council of Associations of Chinese Language Schools (NCACLS) invites students under 18 to design a Lunar New Year card. Make your card, take up to three photos, and upload them with the [entry form](https://forms.gle/axWm9aintjfQDLkB9) before the deadline. Entry is free, and each group has prizes.",
              zh: "全美中文學校聯合總會邀請 18 歲以下在校生設計春節賀年卡。創作賀年卡並拍下照片（最多三張），於截止日前在線上[報名表](https://forms.gle/axWm9aintjfQDLkB9)上傳作品。免費參加，每組都有獎品！",
            },
          },
          {
            block: "prose",
            text: {
              en: "[Contest rules (English)](https://drive.google.com/file/d/1qVHKNn5m4v5gppUXeofCfx_mh_RWqah4/view) · [Contest rules (Chinese)](https://drive.google.com/file/d/1BcEIT9dvfJzRKSP92-VkLxIiCd8i4VKK/view) · Questions: [ltc@ncacls.net](mailto:ltc@ncacls.net)",
              zh: "[中文簡章](https://drive.google.com/file/d/1BcEIT9dvfJzRKSP92-VkLxIiCd8i4VKK/view) · [英文簡章](https://drive.google.com/file/d/1qVHKNn5m4v5gppUXeofCfx_mh_RWqah4/view) · 問題請洽 [ltc@ncacls.net](mailto:ltc@ncacls.net)",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Taiwan OCAC 2027 Language Study Program for Compatriot Youth",
              zh: "僑委會 2027 海外青年語文研習班",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-18-ocac-language-program.jpg",
            alt: {
              en: "Flyer for Taiwan OCAC's 2027 Language Study Program for Compatriot Youth, showing a Formosan black bear reading a Mandarin book, with applications opening January 1, 2027.",
              zh: "僑委會 2027 海外青年語文研習班宣傳單，台灣黑熊捧讀華語書，2027 年 1 月 1 日開放報名。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Taiwan's Overseas Community Affairs Council (OCAC) offers Mandarin study programs for teens and young adults. For families in the U.S., the **Global Program** includes an online Spring Class (weekends, 3/6–4/25, ages 14–19) and in-person Summer Classes in Taiwan (6/20–7/10 or 7/18–8/14, ages 14–21). Applications open **1/1/2027**; deadlines vary by class, starting **2/12** for the Spring Class.",
              zh: "僑務委員會為海外青年開設華語文研習班。美國地區可報名**全球班**：遠距視訊春季班（3/6–4/25 每週六、日，14 至未滿 20 歲）及赴臺實體暑期班（6/20–7/10 或 7/18–8/14，14 至未滿 22 歲）。**2027/1/1** 開放報名，各梯次截止日不同，春季班最早於 **2/12** 截止。",
            },
          },
          {
            block: "prose",
            text: {
              en: "[Program details (English)](https://www.ocac.gov.tw/OCAC/Eng/Pages/VDetail.aspx?nodeid=7848&pid=92359119) · [Program details (Chinese)](https://www.ocac.gov.tw/OCAC/Pages/VDetail.aspx?nodeid=1378&pid=92358212)",
              zh: "[活動詳情（中文）](https://www.ocac.gov.tw/OCAC/Pages/VDetail.aspx?nodeid=1378&pid=92358212) · [活動詳情（英文）](https://www.ocac.gov.tw/OCAC/Eng/Pages/VDetail.aspx?nodeid=7848&pid=92359119)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from Angela's notes in conversation (2026-12-08): staff at the
    // ANCCS Winter Market (12/6, announced in the 11/27 and 12/4 issues; two
    // photos she sent, combined side by side; no caption per Angela); this week is the last week of
    // class for the 1st semester (final exam 12/12), Academic Contest 12/19.
    // Calendar: every Google Calendar event 12/11–1/11 plus the proctor briefing.
    // Draft token generated with `openssl rand -hex 3`.
    date: "2026-12-11",
    label: { en: "December 11, 2026", zh: "2026年12月11日" },
    summary: {
      en: "Final exam and the last day of the 1st semester this Saturday, 12/12, then the Academic Contest on 12/19. Plus FCS at the ANCCS Winter Market.",
      zh: "本週六 12/12 期末考、第一學期最後一天，12/19 學術比賽。另有本校參加北加州中文學校聯合會冬藏惜福市集的照片。",
    },
    emailToken: "edc7a1",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "This Saturday, **12/12**, is our **final exam** and the **last day of class for the 1st semester**. The week after, **12/19**, is our **Academic Contest** (no regular classes). Thank you for a wonderful semester, and good luck to all our students!",
              zh: "本週六 **12/12** 是**期末考**，也是**第一學期最後一天上課**。下週 **12/19** 是**學術比賽**（不上課）。感謝大家這學期的參與與支持，祝同學們考試順利！",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "FCS at the ANCCS Winter Market", zh: "本校參加冬藏惜福文化創意市集" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS staff joined the Association of Northern California Chinese Schools (ANCCS) 2026 Winter Cultural & Creative Market on Sunday, 12/6. Thank you to everyone who came out!",
              zh: "本校教職員於 12/6（日）參加北加州中文學校聯合會 2026 冬藏惜福文化創意市集。感謝所有到場支持的朋友！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-11-anccs-winter-market.jpg",
            alt: {
              en: "Two photos of FCS staff at the ANCCS Winter Market: a selfie in the busy market hall, and a group photo in front of a storybook library backdrop.",
              zh: "本校教職員在冬藏惜福市集的兩張照片：熱鬧市集會場中的自拍，以及在童話圖書館背景前的合照。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              {
                en: "**12/12/2026**: Final Exam; Last Day of 1st Semester; Academic Contest proctor briefing (11 AM, Room 218)",
                zh: "**12/12/2026**：期末考、第一學期最後一天；學術比賽監考說明會（上午 11 點，218 室）",
              },
              {
                en: "**12/19/2026**: Academic Contest; no classes (1st semester ends)",
                zh: "**12/19/2026**：學術比賽；不上課（第一學期結束）",
              },
              {
                en: "**12/26/2026 & 1/2/2027**: No school (Winter Break)",
                zh: "**12/26/2026、1/2/2027**：不上課（寒假）",
              },
              {
                en: "**1/9/2027**: First Day of 2nd Semester; 1st Semester Report Card",
                zh: "**1/9/2027**：第二學期開學日；第一學期成績單",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "8 FCS Students Win the 2026 ANCCS Student Volunteer Service Award",
              zh: "恭喜本校 8 位同學榮獲 2026 北加州中文學校聯合會學生志工服務獎",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-11-volunteer-service-award.jpg",
            alt: {
              en: "FCS award recipients holding their certificates at the ANCCS Student Volunteer Service Award ceremony.",
              zh: "本校得獎同學在北加州中文學校聯合會學生志工服務獎頒獎典禮上手持獎狀合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Congratulations to our 8 students on receiving the **2026 ANCCS 2nd Student Volunteer Service Award**! Thank you for your dedication to community service and cultural heritage beyond your busy academic schedules. We are so proud of you!",
              zh: "恭喜本校 8 位同學榮獲**「2026年北加州中文學校聯合會（ANCCS）第二屆學生志工服務獎」**！感謝同學們在課業之餘積極走入社區，以行動實踐文化傳承與奉獻社會的精神，全校師生同感驕傲！",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Gold Award:** Cady Tan, Ethan Lin, Hsuan Tung Liu, Jessica Kan",
                zh: "**金獎：**陳穎珊、林毅丞、劉軒彤、簡沛禧",
              },
              { en: "**Silver Award:** Isabel Wang", zh: "**銀獎：**王中芸" },
              {
                en: "**Bronze Award:** Jie Sen Goh, Qianyi Zhang, Ashley Chen",
                zh: "**銅獎：**吳劼燊、張謙儀、陳以蓁",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "News coverage (Chinese): [Epoch Times](https://sf.epochtimes.com/2026/12/06/68559.html)",
              zh: "大紀元報導：[閱讀全文](https://sf.epochtimes.com/2026/12/06/68559.html)",
            },
          },
          {
            block: "subhead",
            text: {
              en: "NCACLS 2027 Year of the Sheep Greeting Card Design Contest",
              zh: "全美總會 2027 羊年春節賀年卡設計比賽",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-12-11-sheep-card-contest.jpg",
            alt: {
              en: "Flyer for the 2027 Year of the Sheep Lunar New Year Greeting Card Design Contest, with contest groups, the entry deadline, and a QR code for online registration.",
              zh: "2027 羊年春節賀年卡設計比賽宣傳單，列出比賽組別、報名截止日期及線上報名 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The National Council of Associations of Chinese Language Schools (NCACLS) invites students under 18 to design a Lunar New Year card. Make your card, take up to three photos, and upload them with the [entry form](https://forms.gle/axWm9aintjfQDLkB9) before the deadline. Entry is free, and each group has prizes.",
              zh: "全美中文學校聯合總會邀請 18 歲以下在校生設計春節賀年卡。創作賀年卡並拍下照片（最多三張），於截止日前在線上[報名表](https://forms.gle/axWm9aintjfQDLkB9)上傳作品。免費參加，每組都有獎品！",
            },
          },
          {
            block: "prose",
            text: {
              en: "[Contest rules (English)](https://drive.google.com/file/d/1qVHKNn5m4v5gppUXeofCfx_mh_RWqah4/view) · [Contest rules (Chinese)](https://drive.google.com/file/d/1BcEIT9dvfJzRKSP92-VkLxIiCd8i4VKK/view) · Questions: [ltc@ncacls.net](mailto:ltc@ncacls.net)",
              zh: "[中文簡章](https://drive.google.com/file/d/1BcEIT9dvfJzRKSP92-VkLxIiCd8i4VKK/view) · [英文簡章](https://drive.google.com/file/d/1qVHKNn5m4v5gppUXeofCfx_mh_RWqah4/view) · 問題請洽 [ltc@ncacls.net](mailto:ltc@ncacls.net)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from Angela's notes in conversation (2026-12-01): wish everyone
    // a happy Thanksgiving, keep it simple, carry the general announcements.
    // Calendar: every Google Calendar event 12/4–1/4 plus the proctor
    // briefing; ANCCS market left off (Angela). AC Makeup Class 2 moved from
    // 12/5 to Sun 12/6, then removed from the list on request (2026-12-03). The proctor sign-up deadline (12/1) has passed,
    // so the dated wording is dropped; the form was still accepting responses
    // on 12/1 when Angela approved the issue.
    // Draft token generated with `openssl rand -hex 3`.
    date: "2026-12-04",
    label: { en: "December 4, 2026", zh: "2026年12月4日" },
    summary: {
      en: "Welcome back from Thanksgiving! Classes resume Saturday, 12/5, with the final exam on 12/12.",
      zh: "感恩節假期結束，歡迎回來！12/5（六）恢復上課，12/12 期末考。",
    },
    emailToken: "811347",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "I hope everyone had a wonderful Thanksgiving with family and friends! Welcome back to class this **Saturday, 12/5**. We have just one more week of class before the **final exam on 12/12**, so let's finish the semester strong.",
              zh: "希望大家都和家人朋友度過了一個溫馨愉快的感恩節！**12/5（六）**恢復上課，再上一週就是 **12/12 期末考**，讓我們一起把這學期圓滿完成。",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              {
                en: "**12/12/2026**: Final Exam; Last Day of 1st Semester; Academic Contest proctor briefing (11 AM, Room 218)",
                zh: "**12/12/2026**：期末考、第一學期最後一天；學術比賽監考說明會（上午 11 點，218 室）",
              },
              {
                en: "**12/19/2026**: Academic Contest; no classes (1st semester ends)",
                zh: "**12/19/2026**：學術比賽；不上課（第一學期結束）",
              },
              {
                en: "**12/26/2026 & 1/2/2027**: No school (Winter Break)",
                zh: "**12/26/2026、1/2/2027**：不上課（寒假）",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Academic Contest Proctors Still Needed",
              zh: "學術比賽仍需監考家長",
            },
          },
          {
            block: "prose",
            text: {
              en: "Our Academic Contest is on **Saturday, 12/19, 9 AM to 1 PM** at Irvington High School, and we need **28 parent volunteers** to help proctor. It's easy, and it **waives one regular safety patrol duty**. Please pick at least two time slots; we'll assign slots based on need. Proctors attend a short briefing on **12/12 at 11 AM in Room 218**.",
              zh: "本學年校內學術比賽將於 **12/19（六）上午 9 點至下午 1 點**在 Irvington High School 舉行，需要 **28 位家長**協助監考。監考很簡單，並可**免除一次常規安全巡邏**。請至少填寫兩個時段，實際時段將依人力安排。監考說明會於 **12/12 上午 11 點，218 室**舉行。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Sign up to proctor](https://forms.gle/6CueVhwX93d3GDgcA)**. Thank you!",
              zh: "**[監考登記](https://forms.gle/6CueVhwX93d3GDgcA)**。謝謝大家！",
            },
          },
          {
            block: "subhead",
            text: {
              en: "ANCCS 2026 Winter Cultural & Creative Market (12/6)",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集（12/6）",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-anccs-winter-market.jpg",
            alt: {
              en: "Flyer for the ANCCS 2026 Winter Cultural & Creative Market, with the date, activities, schedule, and QR codes for tokens and free admission.",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集宣傳單，列出日期、活動內容、流程，以及代幣預購與免費入場的 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Join the Association of Northern California Chinese Schools (ANCCS) at the 南灣華僑文教中心 (100 S Milpitas Blvd, Milpitas). Admission is free with registration.",
              zh: "歡迎參加北加州中文學校聯合會主辦的市集，地點在南灣華僑文教中心（100 S Milpitas Blvd, Milpitas），免費報名入場。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Register for free admission](https://www.zeffy.com/en-US/ticketing/copy-40)** (storytelling sign-up is here too) · [Pre-purchase tokens](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
              zh: "**[免費報名入場](https://www.zeffy.com/en-US/ticketing/copy-40)**（上台說故事也在此報名）· [預購代幣](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed 2026-11-19, ahead of time: no school 11/28 (Thanksgiving), so
    // Angela asked to prepare this issue early. Thanksgiving card is Angela's
    // graphic (Chinese only), so the English caption translates it.
    // Calendar, ANCCS market and proctor call carried forward from 11/20.
    // Approved 11/19 and published early (Angela traveling); releaseCutoff
    // keeps it out of latest.json until 11/26, after the 11/20 send.
    date: "2026-11-27",
    label: { en: "November 27, 2026", zh: "2026年11月27日" },
    headline: { en: "NO SCHOOL 11/28", zh: "11/28 不上課" },
    summary: {
      en: "Happy Thanksgiving from FCS! No school on 11/28; see you on 12/5.",
      zh: "費利蒙中文學校祝大家感恩節快樂！11/28 不上課，12/5 見！",
    },
    emailToken: "ca55ff",
    sections: [
      {
        kind: "flyer",
        title: { en: "Happy Thanksgiving! NO SCHOOL 11/28", zh: "感恩節快樂！11/28 不上課" },
        image: "/images/news/enews-2026-11-27-thanksgiving.jpg",
        alt: {
          en: "Fremont Chinese School Thanksgiving card with a turkey in a pilgrim hat, a pumpkin, and autumn leaves.",
          zh: "費利蒙中文學校感恩節賀卡，畫有戴著清教徒帽的火雞、南瓜與秋葉。",
        },
        caption: {
          en: "At FCS, we are so grateful for all of your support. We appreciate and love you all. Happy Thanksgiving! There is **no school on Saturday, 11/28**; see you on **12/5**.",
          zh: "**11/28（六）不上課**，我們 **12/5** 見！",
        },
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              { en: "**11/28/2026**: No school (Thanksgiving)", zh: "**11/28/2026**：不上課（感恩節）" },
              {
                en: "**12/1/2026**: Academic Contest proctor sign-up deadline",
                zh: "**12/1/2026**：學術比賽監考登記截止",
              },
              { en: "**12/5/2026**: AC Makeup Class 2", zh: "**12/5/2026**：學分班補課二" },
              {
                en: "**12/6/2026** (Sun): ANCCS Winter Cultural & Creative Market",
                zh: "**12/6/2026**（日）：北加州中文學校聯合會冬藏惜福文化創意市集",
              },
              {
                en: "**12/12/2026**: Final Exam; Last Day of 1st Semester; Academic Contest proctor briefing (11 AM, Room 218)",
                zh: "**12/12/2026**：期末考、第一學期最後一天；學術比賽監考說明會（上午 11 點，218 室）",
              },
              {
                en: "**12/19/2026**: Academic Contest; no classes (1st semester ends)",
                zh: "**12/19/2026**：學術比賽；不上課（第一學期結束）",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Academic Contest Proctors Needed (sign up by 12/1)",
              zh: "學術比賽徵求監考家長（12/1 前登記）",
            },
          },
          {
            block: "prose",
            text: {
              en: "Our Academic Contest is on **Saturday, 12/19, 9 AM to 1 PM** at Irvington High School, and we need **28 parent volunteers** to help proctor. It's easy, and it **waives one regular safety patrol duty**. Please pick at least two time slots; we'll assign slots based on need. Proctors attend a short briefing on **12/12 at 11 AM in Room 218**.",
              zh: "本學年校內學術比賽將於 **12/19（六）上午 9 點至下午 1 點**在 Irvington High School 舉行，需要 **28 位家長**協助監考。監考很簡單，並可**免除一次常規安全巡邏**。請至少填寫兩個時段，實際時段將依人力安排。監考說明會於 **12/12 上午 11 點，218 室**舉行。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Sign up to proctor](https://forms.gle/6CueVhwX93d3GDgcA)** by **12/1**. Thank you!",
              zh: "**[監考登記](https://forms.gle/6CueVhwX93d3GDgcA)**，請於 **12/1** 前完成。謝謝大家！",
            },
          },
          {
            block: "subhead",
            text: {
              en: "ANCCS 2026 Winter Cultural & Creative Market (12/6)",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集（12/6）",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-anccs-winter-market.jpg",
            alt: {
              en: "Flyer for the ANCCS 2026 Winter Cultural & Creative Market, with the date, activities, schedule, and QR codes for tokens and free admission.",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集宣傳單，列出日期、活動內容、流程，以及代幣預購與免費入場的 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Join the Association of Northern California Chinese Schools (ANCCS) at the 南灣華僑文教中心 (100 S Milpitas Blvd, Milpitas). Admission is free with registration.",
              zh: "歡迎參加北加州中文學校聯合會主辦的市集，地點在南灣華僑文教中心（100 S Milpitas Blvd, Milpitas），免費報名入場。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Register for free admission](https://www.zeffy.com/en-US/ticketing/copy-40)** (storytelling sign-up is here too) · [Pre-purchase tokens](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
              zh: "**[免費報名入場](https://www.zeffy.com/en-US/ticketing/copy-40)**（上台說故事也在此報名）· [預購代幣](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from Angela's notes in conversation (2026-11-19): celebrate the
    // 11/14 Food Festival, which raised over $2,000 for the 2027 Lunar New
    // Year raffle prizes. Collage built by Claude from five photos Angela
    // sent; the rice-ball photo is cropped to drop a classroom poster.
    // Calendar: every Google Calendar event 11/20–12/20, plus the ANCCS
    // market (12/6), whose 11/6 announcement and flyer are carried forward.
    // Proctor call condensed from Carol Wu's 學術競賽組 email Angela pasted.
    // Draft token generated with `openssl rand -hex 3`.
    date: "2026-11-20",
    label: { en: "November 20, 2026", zh: "2026年11月20日" },
    summary: {
      en: "Thank you! Our Fundraising Food Festival raised over $2,000 for the 2027 Lunar New Year raffle prizes.",
      zh: "謝謝大家！募款小吃義賣共募得超過 $2,000，將用於 2027 年新春聯歡摸彩獎品。",
    },
    emailToken: "222f6b",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "Thank you for making last Saturday's Fundraising Food Festival such a success! Together we raised **over $2,000**, which will go toward the raffle prizes at our 2027 Lunar New Year celebration. A huge thank-you to the parent volunteers who cooked, set up and ran the tables, and to every family who stopped by for a bite.",
              zh: "感謝大家讓上週六的募款小吃義賣圓滿成功！我們一起募得**超過 $2,000**，將用於 2027 年新春聯歡活動的摸彩獎品。特別感謝準備美食、佈置與顧攤位的志工家長們，也謝謝每一個前來捧場的家庭。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Next, I need your help: our Academic Contest on **Saturday, 12/19** needs **28 parent proctors**. Proctoring is easy, and it waives one regular safety patrol duty. Please **[sign up](https://forms.gle/6CueVhwX93d3GDgcA) by 12/1** (details below). Thank you!",
              zh: "接下來需要大家的幫忙：**12/19（六）**的學術比賽需要 **28 位家長**協助監考。監考很簡單，還可以免除一次常規安全巡邏。請於 **12/1 前[登記](https://forms.gle/6CueVhwX93d3GDgcA)**（詳見下方公告）。謝謝大家！",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 13 Recap: Food Festival", zh: "第十三週回顧：募款小吃義賣" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-11-20-food-festival-collage.jpg",
            alt: {
              en: "Collage from the Food Festival: parent volunteers behind tables of boba and snacks, families lining the hallway, volunteers selling persimmons, rows of 碗粿, and volunteers making rice balls.",
              zh: "小吃義賣拼貼照：志工家長站在珍奶與點心攤位後、家長學生在走廊排隊、志工義賣柿子、整桌碗粿，以及志工現場製作飯糰。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The hallway was packed all morning! Thank you for helping us raise over $2,000 for our Lunar New Year raffle. [See this week's photos](https://photos.google.com/share/AF1QipNvP7WC4DGncO1_GQmNEfuJ1-GR78NqRNRtbYFPOTe8bGhozsRqxqy9yX18WqVeRQ?key=RzZzNktpWTM0WUJaME81VUtqSE1DdDcxZkxaRHFn).",
              zh: "義賣當天走廊人潮不斷！謝謝大家幫忙為新春摸彩募得超過 $2,000。[查看本週照片](https://photos.google.com/share/AF1QipNvP7WC4DGncO1_GQmNEfuJ1-GR78NqRNRtbYFPOTe8bGhozsRqxqy9yX18WqVeRQ?key=RzZzNktpWTM0WUJaME81VUtqSE1DdDcxZkxaRHFn)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              { en: "**11/28/2026**: No school (Thanksgiving)", zh: "**11/28/2026**：不上課（感恩節）" },
              {
                en: "**12/1/2026**: Academic Contest proctor sign-up deadline",
                zh: "**12/1/2026**：學術比賽監考登記截止",
              },
              { en: "**12/5/2026**: AC Makeup Class 2", zh: "**12/5/2026**：學分班補課二" },
              {
                en: "**12/6/2026** (Sun): ANCCS Winter Cultural & Creative Market",
                zh: "**12/6/2026**（日）：北加州中文學校聯合會冬藏惜福文化創意市集",
              },
              {
                en: "**12/12/2026**: Final Exam; Last Day of 1st Semester; Academic Contest proctor briefing (11 AM, Room 218)",
                zh: "**12/12/2026**：期末考、第一學期最後一天；學術比賽監考說明會（上午 11 點，218 室）",
              },
              {
                en: "**12/19/2026**: Academic Contest; no classes (1st semester ends)",
                zh: "**12/19/2026**：學術比賽；不上課（第一學期結束）",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Academic Contest Proctors Needed (sign up by 12/1)",
              zh: "學術比賽徵求監考家長（12/1 前登記）",
            },
          },
          {
            block: "prose",
            text: {
              en: "Our Academic Contest is on **Saturday, 12/19, 9 AM to 1 PM** at Irvington High School, and we need **28 parent volunteers** to help proctor. It's easy, and it **waives one regular safety patrol duty**. Please pick at least two time slots; we'll assign slots based on need. Proctors attend a short briefing on **12/12 at 11 AM in Room 218**.",
              zh: "本學年校內學術比賽將於 **12/19（六）上午 9 點至下午 1 點**在 Irvington High School 舉行，需要 **28 位家長**協助監考。監考很簡單，並可**免除一次常規安全巡邏**。請至少填寫兩個時段，實際時段將依人力安排。監考說明會於 **12/12 上午 11 點，218 室**舉行。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Sign up to proctor](https://forms.gle/6CueVhwX93d3GDgcA)** by **12/1**. Thank you!",
              zh: "**[監考登記](https://forms.gle/6CueVhwX93d3GDgcA)**，請於 **12/1** 前完成。謝謝大家！",
            },
          },
          {
            block: "subhead",
            text: {
              en: "55th Anniversary T-Shirts: Order Extras by 11/21",
              zh: "55 週年紀念 T 恤加購（11/21 截止）",
            },
          },
          {
            block: "prose",
            text: {
              en: "To celebrate FCS's 55th anniversary, every student, teacher and staff member will receive a free commemorative t-shirt. Parents, TAs and family members can order their own for **$15 each**. **[Order by Saturday, 11/21](https://docs.google.com/forms/d/e/1FAIpQLSfuxPGDAcZEM2l1v6BJouUnHA22naKaKZOMhzV6j05sjBUmqA/viewform)**.",
              zh: "為慶祝創校 55 週年，每位學生、老師及行政人員都將獲贈一件紀念 T 恤。家長、助教或家人如想擁有一件，歡迎加購，**每件 $15**。**[請於 11/21（六）前填表](https://docs.google.com/forms/d/e/1FAIpQLSfuxPGDAcZEM2l1v6BJouUnHA22naKaKZOMhzV6j05sjBUmqA/viewform)**。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "ANCCS 2026 Winter Cultural & Creative Market (12/6)",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集（12/6）",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-anccs-winter-market.jpg",
            alt: {
              en: "Flyer for the ANCCS 2026 Winter Cultural & Creative Market, with the date, activities, schedule, and QR codes for tokens and free admission.",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集宣傳單，列出日期、活動內容、流程，以及代幣預購與免費入場的 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Join the Association of Northern California Chinese Schools (ANCCS) at the 南灣華僑文教中心 (100 S Milpitas Blvd, Milpitas). Admission is free with registration.",
              zh: "歡迎參加北加州中文學校聯合會主辦的市集，地點在南灣華僑文教中心（100 S Milpitas Blvd, Milpitas），免費報名入場。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Register for free admission](https://www.zeffy.com/en-US/ticketing/copy-40)** (storytelling sign-up is here too) · [Pre-purchase tokens](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
              zh: "**[免費報名入場](https://www.zeffy.com/en-US/ticketing/copy-40)**（上台說故事也在此報名）· [預購代幣](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from Angela's notes in conversation (2026-11-10): the food
    // festival is the headline; reuse the 11/6 flyer and point families to
    // the office. Draft token generated with `openssl rand -hex 3`.
    // 碗粿 pre-orders closed 11/11, so only pickup is mentioned.
    // Calendar: every Google Calendar event 11/13–12/13.
    // Teacher visit: facts from Angela's social media post (28 years teaching
    // at FCS, retired nearly ten years, taught Angela in 5th grade in 1998,
    // will substitute one AC class). Angela's mom (1998 room parent) is in
    // both photos; Angela confirmed she is on the right in the recent one. Essay contest: Sing Tao story Angela linked; it names no
    // FCS winners, so the names come from Angela (all three 優秀作品獎).
    // Photo added 11/12; 高以斌 entered but did not win, so the caption names
    // everyone without labeling who won (the text already says).
    date: "2026-11-13",
    label: { en: "November 13, 2026", zh: "2026年11月13日" },
    summary: {
      en: "Our Fundraising Food Festival is tomorrow, 11/14! Stop by in front of the office (Room 229) to grab a bite and support our 2027 Lunar New Year celebration.",
      zh: "募款小吃義賣就在明天（11/14）！歡迎到辦公室前（229 室）品嚐美食，一起為 2027 年新春聯歡活動籌款。",
    },
    emailToken: "c2784e",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "Our Fundraising Food Festival is **tomorrow, Saturday, 11/14**! Please stop by in front of the office (Room 229) during school to grab a snack or lunch. Every purchase helps bring our 2027 Lunar New Year celebration to life. A big thank-you to the parent volunteers who are cooking and running the tables!",
              zh: "募款小吃義賣就在**明天 11/14（六）**！上課期間歡迎到辦公室前（229 室）買點心或午餐，每一份購買都是在為 2027 年新春聯歡活動出一份力。也特別感謝負責準備美食、顧攤位的志工家長們！",
            },
          },
          {
            block: "prose",
            text: {
              en: "This week I also had a very special visitor: my 5th grade teacher, 周麗芳老師, came back to FCS (more below). Seeing her again, in the same school where she taught me, meant so much to me, and it motivates me to keep serving this community.",
              zh: "這週我也迎來一位非常特別的訪客：我五年級的老師周麗芳老師回校探視（詳見下方）。能在當年她教我的學校與她重逢，對我意義非凡，也更激勵我繼續為這個社區服務。",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Food Festival Is Tomorrow!", zh: "小吃義賣就在明天！" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-food-festival-flyer-v2.jpg",
            alt: {
              en: "FCS Food Fundraising flyer picturing the menu, from braised pork rice and Wan Gui to boba milk tea and cotton candy.",
              zh: "費利蒙中文學校小吃義賣宣傳單，圖示滷肉飯、碗粿、珍珠奶茶、棉花糖等菜單品項。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Pre-ordered 碗粿 (Wan Gui)? Pick it up at the table and pay there.",
              zh: "已預訂碗粿的家長，請至攤位取餐並付款。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Week 12 Recap: A Visit from 周麗芳老師", zh: "第十二週回顧：周麗芳老師回校探視" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-11-13-teacher-visit.jpg",
            alt: {
              en: "Principal Angela Ha smiling with her former teacher 周麗芳老師 and her mom in a classroom at FCS.",
              zh: "夏芷筠校長與周麗芳老師及夏校長的母親在費利蒙中文學校教室內合影。",
            },
            caption: {
              en: "From left: Principal Angela Ha, 周麗芳老師, and Angela's mom, who was the class room parent back in 1998.",
              zh: "左起：夏芷筠校長、周麗芳老師，以及當年擔任班級家長的夏校長母親。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-11-13-class-53-1998.jpg",
            alt: {
              en: "1998 class photo of FCS Class 53, with 周麗芳老師 and a young Angela Ha labeled.",
              zh: "1998 年費利蒙中文學校第 53 班合照，標示出周麗芳老師與當年的夏芷筠。",
            },
          },
          {
            block: "prose",
            text: {
              en: "周麗芳老師 taught Chinese at FCS for 28 years and retired nearly ten years ago. Last Saturday she came back to visit Principal Angela Ha, one of her 5th grade students in 1998. 周老師 has also kindly offered to substitute for one of our AC classes. Thank you, 周老師!",
              zh: "周麗芳老師在本校任教中文長達 28 年，退休將近十年。上週六她回校探視現任校長夏芷筠（周老師 1998 年授課的五年級學生），展現深厚的師生傳承。周老師此行也熱心表示將協助代課學分班一次，謝謝周老師！",
            },
          },
          {
            block: "prose",
            text: {
              en: "[See this week's photos](https://photos.app.goo.gl/mFWTe51bTxERLmrQ9)",
              zh: "[查看本週照片](https://photos.app.goo.gl/mFWTe51bTxERLmrQ9)",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              { en: "**11/14/2026**: Fundraising Food Festival", zh: "**11/14/2026**：募款小吃義賣" },
              { en: "**11/28/2026**: No school (Thanksgiving)", zh: "**11/28/2026**：不上課（感恩節）" },
              { en: "**12/5/2026**: AC Makeup Class 2", zh: "**12/5/2026**：學分班補課二" },
              {
                en: "**12/12/2026**: Final Exam; Last Day of 1st Semester",
                zh: "**12/12/2026**：期末考、第一學期最後一天",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: { en: "Good Luck on the TOCFL!", zh: "TOCFL 考試加油！" },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-11-13-tocfl-students.jpg",
            alt: {
              en: "Five FCS students and a staff member standing outside the test center on TOCFL test day.",
              zh: "TOCFL 考試當天，五位學生與一位老師在考場外合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Last Sunday (11/8), our students took the TOCFL (Test of Chinese as a Foreign Language). Great job, everyone! Thank you also to Rose for the snacks and drinks she thoughtfully prepared for them.",
              zh: "上週日（11/8）學生們參加了 TOCFL 華語文能力測驗，加油學生們！也謝謝 Rose 為他們細心準備的點心與飲料。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Awards in the Sun Yat-sen Birthday Essay Contest",
              zh: "國父誕辰紀念徵文比賽獲獎",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-11-13-essay-contest-awards.jpg",
            alt: {
              en: "Three FCS students holding their essay contest certificates beside a bust of Dr. Sun Yat-sen, with a classmate holding a Fremont Chinese School sign and their teacher.",
              zh: "三位學生手持徵文比賽獎狀，與同學及老師在國父銅像旁合影。",
            },
            caption: {
              en: "From left: 劉怡婷, 譚嘉甯, 高以斌, Deborah老師 and 高予仙.",
              zh: "照片左起：劉怡婷、譚嘉甯、高以斌、Deborah老師、高予仙。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Congratulations to our AP teacher 謝明暐老師 (Ms. Mingwei Shieh) and her students 劉怡婷, 譚嘉甯 and 高予仙, who each received an Excellence Award (優秀作品獎) in the essay contest commemorating Dr. Sun Yat-sen's birthday! [Read the news story](https://www.singtaousa.com/2026/11/08/news/usa/bay-area-commemorates-sun-yat-sen-2/) (in Chinese).",
              zh: "恭喜 AP 班謝明暐老師與劉怡婷、譚嘉甯、高予仙三位同學，榮獲國父誕辰紀念徵文比賽優秀作品獎！[閱讀星島日報報導](https://www.singtaousa.com/2026/11/08/news/usa/bay-area-commemorates-sun-yat-sen-2/)。",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from the draft Angela pasted in conversation (2026-11-02).
    // Draft token generated with `openssl rand -hex 3`.
    // Halloween collage: 9-photo collage Angela sent in conversation.
    // Food festival: time, place (in front of the office, Room 229), and
    // purpose (2027 Lunar New Year celebration) from Angela's updated flyer.
    // No menu list in the text: the flyer shows it (Angela, 2026-11-05).
    // Pre-orders are 碗粿 only, via a Google Form.
    // AC flyer: Angela's export; 12:30 PM cutoff and 9 AM–1 PM from it.
    // ANCCS winter market: flyer from Angela; the two links are what its QR
    // codes encode (Zeffy token pre-purchase, Zeffy free admission), and the
    // street address is from those Zeffy pages.
    // Calendar: every Google Calendar event 11/6–12/6, plus the 12/19
    // contest from Angela's draft.
    date: "2026-11-06",
    label: { en: "November 6, 2026", zh: "2026年11月6日" },
    summary: {
      en: "A Halloween recap with photos, pre-orders for the 11/14 Fundraising Food Festival, and a last reminder that Academic Contest sign-up closes tomorrow, 11/7.",
      zh: "萬聖節活動回顧與照片、11/14 募款小吃義賣預訂資訊，以及學術比賽報名明天（11/7）截止的最後提醒。",
    },
    emailToken: "746d8a",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "Our Halloween event was a huge success! Thank you to all the kids who came dressed up, and to the parent volunteers and teachers who helped hand out candy and keep everything running smoothly. Everyone's energy made it such a fun day. You'll find a recap and photos below.",
              zh: "萬聖節活動辦得非常成功！感謝所有穿上服裝來參加的孩子們，以及幫忙發糖果、維持現場秩序的志工家長與老師們，大家的熱情讓這一天充滿歡笑。活動回顧與照片請見下方。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Looking ahead, on **Saturday, 11/14**, we'll hold a smaller fundraising food festival to support our 2027 Lunar New Year celebration. You can pre-order 碗粿 (Wan Gui) using the link below.",
              zh: "接下來，**11/14（六）**我們將舉辦一場小型的募款小吃義賣，為 2027 年新春聯歡活動籌款。碗粿可事先預訂，預訂連結請見下方說明。",
            },
          },
          {
            block: "prose",
            text: {
              en: "One more reminder: Academic Contest sign-up closes **tomorrow, Saturday, 11/7**, so please sign up soon if you haven't yet!",
              zh: "另外提醒，學術比賽報名將於**明天 11/7（六）**截止，還沒報名的同學請把握時間！",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Academic Contest Sign-up Closes Tomorrow", zh: "學術比賽報名即將截止" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-ac-registration-flyer.jpg",
            alt: {
              en: "FCS 2026 Academic Contest registration flyer showing a student writing at a desk, with the sign-up deadline and contest date.",
              zh: "費利蒙中文學校 2026 學術比賽報名宣傳單，畫面為學生伏案書寫，並列出報名截止與比賽日期。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Reminder: Academic Contest sign-up closes **tomorrow, Saturday, 11/7, at 12:30 PM**. The contest itself is on **Saturday, 12/19**. Students can choose up to three events; please make sure their time slots and age groups don't conflict.",
              zh: "提醒：學術比賽（Academic Contest）報名將於**明天 11/7（六）中午 12:30** 截止，比賽日為 **12/19（六）**。每位學生最多可報名三個項目，請留意各項目的時段與年齡組別不要衝突。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Sign up online here](https://fcsapp.faypier.com/users/login)** · [Contest details and step-by-step guide](/academic-contest). Questions? Email [ac@fremontchineseschool.org](mailto:ac@fremontchineseschool.org).",
              zh: "**[點此線上報名](https://fcsapp.faypier.com/users/login)** · [比賽詳情與報名步驟說明](/zh/academic-contest)。如有疑問，請來信 [ac@fremontchineseschool.org](mailto:ac@fremontchineseschool.org)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Fundraising Food Festival (11/14)", zh: "募款小吃義賣（11/14）" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-food-festival-flyer-v2.jpg",
            alt: {
              en: "FCS Food Fundraising flyer picturing the menu, from braised pork rice and Wan Gui to boba milk tea and cotton candy.",
              zh: "費利蒙中文學校小吃義賣宣傳單，圖示滷肉飯、碗粿、珍珠奶茶、棉花糖等菜單品項。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Come enjoy some delicious food and help bring our 2027 Lunar New Year celebration to life!",
              zh: "邀請大家來品嚐美食，一起為 2027 年新春聯歡活動籌款！",
            },
          },
          {
            block: "prose",
            text: {
              en: "**碗粿 (Wan Gui) is available for pre-order**, so you can be sure to get yours before it sells out. **[Pre-order here](https://forms.gle/SJdZSEpdo3PdDdZ87)** by **Wednesday, 11/11**. Wan Gui is $5 each; pay when you pick up on 11/14.",
              zh: "**碗粿開放預訂**，預訂後就不怕售完！**[請點此預訂](https://forms.gle/SJdZSEpdo3PdDdZ87)**，預訂截止：**11/11（三）**。碗粿每份 $5，11/14 取餐時付款。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Week 11 Recap: Halloween Event", zh: "第十一週回顧：萬聖節活動" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-halloween-collage.jpg",
            alt: {
              en: "Collage of nine photos from the FCS Halloween event: students in costumes, inflatable dinosaurs, the photo booth, and volunteers handing out treats.",
              zh: "費利蒙中文學校萬聖節活動九宮格照片：穿著造型服裝的學生、充氣恐龍、拍照區，以及發放點心的志工。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Last Saturday's (10/31) Halloween event was a blast! Our students showed off their creative costumes in the outdoor parade, collected treats, and made plenty of fun memories at the photo booth. Thank you to all the classes, families, and volunteers who took part!",
              zh: "上週六（10/31）的萬聖節活動圓滿落幕！孩子們穿著各式各樣的造型服裝參加戶外遊行、領取糖果，也在拍照區留下了許多可愛的回憶。感謝所有參與的班級、家長與志工！",
            },
          },
          {
            block: "prose",
            text: {
              en: "[See more photos here](https://photos.app.goo.gl/yEfaYGV4FYnYJWFHA)",
              zh: "[更多照片請點此查看](https://photos.app.goo.gl/yEfaYGV4FYnYJWFHA)",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              {
                en: "**11/7/2026**: Academic Contest sign-up ends; AC Makeup Class 1; Staff Meeting",
                zh: "**11/7/2026**：學術比賽報名截止、學分班補課一、教職員會議",
              },
              { en: "**11/14/2026**: Fundraising Food Festival", zh: "**11/14/2026**：募款小吃義賣" },
              { en: "**11/28/2026**: No school (Thanksgiving)", zh: "**11/28/2026**：不上課（感恩節）" },
              { en: "**12/5/2026**: AC Makeup Class 2", zh: "**12/5/2026**：學分班補課二" },
              { en: "**12/19/2026**: Academic Contest", zh: "**12/19/2026**：學術比賽" },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "ANCCS 2026 Winter Cultural & Creative Market (12/6)",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集（12/6）",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-11-06-anccs-winter-market.jpg",
            alt: {
              en: "Flyer for the ANCCS 2026 Winter Cultural & Creative Market, with the date, activities, schedule, and QR codes for tokens and free admission.",
              zh: "北加州中文學校聯合會 2026 冬藏惜福文化創意市集宣傳單，列出日期、活動內容、流程，以及代幣預購與免費入場的 QR Code。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Join the Association of Northern California Chinese Schools (ANCCS) at the 南灣華僑文教中心 (100 S Milpitas Blvd, Milpitas). Admission is free with registration.",
              zh: "歡迎參加北加州中文學校聯合會主辦的市集，地點在南灣華僑文教中心（100 S Milpitas Blvd, Milpitas），免費報名入場。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Register for free admission](https://www.zeffy.com/en-US/ticketing/copy-40)** (storytelling sign-up is here too) · [Pre-purchase tokens](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
              zh: "**[免費報名入場](https://www.zeffy.com/en-US/ticketing/copy-40)**（上台說故事也在此報名）· [預購代幣](https://www.zeffy.com/en-US/ticketing/5b63d089-6760-473c-8b70-95c938aecdb8)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from Angela's notes in conversation (2026-10-29). Draft token
    // generated with `openssl rand -hex 3`.
    //
    // Week 10 recap: the All Parent Assembly deck (link below, anyone with the
    // link can view) condensed to 10 bilingual takeaways at Angela's request,
    // because the meeting was in Chinese. Left out of the takeaways: the FUSD
    // AP textbook comment (deadline 10/27 already past) and the Halloween
    // slide (its own section below). The Academic Contest bullet stays
    // neutral: the deck lists options, not a decision.
    //
    // Board photo: two photos Angela sent, combined side by side (Katie left,
    // Alan Yang right, both confirmed by Angela); Katie Tseng = 曾毓心.
    // Halloween details (courtyard, shifts) from the deck's Halloween slide.
    // Halloween flyer: original export Angela sent.
    // Academic Contest reminder: dates, three-event limit, sign-up and
    // contact links from the site's /academic-contest page (content.ts).
    // Calendar: every Google Calendar event 10/30–11/30.
    // The principal's note was drafted here and approved by Angela (2026-10-29).
    date: "2026-10-30",
    label: { en: "October 30, 2026", zh: "2026年10月30日" },
    summary: {
      en: "A bilingual recap of the All Parent Assembly, a welcome to our newest parent board member, and a last call for Halloween volunteers for tomorrow, 10/31.",
      zh: "全校家長大會中英雙語重點回顧、歡迎新任家長代表校務委員，以及明天（10/31）萬聖節活動的最後志工招募。",
    },
    emailToken: "e969da",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "Thank you to everyone who joined last Saturday's All Parent Assembly! Since the meeting was in Chinese, we've put together a recap of the key takeaways in both English and Chinese below, along with the slides and photos.",
              zh: "感謝大家上週六撥空出席全校家長大會！由於會議以中文進行，我們在下方整理了中英雙語的重點回顧，並附上簡報與照片連結。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Academic Contest sign-up is open through **Saturday, 11/7**, so please sign up soon (details below). We're sorry the sign-up site was down for a day this week; it's back up now. Thank you for your patience!",
              zh: "學術比賽報名開放至 **11/7（六）**，請把握時間報名（詳情請見下方說明）。本週報名網站曾短暫故障一天，造成不便敬請見諒，目前已恢復正常，謝謝大家的耐心！",
            },
          },
          {
            block: "prose",
            text: {
              en: "Please also join me in welcoming Katie Tseng, our newest parent board member. And don't forget: our Halloween event is tomorrow, 10/31. We still need a few volunteers!",
              zh: "也請大家一起歡迎新任家長代表校務委員曾毓心（Katie Tseng）。別忘了，萬聖節活動就在明天（10/31），我們還需要幾位志工幫忙！",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: {
          en: "Week 10 Recap: All Parent Assembly",
          zh: "第十週回顧：全校家長大會",
        },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-10-30-parent-assembly-vote.jpg",
            alt: {
              en: "Parents raising their hands to vote for the new parent board member at the All Parent Assembly.",
              zh: "全校家長大會上，家長們舉手投票選出新任家長代表校務委員。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Here are the key takeaways from the 10/24 All Parent Assembly. [View the slides](https://docs.google.com/presentation/d/1tUO9zcd1mDt_T46gOM-F3Flo5eLdpiyFVV2e8ZZ4Ow4/preview) · [See the photos](https://photos.app.goo.gl/QyqR4W7rQbGtRYne9)",
              zh: "以下是 10/24 全校家長大會的重點整理。[查看簡報](https://docs.google.com/presentation/d/1tUO9zcd1mDt_T46gOM-F3Flo5eLdpiyFVV2e8ZZ4Ow4/preview) · [查看照片](https://photos.app.goo.gl/QyqR4W7rQbGtRYne9)",
            },
          },
          {
            block: "list",
            ordered: true,
            items: [
              {
                en: "**New leadership:** Angela Ha is principal; Chih Han Goh (吳志漢) is vice principal.",
                zh: "**新任行政團隊：**夏芷筠任校長，吳志漢任副校長。",
              },
              {
                en: "**About FCS:** a volunteer-run non-profit since 1972, with WASC-accredited credit classes.",
                zh: "**學校簡介：**1972 年創校，由義工營運的非營利組織，學分班獲 WASC 認證。",
              },
              {
                en: "**Volunteers needed:** Safety, Registration, Academic, Social Media, and Contest teams.",
                zh: "**誠徵義工：**訓育、註冊、教務、社群媒體及學術比賽組。",
              },
              {
                en: "**Enrollment:** 254 students this year, up from 233.",
                zh: "**學生人數：**今年 254 位學生，去年 233 位。",
              },
              {
                en: "**Technology:** our new website is live; the Parent Portal (online registration and payment) is coming.",
                zh: "**資訊專案：**新網站已上線，家長專區（線上註冊繳費）即將推出。",
              },
              {
                en: "**Budget:** about $290K and aiming to break even; tuition alone doesn't cover our costs.",
                zh: "**財務：**預算約 $290K，力求收支平衡；學費不足以支應全部開銷。",
              },
              {
                en: "**Spread the word:** 38 new students came from family referrals. Tell friends and share our posts!",
                zh: "**推薦親友：**今年 38 位新生來自家長推薦，歡迎分享學校資訊！",
              },
              {
                en: "**Giving:** donations are tax-deductible, and many employers match gifts or volunteer hours.",
                zh: "**捐款：**捐款可抵稅，許多公司也提供捐款對等或義工時數捐款。",
              },
              {
                en: "**Academic Contest:** 33 of 54 surveyed families plan to enter; we discussed timing.",
                zh: "**學術比賽：**54 個受訪家庭中有 33 個計畫參賽，並討論了比賽時間。",
              },
              {
                en: "**55th anniversary:** commemorative T-shirts come with registration, expected by year's end.",
                zh: "**55 週年：**紀念 T 恤隨註冊附贈，預計年底前發放。",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "The slides have a lot more detail, including the budget breakdown, enrollment by class, and which employers match gifts. **For more details, [check out the slides](https://docs.google.com/presentation/d/1tUO9zcd1mDt_T46gOM-F3Flo5eLdpiyFVV2e8ZZ4Ow4/preview)!**",
              zh: "簡報中有更多詳細資訊，包括預算明細、各班人數，以及提供捐款對等的公司名單。**更多詳情請[參閱簡報](https://docs.google.com/presentation/d/1tUO9zcd1mDt_T46gOM-F3Flo5eLdpiyFVV2e8ZZ4Ow4/preview)！**",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "Welcome Our New Parent Board Member",
          zh: "歡迎新任家長代表校務委員",
        },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-10-30-parent-board-members.jpg",
            alt: {
              en: "Portraits of FCS's two parent board members: Katie Tseng on the left and Alan Yang on the right.",
              zh: "本校兩位家長代表校務委員的照片：左為曾毓心（Katie Tseng），右為楊展其（Alan Yang）。",
            },
            caption: {
              en: "Katie Tseng (left) and Alan Yang (right), our two parent board members.",
              zh: "家長代表校務委員：曾毓心 Katie Tseng（左）與楊展其 Alan Yang（右）。",
            },
          },
          {
            block: "prose",
            text: {
              en: "At the All Parent Assembly, parents elected **Katie Tseng (曾毓心)** to the School Board, where she joins **Alan Yang (楊展其)** as one of our two parent representatives. Welcome, Katie, and thank you to all of our past parent board members!",
              zh: "在全校家長大會中，家長們選出 **曾毓心（Katie Tseng）** 擔任家長代表校務委員，她將與 **楊展其（Alan Yang）** 一同代表家長參與校務。歡迎 Katie，也感謝歷任家長代表校務委員的付出！",
            },
          },
          {
            // Board duties from the school regulations, section 4.4
            // (old_website/regulations.html). Term length left out: the
            // assembly slide says 1 year, the old regulations 2.
            block: "prose",
            text: {
              en: "The School Board is FCS's highest policy-making body. It sets the school's long-term direction, reviews the administrative team's work, approves the appointment of the principal and vice principal, and reports to parents on school operations and finances each semester.",
              zh: "校務委員會是本校最高的審議與政策擬訂組織，負責規劃學校長短期發展方向、審議行政團隊的工作、同意校長與副校長的任用，並每學期向家長大會報告校務與財務。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Halloween Is Tomorrow!", zh: "萬聖節活動就在明天！" },
        blocks: [
          {
            // Original flyer export from Angela. Unlike the screenshot she sent
            // first, it carries no date/time, so the caption supplies them.
            block: "image",
            src: "/images/news/enews-2026-10-30-halloween-flyer-original.jpg",
            alt: {
              en: "FCS Halloween flyer with a jack-o'-lantern, candy, and bats, inviting students to come in costume.",
              zh: "費利蒙中文學校萬聖節活動宣傳單，以南瓜燈、糖果與蝙蝠裝飾，邀請學生變裝參加。",
            },
            caption: {
              en: "Saturday, 10/31, 9:50 AM–12:15 PM at Irvington High School. Come to school in your favorite costume for an outdoor costume parade and treats! Candy and a photo booth.",
              zh: "10/31（六）上午 9:50 至中午 12:15，Irvington High School。穿上你最喜歡的服裝來學校吧！我們將在戶外進行遊行，並收集美味的小點心。現場有糖果與拍照區。",
            },
          },
          {
            block: "prose",
            text: {
              en: "🎃 Our Halloween event is **tomorrow, Saturday, October 31**, in the courtyard (the fire drill assembly area). It's one of the events our kids look forward to all year, and we still need a few more parents to help hand out candy and make it a fun, memorable day!",
              zh: "🎃 萬聖節活動就在**明天（10月31日，週六）**，地點在中庭（消防演習集合區）。這是孩子們每年最期待的活動之一，我們還需要幾位家長來幫忙發糖果，一起為孩子們打造歡樂又難忘的一天！",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Sign up to help here](https://docs.google.com/spreadsheets/d/1gHyMzDr1Df_6hcO85VOGnGJSN0D4SiX3uCh3SjdHduY/edit)**, and let's make it a spooktacular day!",
              zh: "**[點此報名當志工](https://docs.google.com/spreadsheets/d/1gHyMzDr1Df_6hcO85VOGnGJSN0D4SiX3uCh3SjdHduY/edit)**，一起讓這一天充滿歡笑！",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Academic Contest Sign-up Is Open", zh: "學術比賽開放報名中" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "A friendly reminder: Academic Contest sign-up is open now and **closes Saturday, 11/7**. The contest itself is on **Saturday, 12/19**. Students can choose up to three events; please make sure their time slots and age groups don't conflict.",
              zh: "溫馨提醒：學術比賽（Academic Contest）現正開放報名，**報名將於 11/7（六）截止**，比賽日為 **12/19（六）**。每位學生最多可報名三個項目，請留意各項目的時段與年齡組別不要衝突。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Sign up online here](https://fcsapp.faypier.com/users/login)** · [Contest details and step-by-step guide](/academic-contest). Questions? Email [ac@fremontchineseschool.org](mailto:ac@fremontchineseschool.org).",
              zh: "**[點此線上報名](https://fcsapp.faypier.com/users/login)** · [比賽詳情與報名步驟說明](/zh/academic-contest)。如有疑問，請來信 [ac@fremontchineseschool.org](mailto:ac@fremontchineseschool.org)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              { en: "**10/31/2026**: Halloween Event", zh: "**10/31/2026**：萬聖節活動" },
              {
                en: "**11/7/2026**: Academic Contest sign-up ends; AC Makeup Class 1; Staff Meeting",
                zh: "**11/7/2026**：學術比賽報名截止、學分班補課一、教職員會議",
              },
              { en: "**11/14/2026**: Fundraising Food Festival", zh: "**11/14/2026**：募款小吃義賣" },
              { en: "**11/28/2026**: No school (Thanksgiving)", zh: "**11/28/2026**：不上課（感恩節）" },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from the draft Angela pasted in conversation (2026-10-19).
    // Draft token generated with `openssl rand -hex 3`.
    //
    // All Parent Assembly time (11:10 AM–12:00 PM, corrected by Angela from
    // her first answer) and room (218) confirmed by Angela on 2026-10-19. Halloween sign-up link is the
    // "2026/10/31 FCS Halloween event volunteer signup" sheet (anyone with
    // the link can edit), so the section is worded as a volunteer sign-up.
    // The draft's issue-level heading ("第十週更新 / Week 10 Update") has no
    // field in the data model and is omitted. No em dashes, per Angela.
    //
    // General Announcements: Double Ten T-shirt contest awards (4 FCS winners,
    // per Han's message Angela shared); facts from ocacnews.net/article/432983,
    // photo is OCAC's (reuse allowed with credit to 僑新聞).
    //
    // Calendar: 10/24 and 10/31 from her draft; 10/24 also carries the
    // Academic Contest sign-up opening (moved to 10/24 in calendar.ts).
    // Sign-up window 10/24–11/7 confirmed by Angela 2026-10-20 (the deadline
    // was not extended after all), so the 11/7 deadline is back in the
    // calendar and the principal's note.
    // Donate and gold sponsors carried forward (her standing request);
    // Fremont United Auto logo still unlinked (site down as of 10/13).
    date: "2026-10-23",
    label: { en: "October 23, 2026", zh: "2026年10月23日" },
    summary: {
      en: "The All Parent Assembly is this Saturday, 10/24, Academic Contest sign-up runs 10/24 through 11/7, and volunteers are needed for the 10/31 Halloween event.",
      zh: "本週六（10/24）舉行全校家長大會；學術比賽報名期間為 10/24 至 11/7；10/31 萬聖節活動誠徵家長志工。",
    },
    emailToken: "d8296a",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          { block: "prose", text: { en: "Dear FCS Families,", zh: "各位家長好：" } },
          {
            block: "prose",
            text: {
              en: "Hope everyone's had a great week so far! This Saturday, 10/24, is our All Parent Assembly. We hope to see you there; details are below.",
              zh: "希望大家這週都過得順利！本週六（10/24）將舉行全校家長大會，期待見到大家，詳情請見下方說明。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The official Academic Contest sign-up email will go out this Saturday, 10/24, so please keep an eye on your inbox. **Sign-up runs from 10/24 through 11/7**. [Contest details here](/academic-contest).",
              zh: "學術比賽（Academic Contest）的正式報名通知信將於本週六（10/24）寄出，請留意您的信箱。**報名期間為 10/24 至 11/7**。[比賽詳情請見此](/academic-contest)。",
            },
          },
          {
            block: "prose",
            text: {
              en: "And our Halloween event (10/31) is just around the corner. Parents, please sign up using the link below!",
              zh: "另外，萬聖節活動（10/31）也即將到來，歡迎家長踴躍報名，報名連結請見下方說明。",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "All Parent Assembly", zh: "全校家長大會" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-10-23-all-parent-assembly.jpg",
            alt: {
              en: "All Parent Assembly flyer inviting parents to help shape the school community, with the date, time, and room.",
              zh: "全體家長大會宣傳單，邀請家長一同參與學校社群的決策，並列出日期、時間與教室。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Room parents are required to attend** (or send a replacement), and all parents are welcome to come learn about how our school works and our plans for the year. **Saturday, 10/24, 11:10 AM–12:00 PM**, Irvington High School - Parent Room 218.",
              zh: "**各班班級家長代表務必出席**（如無法出席，請安排代理人），也歡迎所有家長參加，了解學校的運作與本學年的規劃。**10/24（六）上午 11:10–中午 12:00**，Irvington High School - 家長室 218。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Halloween Event Sign-up", zh: "萬聖節活動報名" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "🎃 Halloween at FCS is one of the events our kids look forward to all year! On **Saturday, October 31**, come help us hand out candy, cheer on the costumes, and create a fun, memorable experience for our kids. It's a blast for grown-ups too!",
              zh: "🎃 萬聖節活動是孩子們每年最期待的活動之一！**10月31日（六）**，邀請家長一起來幫忙發糖果、為孩子們的變裝造型喝采，一起為孩子們打造歡樂又難忘的萬聖節。大人們也會玩得很開心喔！",
            },
          },
          {
            block: "prose",
            text: {
              en: "**[Sign up to help here](https://docs.google.com/spreadsheets/d/1gHyMzDr1Df_6hcO85VOGnGJSN0D4SiX3uCh3SjdHduY/edit)**, and let's make it a spooktacular day!",
              zh: "**[點此報名當志工](https://docs.google.com/spreadsheets/d/1gHyMzDr1Df_6hcO85VOGnGJSN0D4SiX3uCh3SjdHduY/edit)**，一起讓這一天充滿歡笑！",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "Week 9 Recap: AC Parent Briefing",
          zh: "第九週回顧：高中中文學分班家長說明會",
        },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-10-23-ac-briefing-recap-cropped.jpg",
            alt: {
              en: "Parents seated in a classroom listening to a presenter at the AC Parent Briefing.",
              zh: "家長們在教室中聆聽高中中文學分班家長說明會的簡報。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Last Saturday, 10/17, we held our AC (Accredited Curriculum) Parent Briefing in Room 218. Thank you to all the parents who came to learn about our AC classes, enrollment qualifications, the placement test, and class policies!",
              zh: "上週六（10/17）我們在 218 教室舉行了高中中文學分班（AC）家長說明會。感謝所有出席的家長，與我們一起了解學分班課程、選課資格、分班考試及班級規定！",
            },
          },
          {
            block: "prose",
            text: {
              en: "[More photos from this week here](https://photos.app.goo.gl/fTFTsxpkZdr72XHn7).",
              zh: "[本週更多照片請見連結](https://photos.app.goo.gl/fTFTsxpkZdr72XHn7)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "School Calendar 2026–2027", zh: "學校行事曆 2026–2027" },
        blocks: [
          { block: "prose", text: { en: "**Coming event(s):**", zh: "**近期活動：**" } },
          {
            block: "list",
            items: [
              {
                en: "**10/24/2026**: All Parent Assembly (11:10 AM–12:00 PM, Irvington High School - Parent Room 218); Academic Contest sign-up opens",
                zh: "**10/24/2026**：全校家長大會（上午 11:10–中午 12:00，Irvington High School - 家長室 218）、學術比賽開放報名",
              },
              { en: "**10/31/2026**: Halloween Event", zh: "**10/31/2026**：萬聖節活動" },
              { en: "**11/7/2026**: Academic Contest sign-up deadline", zh: "**11/7/2026**：學術比賽報名截止" },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Congratulations to Our Double Ten T-Shirt Design Contest Winners!",
              zh: "恭喜本校學生榮獲雙十國慶創意 T 恤設計比賽獎項！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-10-23-tshirt-contest-awards.jpg",
            alt: {
              en: "Award winners holding their certificates with organizers and guests at the Double Ten creative T-shirt design contest ceremony.",
              zh: "雙十國慶創意 T 恤設計比賽頒獎典禮上，得獎學生手持獎狀與主辦單位及貴賓合影。",
            },
            caption: { en: "Photo: OCAC News (僑新聞)", zh: "照片來源：僑新聞" },
          },
          {
            block: "prose",
            text: {
              en: "Four FCS students received awards in the Northern California Chinese School Association's Double Ten creative T-shirt design contest! The awards ceremony was held on 10/18 at the Culture Center of TECO in San Francisco, with 62 entries from Bay Area students. Congratulations to our young designers! [Read the news story](https://ocacnews.net/article/432983) (in Chinese).",
              zh: "本校共有 4 位學生在北加州中文學校聯合會主辦的「國慶創意 T 恤設計大賽」中獲獎！頒獎典禮已於 10月18日在金山灣區文教中心舉行，本次比賽共收到 62 件作品。恭喜我們的小小設計師！[閱讀僑新聞報導](https://ocacnews.net/article/432983)。",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Composed from Angela's notes in conversation (2026-10-13). Draft token
    // generated with `openssl rand -hex 3`.
    //
    // "AC parent meeting" = the Accredited Curriculum (學分班) credit-class
    // parent meeting, per Vincent Kan's request in the screenshot Angela
    // shared (attendance rules; B or above to advance) — not the Academic
    // Contest. Date/time/room from the briefing flyer Angela supplied
    // (Sat 10/17, 9:15–10:15 AM, IHS Room 218). Per Angela, the Week 8 recap
    // and the briefing are separate top-level sections (not subheads of a
    // "Week 9 School Update") so each section's zh/en sit together in the email.
    //
    // General Announcements: the NCACLS AP webinar (10/25) from promo text
    // Angela pasted, plus 許笑濃's 2027 AP Chinese exam outline (three page
    // images Angela supplied, combined into public/2027_AP_Chinese_Exam_
    // Outline.pdf). t.ly/PbsS3 used exactly as given — it sits behind a
    // Cloudflare bot check, so its destination could not be verified.
    //
    // Recurring sections carried forward from 10/9 on Angela's instruction:
    // calendar, donate, gold sponsors (same two). Calendar lists every event
    // in the school's public Google Calendar within one month of the send
    // date (10/16–11/16, per Angela), plus the 10/17 AC briefing from its
    // flyer (not in the Google Calendar) — minus 11/7 and 11/14, which Angela
    // asked to drop from this issue: the Academic Contest sign-up deadline may
    // be extended, since the sign-up form has not been shared yet.
    // Classroom Use Policy and Join Our Volunteer Team not requested this week.
    // Social links: email gets them from src/lib/email.ts, web from the footer.
    date: "2026-10-16",
    label: { en: "October 16, 2026", zh: "2026年10月16日" },
    summary: {
      en: "Thank you for a fantastic Food Festival, with triple last year's participation, plus Academic Contest sign-up news and the AC Parent Briefing this Saturday, 10/17.",
      zh: "感謝大家參與美食園遊會，參與人數是去年的三倍！另有學術比賽報名消息，以及本週六（10/17）的高中中文學分班家長說明會。",
    },
    emailToken: "743ea3",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "What a Food Festival! Thank you to everyone who came out last Saturday. Kids and adults alike had so much fun, and it was wonderful to see our whole community together. You'll find a recap and photos below.",
              zh: "這次的美食園遊會真是太成功了！感謝上週六所有到場支持的朋友，大人小孩都玩得非常開心，看到整個 FCS 大家庭齊聚一堂，真的很感動。活動回顧與照片請見下方。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Looking ahead, Academic Contest sign-ups are coming up soon! Thank you in advance to everyone who responded to our initial survey; your feedback has been a big help as we plan. Please keep an eye on your inbox: we'll send out an official sign-up email shortly.",
              zh: "接下來，學術比賽（Academic Contest）即將開放報名！先感謝所有填寫初步問卷的家長，您的回饋對我們的籌備幫助很大。請留意您的信箱，我們很快就會寄出正式的報名通知。",
            },
          },
          {
            block: "prose",
            text: {
              en: "We'll also be holding a parent briefing this Saturday, 10/17, for families of our AC (credit class) students. Please see the details further down in this newsletter.",
              zh: "此外，本週六（10/17）我們將為學分班（AC）學生家長舉行家長說明會，詳情請見本期下方說明。",
            },
          },
        ],
        signoff: {
          en: "Warmly,\nAngela\nPrincipal, Fremont Chinese School",
          zh: "謹上\n夏芷筠\n費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 8 Recap: Food Festival", zh: "第八週回顧：美食園遊會" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-10-16-food-festival-collage.jpg",
            alt: {
              en: "Photo collage from the FCS Food Festival: volunteers celebrating with the day's proceeds, kids playing ring toss and carnival games, class booths serving boba tea, noodles, and cotton candy, and students at a snack and prize stand.",
              zh: "費利蒙中文學校美食園遊會照片集錦：志工們開心展示義賣所得、孩子們玩套圈圈等遊戲、各班攤位供應珍珠奶茶、麵線與棉花糖，以及同學們在零食與獎品攤位前的身影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Thank you to every class, family, and volunteer who took part! Participation this year was **3 times** last year's, and together our classes raised thousands of dollars. [Watch the video montage](https://youtu.be/ArxvorbGh5Y).",
              zh: "感謝所有參與的班級、家庭與志工！今年的參與人數是去年的**三倍**，各班合計募得數千美元。[觀看活動影片集錦](https://youtu.be/ArxvorbGh5Y)。",
            },
          },
          {
            block: "prose",
            text: {
              en: "[More photos here](https://photos.app.goo.gl/h8rNLjSfJjV3sAhs7).",
              zh: "[更多照片請見連結](https://photos.app.goo.gl/h8rNLjSfJjV3sAhs7)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "AC Parent Briefing", zh: "高中中文學分班家長說明會" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-10-16-ac-parent-briefing-v2.jpg",
            alt: {
              en: "Flyer for the High School Chinese Accredited Curriculum (AC) Parent Briefing, with the agenda, date, time, and room.",
              zh: "高中中文學分班家長說明會宣傳單，列出議程、日期、時間與教室。",
            },
          },
          {
            block: "prose",
            text: {
              en: "This Saturday, we'll hold a briefing for parents of students currently enrolled in our high school Accredited Curriculum (AC) classes. We'll go over AC class policies (including attendance rules and the requirement of a **B or above** to advance to the next level), along with enrollment qualifications and the AC placement test.",
              zh: "本週六將為目前就讀高中中文學分班（AC）學生的家長舉行說明會，向家長說明學分班規定（包括出缺席規定，以及成績須達 **B 以上**才能升上下一級），並介紹選課資格與學分班分班考試。",
            },
          },
          {
            block: "list",
            items: [
              { en: "**When:** Saturday, 10/17, 9:15–10:15 AM", zh: "**時間：**10月17日（六）上午9:15–10:15" },
              { en: "**Where:** Irvington High School, Room 218", zh: "**地點：**Irvington High School 218 教室" },
            ],
          },
          {
            block: "prose",
            text: {
              en: "AC policies and forms are also available on our [AC Resources](/ac-resources) page. Questions? Email [ac_score@fremontchineseschool.org](mailto:ac_score@fremontchineseschool.org).",
              zh: "學分班規章與相關表格亦可於[學分班資源](/zh/ac-resources)頁面查閱。如有疑問，請來信 [ac_score@fremontchineseschool.org](mailto:ac_score@fremontchineseschool.org)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**10/17/2026**: AC Parent Briefing (9:15–10:15 AM, Room 218)",
                zh: "**10/17/2026**: 高中中文學分班家長說明會（上午9:15–10:15，218 教室）",
              },
              {
                en: "**10/24/2026**: All Parent Assembly",
                zh: "**10/24/2026**: 全校家長大會",
              },
              {
                en: "**10/31/2026**: Halloween Event",
                zh: "**10/31/2026**: 萬聖節活動",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Online Talk: Teaching AP Chinese Under the 2027 Exam Changes",
              zh: "線上講座：AP新變革下 中文學校教學的策略與實踐",
            },
          },
          {
            block: "prose",
            text: {
              en: "Online talk on the 2027 AP Chinese exam changes, led by 許笑濃 of the National Council of Associations of Chinese Language Schools: **Sunday, 10/25, 4 PM Pacific**. [Register here](https://t.ly/PbsS3).",
              zh: "全美中文學校聯合總會許笑濃主講AP中文新變革線上講座：**10/25（週日）美西 4pm**。[點此報名](https://t.ly/PbsS3)。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "2027 AP Chinese Exam: Key Changes",
              zh: "2027年AP中文考試重點大綱",
            },
          },
          {
            block: "prose",
            text: {
              en: "許笑濃 has also put together an outline of what's changing, based on College Board's AP Central (dated 8/7/2026). Highlights:",
              zh: "許笑濃總編亦依據 College Board AP Central 官方公告與課綱，整理了2027年AP中文考試重點大綱（8/7/2026）。重點如下：",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Fully digital:** the exam is taken in College Board's Bluebook app; students need wired headphones. Listening audio plays only once.",
                zh: "**全面數位化：**考試全面透過 Bluebook 應用程式作答，考生須配戴有線耳麥；聽力音檔僅播放一次。",
              },
              {
                en: "**New order, shorter exam:** free response (Section I) now comes first, then multiple choice (Section II), about 1 hr 45 min to 2 hrs in total, down from 2 hrs 15 min.",
                zh: "**順序調整、時間縮短：**改為先完成自由作答（Section I），再進行選擇題（Section II），全程約1小時45分鐘至2小時，比舊制的2小時15分鐘略短。",
              },
              {
                en: "**New Course Project:** replaces the cultural presentation and simulated conversation. Students research an official topic (released each January; **music** for 2027), then give a Project Presentation (20%) and answer four recorded Project Q&A questions (15%).",
                zh: "**新制 Course Project：**取代舊制的臨場文化簡報與模擬對話。學生依每年1月公布的研究主題（2027年為**音樂**）準備，考試時進行專題簡報（Project Presentation，佔20%）並即席回答4道預錄提問（Project Q&A，佔15%）。",
              },
              {
                en: "**PPR due April 30:** students submit a Personalized Project Reference outline through AP Digital Portfolio, to refer to during the presentation.",
                zh: "**PPR 4月30日前繳交：**考生須透過 AP Digital Portfolio 繳交「個人化專題大綱」（PPR），作為簡報時的參考依據。",
              },
              {
                en: "**AI rules:** AI may help with research, but the presentation and Q&A must be the student's own work.",
                zh: "**AI 使用規範：**研究階段可使用 AI 協助，但正式的簡報與問答內容必須由學生獨立完成。",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "[Read the full outline (PDF, in Chinese)](/2027_AP_Chinese_Exam_Outline.pdf), including the six themes, scoring rubric, and PPR planning table.",
              zh: "[下載完整大綱（PDF）](/2027_AP_Chinese_Exam_Outline.pdf)，內含六大主題、評分標準表與 PPR 規劃參考表。",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards, so please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            // href omitted: fremontunitedautoservice.com had no DNS records
            // on 2026-10-13 (domain registered, site down; Angela confirmed
            // it's down). Logo runs unlinked; restore the href once it resolves.
          },
        ],
      },
    ],
  },
  {
    // Drafted from the .eml Angela sent via MailKing (2026-10-07, 3:11 AM
    // PDT). Draft token generated with `openssl rand -hex 3`.
    //
    // Seven images embedded in the sent HTML (verified by opening each one,
    // not inferred from surrounding markup):
    // - Masthead banner and the WASC seal are evergreen chrome, not issue
    //   content (both already live in src/lib/email.ts / the site header).
    // - Street Food Festival menu flyer (Week 8 School Update) — new, despite
    //   an alt attribute of "Booth setup photo placeholder" left over in the
    //   sent HTML (a MailKing template label, not a real gap — the flyer
    //   itself is finished, with a full menu). Committed as
    //   enews-2026-10-09-food-festival.jpg (already 1200px wide / 277 KB, kept
    //   as sent).
    // - Staff meeting recap photo (Week 8 School Update) — new, despite an alt
    //   attribute of "Staff meeting photo placeholder" (same MailKing
    //   leftover, not a gap — it's a real photo). Committed as
    //   enews-2026-10-09-staff-meeting.jpg; re-exported from the sent 1.9 MB
    //   PNG to JPEG at quality 85 (370 KB) since it's a photo, not flat-color
    //   art.
    // - Classroom Use Guidelines flyer — byte-identical (verified by hash) to
    //   enews-2026-08-21-classroom-use-guidelines.png, reused.
    // - Volunteer-team photo (Join Our Volunteer Team) — byte-identical
    //   (verified by hash) to enews-2026-10-02-volunteer-team.jpg, reused.
    // The two gold-sponsor logos are byte-identical to the ones already
    // committed under public/images/sponsors/ — hrefs re-verified against this
    // week's sent HTML (ivymax.com, fremontunitedautoservice.com), unchanged.
    //
    // No General Announcements this week (no TOCFL/CCCC or T-shirt-contest
    // items carried in the sent email), so that section is omitted rather than
    // padded. Join Our Volunteer Team and Donate & Double Your Contribution
    // carried forward using the site's established wording (evergreen
    // boilerplate), since the sent email's phrasing is a close paraphrase of
    // the same standard copy.
    date: "2026-10-09",
    label: { en: "October 9, 2026", zh: "2026年10月9日" },
    summary: {
      en: "The Street Food Festival is tomorrow (10/10, 9:30 AM–12:30 PM) — full menu inside — plus a reminder to complete the Academic Contest survey and a recap of last week's staff meeting.",
      zh: "街頭美食園遊會明天登場（10/10，上午9:30–中午12:30），內附完整菜單；並提醒填寫學術比賽問卷，同時回顧上週教職員大會。",
    },
    emailToken: "78d96e",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "Hope everyone's had a great week so far! Tomorrow, 10/10, is our much-anticipated Food Festival! Please feel free to invite your friends and family to stop by, enjoy some delicious food, and cheer on our classes!",
              zh: "希望大家這週都過得順利！明天（10/10）就是我們期待已久的美食節（Food Festival）了！歡迎大家邀請親朋好友一起來逛逛、品嚐美食，為各班加油打氣！",
            },
          },
          {
            block: "prose",
            text: {
              en: "Thank you to all the teachers, parents, and students who have helped get everything ready — we can't wait to see everyone there!",
              zh: "感謝每一位參與籌備的老師、家長和同學，期待明天在現場見到大家！",
            },
          },
          {
            block: "prose",
            text: {
              en: "Also, a friendly reminder: please take 2 minutes to fill out the Academic Contest survey by tomorrow, 10/10! The contest is a long-standing FCS tradition, planned this year for Saturday, December 19, and it runs entirely on parent volunteers, from preparing materials to proctoring on the day. Even if your child isn't planning to participate or you're not able to volunteer, please let us know in the [survey](https://forms.gle/GX23p5XPBBAP8xoV8).",
              zh: "溫馨提醒：學術比賽（Academic Contest）是本校多年來的傳統，今年預定於12月19日（六）舉行，從賽前籌備到當天監考都需要許多家長志工的協助。請在明天（10/10）前花兩分鐘填寫[學術比賽問卷](https://forms.gle/GX23p5XPBBAP8xoV8)，即使孩子不打算參加比賽，或您無法擔任志工，也請填寫問卷告訴我們！",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 8 School Update", zh: "第八週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: {
              en: "The Food Festival Is Happening Tomorrow!",
              zh: "美食節（Food Festival）明天登場！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-10-09-food-festival.jpg",
            alt: {
              en: "Flyer for the FCS Street Food Festival listing the full menu of food, drinks, and games by booth.",
              zh: "費利蒙中文學校街頭美食園遊會宣傳單，列出各攤位的美食、飲品與遊戲項目。",
            },
            caption: {
              en: "Saturday, October 10, 9:30 AM–12:30 PM. Menu highlights: braised pork rice, curry chicken rice, scallion pancakes, egg tarts, and snow cones, plus ring toss, a used book and toy sale, and Korean ear acupoint service.",
              zh: "10月10日（六）上午9:30–中午12:30。美食精選：滷肉飯、咖哩雞飯、蔥油餅、蛋塔、雪花冰等；另有套圈圈遊戲、二手書玩具義賣及韓國耳穴貼服務。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Time: Saturday, October 10, 9:30 AM – 12:30 PM.",
              zh: "時間：10月10日（六）上午9:30 – 中午12:30。",
            },
          },
          {
            block: "prose",
            text: {
              en: "This year's booths have something for everyone! Food includes braised pork rice, curry chicken rice, pan-fried pork buns, fish cake noodles, egg tarts, scallion pancakes, spring rolls, Spam musubi, and tea eggs. For sweets and drinks, there's cotton candy, snow cones, cream puffs, mung bean barley dessert, aiyu lemonade, wintermelon tea, and hot cocoa. Plus games like ring toss, used books and toys, and even a Korean ear acupoint service!",
              zh: "今年的攤位內容豐富多元，大人小孩都能找到自己的最愛！美食有滷肉飯、咖哩雞飯、水煎包、魷魚焿麵線、蛋塔、蔥油餅、春捲、Spam 飯糰、茶葉蛋；甜點飲品有棉花糖、雪花冰、泡芙、綠豆薏仁湯、愛玉檸檬、冬瓜茶、熱可可；還有套圈圈等趣味遊戲、二手書與玩具義賣，甚至還有韓國耳穴貼服務！",
            },
          },
          {
            block: "prose",
            text: {
              en: "Please bring your friends and family along to join the fun! All proceeds go directly to each class's fund, which goes right back to the kids. Your support means so much to our students!",
              zh: "邀請您帶著親朋好友一起來參加！所有義賣收入將直接歸入各班班費，並全數回饋給孩子們。您的每一份支持，都是對孩子們最好的鼓勵！",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Week 7 Recap: Staff Meeting",
              zh: "第七週回顧：教職員大會",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-10-09-staff-meeting.jpg",
            alt: {
              en: "Teachers and staff gathered in a classroom for the FCS staff meeting.",
              zh: "老師與教職員齊聚教室，參加費利蒙中文學校教職員大會。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Last week we held our staff meeting, and it was a great success! Thank you to all our teachers and staff for joining — we planned lots of exciting things to come, so stay tuned! [More photos here](https://photos.app.goo.gl/dUm6ubfHGQkMUnCA6).",
              zh: "上週我們順利舉行了教職員大會，會議非常成功！感謝所有老師與幹部的參與，大家一起規劃了許多精彩的活動，敬請期待！[更多照片請見連結](https://photos.app.goo.gl/dUm6ubfHGQkMUnCA6)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**10/10/2026** — Street Food Festival; Academic Contest sign-up starts",
                zh: "**10/10/2026** — 街頭美食園遊會、學術競賽報名開始",
              },
              {
                en: "**10/24/2026** — All Parent Assembly",
                zh: "**10/24/2026** — 全校家長大會",
              },
              {
                en: "**10/31/2026** — Halloween Event",
                zh: "**10/31/2026** — 萬聖節活動",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        // Byte-identical to the 8/21 issue's regenerated graphic (verified by
        // hash) — reused rather than duplicated.
        image: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the 10/2 issue's photo (verified by hash) —
            // reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-10-02-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff posing together for the 2026–27 committee group photo.",
              zh: "費利蒙中文學校 26-27 學年幹事會成員合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // Replicated from the .eml Angela sent via MailKing (2026-10-02, 10:01
    // PDT). Draft token generated with `openssl rand -hex 3`.
    //
    // Nine images embedded in the sent HTML (verified by opening each one,
    // not inferred from surrounding markup):
    // - Masthead banner and the WASC seal are evergreen chrome, not issue
    //   content (both already live in src/lib/email.ts / the site header).
    // - Three Picture Day recap photos (Week 7 School Update) — new,
    //   committed as enews-2026-10-02-picture-day-painting1.jpg (Painting 1
    //   class), enews-2026-10-02-picture-day-basketball.jpg (Basketball
    //   class), and enews-2026-10-02-picture-day-ac3.jpg (AC3 class). All
    //   kept as sent (already 1200px wide / under 520 KB; recompressing at
    //   quality 85 came out larger in a spot check, so skipped it for the
    //   other two as well).
    // - TOCFL/CCCC test registration flyer — byte-identical (verified by
    //   hash) to the flyer already committed as enews-2026-09-11-tocfl-cccc.jpg
    //   (reused for the third issue running), so reused again rather than
    //   duplicated.
    // - Double Ten T-shirt design contest flyer — byte-identical (verified by
    //   hash) to the already-committed enews-2026-09-11-tshirt-contest.jpg.
    //   The graphic itself doesn't show the updated deadline/fee — those are
    //   new this week in the surrounding text only — so the same flyer is
    //   reused with updated caption text instead of a new graphic.
    // - Classroom Use Guidelines flyer — byte-identical (verified by hash) to
    //   enews-2026-08-21-classroom-use-guidelines.png, reused.
    // - Volunteer-team photo (Join Our Volunteer Team) — new, NOT the same
    //   photo as prior issues (verified by hash — this is a different, larger
    //   group shot with a "26-27學年幹事會合照" sign). Committed as
    //   enews-2026-10-02-volunteer-team.jpg; the three prior issues' reuse of
    //   the 8/14 photo ends here.
    // The two gold-sponsor logos are byte-identical to the ones already
    // committed under public/images/sponsors/ — hrefs re-verified against
    // this week's sent HTML (ivymax.com, fremontunitedautoservice.com),
    // unchanged.
    //
    // Flagged during drafting and resolved on review: the TOCFL/CCCC section
    // below was otherwise word-for-word unchanged from the last two issues,
    // including a "FCS Registration Deadline: September 30, 2026" bullet and
    // an "October 1, 2026" registration-deadline clause in the flyer caption —
    // both already past by this issue's 10/2 send date. On a second pass, per
    // instruction, the whole section was reframed as informational rather
    // than just dropping the two stale dates: every registration call-to-
    // action, fee, registration-form link, and the registration-questions
    // contact came out, replaced by one line noting FCS's registration window
    // for this round has already closed. The flyer and its date/time/site
    // stay, since the test itself is still happening.
    date: "2026-10-02",
    label: { en: "October 2, 2026", zh: "2026年10月2日" },
    summary: {
      en: "Picture Day photos are in, midterms are this Saturday (10/3), and the Food Festival (10/10) is still open for class sign-ups.",
      zh: "拍照日照片已出爐；本週六（10/3）期中考，美食節（10/10）仍開放班級報名。",
    },
    // Kept from the original `draft: "584161"` token so the email-preview
    // page stays at its unguessable review URL rather than jumping to a
    // guessable dated one now that this issue is published.
    emailToken: "584161",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "Hope everyone's had a great week so far! Many classes have midterm exams coming up this Saturday, 10/3, so wishing all our students good luck and their best effort!",
              zh: "希望大家這週都過得順利！本週六（10/3）許多班級將進行期中考試，在此祝福各位同學考試順利、發揮實力！",
            },
          },
          {
            block: "prose",
            text: {
              en: "Also, the Food Festival is happening next Saturday, 10/10! It's a beloved yearly class tradition — a great way for students to get creative together, build class spirit, and bond as a team while putting together their class booth. Want to send a big thank-you to classes TK, T1, T2, T3, T4, and T7 for already signing up! If your class hasn't signed up yet, we'd love to have you join in on the fun — [sign-up form here](https://docs.google.com/spreadsheets/d/1xAovGpUbWEt7fn1SUvb72Np8KWqXKiqudI8NqqAOs0s/edit).",
              zh: "另外，美食節（Food Festival）將於下週六（10/10）舉行！這是每年深受歡迎的班級傳統活動，讓同學們一起發揮創意、共同籌備班級攤位，是很棒的班級凝聚與團隊合作機會。感謝 TK、T1、T2、T3、T4、T7 班已完成報名！也歡迎其他班級盡快報名參加，一起為孩子們留下美好的回憶，[報名表請見連結](https://docs.google.com/spreadsheets/d/1xAovGpUbWEt7fn1SUvb72Np8KWqXKiqudI8NqqAOs0s/edit)。",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 7 School Update", zh: "第七週學校近況" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "Picture Day went smoothly this past Saturday (9/26)! Thank you to all our teachers, families, and students for your cooperation. [More photos here](https://photos.app.goo.gl/HyftDwa2RHhe5mEi6).",
              zh: "本學期的拍照日已於上週六（9/26）順利完成！感謝所有老師、家長與同學的配合，讓拍照過程順利進行。[更多照片請見連結](https://photos.app.goo.gl/HyftDwa2RHhe5mEi6)。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-10-02-picture-day-painting1.jpg",
            alt: {
              en: "Painting 1 class students holding up their artwork alongside their teacher on Picture Day.",
              zh: "西畫1班學生在拍照日展示畫作，與老師合影。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-10-02-picture-day-basketball.jpg",
            alt: {
              en: "Basketball class students posing together with basketballs on Picture Day.",
              zh: "籃球班學生在拍照日手持籃球合影。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-10-02-picture-day-ac3.jpg",
            alt: {
              en: "AC3 class students and teacher posing together on Picture Day.",
              zh: "AC3 班學生與老師在拍照日合影。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**10/3/2026** — Midterm Exam",
                zh: "**10/3/2026** — 期中考試",
              },
              {
                en: "**10/10/2026** — Street Food Festival; Academic Contest sign-up starts",
                zh: "**10/10/2026** — 街頭美食園遊會、學術競賽報名開始",
              },
              {
                en: "**10/24/2026** — All Parent Assembly",
                zh: "**10/24/2026** — 全校家長大會",
              },
              {
                en: "**10/31/2026** — Halloween Event",
                zh: "**10/31/2026** — 萬聖節活動",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "2026 TOCFL & CCCC Test",
              zh: "2026 華語文能力測驗（TOCFL）暨兒童華語文能力測驗（CCCC）",
            },
          },
          {
            // Byte-identical to the 9/11, 9/18, and 9/25 issues' flyer
            // (verified by hash) — reused rather than duplicated. Kept here
            // purely as a record of the test, even though its own
            // registration-form QR/links are no longer actionable.
            block: "image",
            src: "/images/news/enews-2026-09-11-tocfl-cccc.jpg",
            alt: {
              en: "Flyer for the 2026 Bay Area TOCFL and CCCC Chinese proficiency tests, with dates, fees, and contact info.",
              zh: "2026年度舊金山灣區華語文能力測驗宣傳單，列出測驗日期、費用與聯絡方式。",
            },
            caption: {
              en: "Test date: November 8, 2026, 11 AM–1 PM, at two sites — the Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas (TOCFL and CCCC), and the North California Chinese Culture and Learning Center, 275 6th Ave., San Francisco (TOCFL only). Results in mid-January 2027.",
              zh: "測驗日期：2026年11月8日，上午11點至下午1點，共兩處考場——金山灣區僑教服務中心（100 S. Milpitas Blvd., Milpitas，可測 TOCFL 與 CCCC）及北加州中華文化學習中心（275 6th Avenue, San Francisco，僅測 TOCFL）。成績公佈日期：2027年1月中旬。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The Association of Northern California Chinese Schools (ANCCS) and the Taipei Economic and Cultural Office in San Francisco (TECO in SF) are co-hosting the 2026 Test of Chinese as a Foreign Language (TOCFL) and Children's Chinese Competency Certification (CCCC) — standardized tests that let students check their Chinese proficiency and learning progress. **FCS's registration window for this round has already closed**; students who signed up will test on the date above.",
              zh: "北加州中文學校聯合會與駐舊金山台北文化辦事處共同辦理2026年度「華語文能力測驗」（TOCFL）及「兒童華語文能力測驗」（CCCC），讓學生藉此瞭解自己的中文程度及學習成果。**本校報名已截止**，已完成報名的學生將於上述日期參加測驗。",
            },
          },
          {
            // Registration deadline, fees, registration-form links, and the
            // registration-questions contact all removed on review (per
            // instruction): with FCS's registration window closed, this
            // section is informational only — the test is happening, not
            // something a family can still sign up for.
            block: "list",
            items: [
              {
                en: "**Test Date:** November 8, 2026",
                zh: "**測驗日期：**2026年11月8日",
              },
              {
                en: "**Test Time:** 11:00 AM (TOCFL: 2 hours; CCCC: 1 hour)",
                zh: "**測驗時間：**上午11點（華測 TOCFL：2小時；兒測 CCCC：1小時）",
              },
              {
                en: "**Test Site:** Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas, CA 95035",
                zh: "**測驗地點：**灣區華僑文教中心，100 S. Milpitas Blvd., Milpitas, CA 95035",
              },
              {
                en: "**Applies to:** CCCC for Classes T3–T8, C3–C8; TOCFL for Class T8 and all AC classes",
                zh: "**適用對象：**CCCC 適用 T3–T8、C3–C8 班級；TOCFL 適用 T8 及所有 AC 班級",
              },
            ],
          },
          {
            block: "subhead",
            text: {
              en: "Double Ten National Day T-Shirt Design Contest — Update",
              zh: "雙十國慶「創意文創T-shirt」設計大賽最新消息",
            },
          },
          {
            // Byte-identical to the 9/11, 9/18, and 9/25 issues' flyer
            // (verified by hash) — reused rather than duplicated. The
            // graphic itself doesn't show the updated deadline/fee, so the
            // caption below carries this week's update as real text.
            block: "image",
            src: "/images/news/enews-2026-09-11-tshirt-contest.jpg",
            alt: {
              en: "Flyer for the Double Ten National Day T-shirt design contest, with a QR code to register.",
              zh: "雙十國慶「創意文創T-shirt」設計大賽宣傳單，並附報名 QR code。",
            },
            caption: {
              en: "Update: the registration deadline has been extended to October 5, 2026, and the entry fee has been waived. Theme: \"My National Day, My Style.\" Age groups: 5–8, 9–12, 13+.",
              zh: "最新消息：報名截止日期已延後至 2026 年 10 月 5 日，且報名費已全免。比賽主題：「我的國慶，我的風格」。年齡分組：5–8歲、9–12歲、13歲以上。",
            },
          },
          {
            block: "prose",
            text: {
              en: "An update on the Double Ten \"Creative T-Shirt\" Design Contest: **the deadline has been extended to October 5**, and **the entry fee has been waived**! Students of all ages are encouraged to take this chance to design their own Double Ten National Day T-shirt. [See the full details from our earlier newsletter](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view).",
              zh: "雙十國慶「創意文創T-shirt」設計大賽最新消息：**報名截止日期已延後至10月5日**，且**報名費已全免**！歡迎各年齡層的同學把握機會，發揮創意，設計專屬雙十國慶T-shirt。[詳情與報名請參考先前電子報中的連結](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view)。",
            },
          },
        ],
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        // Byte-identical to the 8/21 issue's regenerated graphic (verified by
        // hash) — reused rather than duplicated.
        image: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // New group photo this week — NOT the same photo as prior issues
            // (verified by hash), so committed as a new, dated file rather
            // than reusing the 8/14 one.
            block: "image",
            src: "/images/news/enews-2026-10-02-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff posing together for the 2026–27 committee group photo.",
              zh: "費利蒙中文學校 26-27 學年幹事會成員合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    //
    // Fourteen images embedded in the sent HTML (verified by opening each
    // one, not inferred from surrounding markup):
    // - Masthead banner and the WASC seal are evergreen chrome, not issue
    //   content (both already live in src/lib/email.ts / the site header).
    // - Picture Day schedule table (A Note from the Principal) — new,
    //   committed as enews-2026-09-25-picture-day-schedule.jpg (a flat-color
    //   graphic; re-exported at JPEG quality 85, 604 KB -> 477 KB with no
    //   loss of legibility on the small text, checked by eye). Transcribed
    //   the full 38-row table as a list block underneath, since this is a
    //   data table, not a photo — exactly the "baked-in text" case the
    //   caption guidance calls out.
    // - Teacher mooncake photo (Week 6 School Update) — new, committed as
    //   enews-2026-09-25-mooncakes.jpg (already 836x627 / 100 KB; recompressing
    //   at quality 85 came out larger, so kept the sent JPEG as-is).
    // - Two teacher-award photos (Week 6 School Update) — new, committed as
    //   enews-2026-09-25-teacher-award-anccs.jpg (the 5-teacher ANCCS award
    //   photo) and enews-2026-09-25-teacher-award-30yr.jpg (Yu-Chi Tung
    //   Honda's 30-year award photo). Both kept as sent (recompressing at
    //   quality 85 came out larger in both cases).
    // - Golden Autumn Carnival / Hanfu Festival flyer (General Announcements)
    //   — new, committed as enews-2026-09-25-golden-autumn-carnival.jpg
    //   (already 1182x1600 / 404 KB JPEG; recompressing at quality 85 came
    //   out larger, so kept as sent).
    // - TOCFL/CCCC test registration flyer — visually identical (same dates,
    //   fees, and site details) to the flyer already committed as
    //   enews-2026-09-11-tocfl-cccc.jpg (reused the last two issues too), so
    //   reused again rather than duplicated.
    // - Double Ten T-shirt design contest flyer — visually identical to the
    //   already-committed enews-2026-09-11-tshirt-contest.jpg (same deadline,
    //   prizes, age groups), reused rather than duplicated.
    // - SF Sun Yat-Sen Memorial Hall essay contest flyer — byte-identical
    //   (verified by hash) to enews-2026-09-04-essay-contest.jpg. Carried
    //   forward silently a second time: this week's sent email again drops it
    //   in with no heading or restated text, positioned identically between
    //   the T-shirt contest and the Volunteer Service Award, exactly as the
    //   9/18 issue's own note describes. Reusing that entry's subhead/caption
    //   verbatim again.
    // - Classroom Use Guidelines flyer — byte-identical (verified by hash) to
    //   enews-2026-08-21-classroom-use-guidelines.png, reused.
    // - Volunteer-team photo (Join Our Volunteer Team) — byte-identical
    //   (verified by hash) to enews-2026-08-14-volunteer-team.jpg, reused.
    // The two gold-sponsor logos are byte-identical to the ones already
    // committed under public/images/sponsors/ — hrefs re-verified against
    // this week's sent HTML (ivymax.com, fremontunitedautoservice.com),
    // unchanged.
    //
    // Fixes made transcribing the copy:
    // - The sent email's own heading again reads "第五週更新 / Week 5 Update" —
    //   the same "Week 5" label the 9/18 issue used. Going by the pattern the
    //   last several issues actually follow (the counter advances once per
    //   Saturday of school held, and 9/04 — Labor Day, no school — did not
    //   advance it), 9/19 was a normal school Saturday, so this is the 6th
    //   school Saturday of the term. Used "Week 6 School Update" here instead
    //   of repeating "Week 5", matching the "Week 3/4/5 School Update" title
    //   convention used every prior issue.
    // - Normalized the hyphen dashes in the principal's note to em dashes to
    //   match the site's style elsewhere in this file.
    // - The TOCFL/CCCC registration and Double Ten T-shirt contest items in
    //   General Announcements are word-for-word unchanged from the 9/18 issue
    //   (same dates, fees, and links), so that copy is carried forward rather
    //   than retranscribed.
    //
    // Evergreen sections carried forward verbatim from the most recent issue:
    // School Calendar (same two download links), Join Our Volunteer Team,
    // Donate & Double Your Contribution, the sponsor roster.
    date: "2026-09-25",
    label: { en: "September 25, 2026", zh: "2026年9月25日" },
    summary: {
      en: "Picture Day is this Saturday (9/26) — the full class schedule and photo-location map are inside, plus Mid-Autumn wishes and news of five teacher awards.",
      zh: "本週六（9/26）是拍照日，內文附上各班詳細時間與集合地點；並提前祝大家中秋節快樂，恭喜多位老師榮獲優良教師獎。",
    },
    // Kept from the original `draft: "70548e"` token so the email-preview page
    // stays at its unguessable review URL rather than jumping to a guessable
    // dated one now that this issue is published.
    emailToken: "70548e",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "Hope everyone's had a great week so far! This Friday, 9/25, is the Mid-Autumn Festival — wishing you and your families a very happy Mid-Autumn Festival ahead of time, filled with togetherness and joy!",
              zh: "希望大家這週都過得順利！本週五（9/25）就是中秋節了，在此提前祝大家中秋節快樂，闔家團圓、平安喜樂！",
            },
          },
          {
            block: "prose",
            text: {
              en: "This Saturday, 9/26, is Picture Day, the main event for this week! Please see the schedule and meeting-location map below for your class's photo time and where to gather.",
              zh: "本週六（9/26）是本學期的拍照日（Picture Day），也是本週的主要活動！各班詳細拍照時間及集合地點，請參考下方時間表及地圖。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-25-picture-day-schedule.jpg",
            alt: {
              en: "Picture Day schedule table listing each class's photo time and meeting location.",
              zh: "拍照日時間表，列出各班拍照時間與集合地點。",
            },
            caption: {
              en: "Saturday, September 26, 2026. Unless noted otherwise below, meet at the Fire Assembly Zone; classes marked below instead take photos in their own classroom, at the dance studio, or at the basketball court.",
              zh: "2026年9月26日（週六）。除下方特別標註者外，請至消防集合區集合；標註的班級則改為教室內、舞蹈教室或籃球場拍照。",
            },
          },
          {
            block: "list",
            items: [
              { en: "**P1 (Painting 1):** 9:05–9:10am — take photos in classroom", zh: "**P1 西畫一：**9:05–9:10am — 教室內拍照" },
              { en: "**AB1 (Abacus 1 Beginner):** 9:10–9:15am — take photos in classroom", zh: "**AB1 珠心算一：**9:10–9:15am — 教室內拍照" },
              { en: "**C8:** 9:15–9:20am — Fire Assembly Zone", zh: "**C8：**9:15–9:20am — 消防集合區" },
              { en: "**C7:** 9:20–9:25am — Fire Assembly Zone", zh: "**C7：**9:20–9:25am — 消防集合區" },
              { en: "**C6:** 9:25–9:30am — Fire Assembly Zone", zh: "**C6：**9:25–9:30am — 消防集合區" },
              { en: "**C5:** 9:30–9:35am — Fire Assembly Zone", zh: "**C5：**9:30–9:35am — 消防集合區" },
              { en: "**C4:** 9:35–9:40am — Fire Assembly Zone", zh: "**C4：**9:35–9:40am — 消防集合區" },
              { en: "**T8:** 9:40–9:45am — Fire Assembly Zone", zh: "**T8：**9:40–9:45am — 消防集合區" },
              { en: "**T7:** 10:00–10:05am — Fire Assembly Zone", zh: "**T7：**10:00–10:05am — 消防集合區" },
              { en: "**T6:** 10:05–10:10am — Fire Assembly Zone", zh: "**T6：**10:05–10:10am — 消防集合區" },
              { en: "**T5:** 10:10–10:15am — Fire Assembly Zone", zh: "**T5：**10:10–10:15am — 消防集合區" },
              { en: "**T4:** 10:15–10:20am — Fire Assembly Zone", zh: "**T4：**10:15–10:20am — 消防集合區" },
              { en: "**X1 (Chinese Yoyo 1):** 10:20–10:25am — Court Yard", zh: "**X1 扯鈴一：**10:20–10:25am — 中庭" },
              { en: "**H1 (Craft):** 10:25–10:30am — take photos in classroom", zh: "**H1 美勞：**10:25–10:30am — 教室內拍照" },
              { en: "**AB2 (Abacus 2 Bridge):** 10:30–10:35am — take photos in classroom", zh: "**AB2 珠心算二：**10:30–10:35am — 教室內拍照" },
              { en: "**P2 (Painting 2):** 10:35–10:40am — take photos in classroom", zh: "**P2 西畫二：**10:35–10:40am — 教室內拍照" },
              { en: "**YG1 (Adult Yoga 1):** 10:40–10:45am — take photos at dance studio", zh: "**YG1 成人纖體瑜珈塑身：**10:40–10:45am — 舞蹈教室拍照" },
              { en: "**BK1 (Basketball 1):** 10:45–10:50am — no need to go to Court Yard, photos taken at basketball court", zh: "**BK1 籃球一：**10:45–10:50am — 免至中庭；請於籃球場拍照" },
              { en: "**AC1:** 11:00–11:05am — Fire Assembly Zone", zh: "**AC1：**11:00–11:05am — 消防集合區" },
              { en: "**AC2:** 11:05–11:10am — Fire Assembly Zone", zh: "**AC2：**11:05–11:10am — 消防集合區" },
              { en: "**AC3:** 11:10–11:15am — Fire Assembly Zone", zh: "**AC3：**11:10–11:15am — 消防集合區" },
              { en: "**AC4:** 11:15–11:20am — Fire Assembly Zone", zh: "**AC4：**11:15–11:20am — 消防集合區" },
              { en: "**AP:** 11:20–11:25am — Fire Assembly Zone", zh: "**AP：**11:20–11:25am — 消防集合區" },
              { en: "**T3:** 11:25–11:30am — Fire Assembly Zone", zh: "**T3：**11:25–11:30am — 消防集合區" },
              { en: "**X2 (Chinese Yoyo 2):** 11:30–11:35am — Court Yard", zh: "**X2 扯鈴二：**11:30–11:35am — 中庭" },
              { en: "**BK2 (Basketball 2):** 11:35–11:40am — no need to go to Court Yard, photos taken at basketball court", zh: "**BK2 籃球二：**11:35–11:40am — 免至中庭；請於籃球場拍照" },
              { en: "**AB3 (Abacus 3 Intermediate):** 11:40–11:45am — take photos in classroom", zh: "**AB3 珠心算三：**11:40–11:45am — 教室內拍照" },
              { en: "**P3 (Painting 3):** 11:45–11:50am — take photos in classroom", zh: "**P3 西畫三：**11:45–11:50am — 教室內拍照" },
              { en: "**H3 (Sewing class):** 11:50–11:55am — take photos in classroom", zh: "**H3 縫紉課：**11:50–11:55am — 教室內拍照" },
              { en: "**PS1 (Adult Power Sculpt 1):** 11:55am–12:00pm — take photos at dance studio", zh: "**PS1 成人燃力舞塑：**11:55am–12:00pm — 舞蹈教室拍照" },
              { en: "**T2:** 12:15–12:20pm — Fire Assembly Zone", zh: "**T2：**12:15–12:20pm — 消防集合區" },
              { en: "**T1:** 12:20–12:25pm — Fire Assembly Zone", zh: "**T1：**12:20–12:25pm — 消防集合區" },
              { en: "**K1:** 12:25–12:30pm — Fire Assembly Zone", zh: "**K1：**12:25–12:30pm — 消防集合區" },
              { en: "**PK:** 12:30–12:35pm — Fire Assembly Zone", zh: "**PK：**12:30–12:35pm — 消防集合區" },
              { en: "**C3:** 12:35–12:40pm — Fire Assembly Zone", zh: "**C3：**12:35–12:40pm — 消防集合區" },
              { en: "**C2:** 12:40–12:45pm — Fire Assembly Zone", zh: "**C2：**12:40–12:45pm — 消防集合區" },
              { en: "**C1:** 12:45–12:50pm — Fire Assembly Zone", zh: "**C1：**12:45–12:50pm — 消防集合區" },
              { en: "**CP1 (Chinese Painting/Calligraphy):** 12:50–12:55pm — take photos in classroom", zh: "**CP1 國畫書法：**12:50–12:55pm — 教室內拍照" },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Also, a friendly reminder to sign up for the Food Festival (happening 10/10)! We'd love to see everyone participate; [sign-up link here](https://docs.google.com/spreadsheets/d/1xAovGpUbWEt7fn1SUvb72Np8KWqXKiqudI8NqqAOs0s/edit).",
              zh: "另外也提醒大家別忘了報名美食節（Food Festival，10/10 舉行）！歡迎大家踴躍參加，[報名連結如下](https://docs.google.com/spreadsheets/d/1xAovGpUbWEt7fn1SUvb72Np8KWqXKiqudI8NqqAOs0s/edit)。",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 6 School Update", zh: "第六週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Mid-Autumn Mooncakes for Our Teachers",
              zh: "中秋節前，感謝老師的月餅心意",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-25-mooncakes.jpg",
            alt: {
              en: "A group of teachers and staff posing together after receiving mooncakes ahead of the Mid-Autumn Festival.",
              zh: "老師與教職員在收到中秋月餅後合影留念。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Ahead of the Mid-Autumn Festival, we handed out mooncakes to all our teachers as a small thank-you for their hard work this semester! [More photos here](https://photos.app.goo.gl/2qfC7r1RYQrt3dLd6).",
              zh: "中秋節前，我們為老師們準備了月餅，感謝每一位老師這學期以來的辛勤付出！[照片請見連結](https://photos.app.goo.gl/2qfC7r1RYQrt3dLd6)。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "2026 ANCCS & Overseas Community Affairs Council Teacher Awards",
              zh: "2026 北加州中文學校聯合會暨僑務委員會教師獎",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-25-teacher-award-anccs.jpg",
            alt: {
              en: "Teachers 張樂濱, 張郁君, 莊幼春, 溫淑齡, and 呂慧慈 holding their award plaques at the 2026 ANCCS Outstanding Teacher Award ceremony.",
              zh: "張樂濱、張郁君、莊幼春、溫淑齡、呂慧慈五位老師手持獎牌，於 2026 北加州中文學校聯合會優良教師頒獎典禮合影。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-25-teacher-award-30yr.jpg",
            alt: {
              en: "Teacher Yu-Chi Tung Honda (董玉琪) receiving the Overseas Community Affairs Council's 30-Year Outstanding Teacher award.",
              zh: "董玉琪老師領取僑務委員會僑民學校教師獎勵「30年優良教師」獎項。",
            },
          },
          {
            block: "prose",
            text: {
              en: "We'd also like to congratulate teachers 張樂濱, 張郁君, 莊幼春, 溫淑齡, and 呂慧慈 on receiving the 2026 ANCCS (Association of Northern California Chinese Schools) Outstanding Teacher Award, and teacher 董玉琪 (Yu-Chi Tung Honda) on receiving the Overseas Community Affairs Council's \"30-Year Outstanding Teacher\" honor! Thank you to all of our teachers for your dedication, professionalism, and care in teaching our students!",
              zh: "同時也要恭喜張樂濱老師、張郁君老師、莊幼春老師、溫淑齡老師、呂慧慈老師榮獲 2026 北加州中文學校聯合會優良教師獎；並恭喜董玉琪老師（Yu-Chi Tung Honda）榮獲僑務委員會僑民學校教師獎勵「30年優良教師」！感謝每一位老師長期投入中文教育，以熱忱、專業與愛心陪伴孩子學習，為海外中文教育與文化傳承付出心力。優良教師，實至名歸！",
            },
          },
          {
            block: "subhead",
            text: {
              en: "TOCFL Information Session Recap",
              zh: "TOCFL 說明會回顧",
            },
          },
          {
            block: "prose",
            text: {
              en: "Also, last week's Bay Area TOCFL (Test of Chinese as a Foreign Language) Information Session went smoothly, thank you to everyone who attended! If you missed it or would like to revisit the information, feel free to [view the session slides here](https://drive.google.com/file/d/1BO9Bbh1Ixu_5uzJ4FDrhrq_QbooPD8QP/view).",
              zh: "另外，上週舉辦的舊金山灣區華語文能力測驗（TOCFL）說明會也順利完成，感謝所有出席的家長！如果錯過或想再次了解相關資訊，歡迎[點此觀看說明會投影片](https://drive.google.com/file/d/1BO9Bbh1Ixu_5uzJ4FDrhrq_QbooPD8QP/view)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**9/26/2026** — Picture Day",
                zh: "**9/26/2026** — 拍照日",
              },
              {
                en: "**10/3/2026** — Midterm Exam",
                zh: "**10/3/2026** — 期中考試",
              },
              {
                en: "**10/10/2026** — Street Food Festival; Academic Contest sign-up starts",
                zh: "**10/10/2026** — 街頭美食園遊會、學術競賽報名開始",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Golden Autumn Carnival — Hanfu Festival",
              zh: "金秋嘉年華・古風漢服廟會",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-25-golden-autumn-carnival.jpg",
            alt: {
              en: "Flyer for the Golden Autumn Carnival Hanfu Festival, a community event hosted by Bodhi Meditation San Francisco.",
              zh: "金秋嘉年華・古風漢服廟會宣傳單，由舊金山菩提禪修中心主辦。",
            },
            caption: {
              en: "Sunday, September 27, 2026, 10:00 AM – 5:00 PM, at the County Fair Building, Golden Gate Park, 1199 9th Ave, San Francisco. Free event.",
              zh: "2026年9月27日（週日）上午10點至下午5點，於金門公園 County Fair Building（1199 9th Ave, San Francisco）舉行。免費活動。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Our FCS Chinese Yoyo Team will be performing at this event — come out and cheer them on!",
              zh: "費利蒙中文學校扯鈴隊將在本次活動中演出，歡迎大家前往為孩子們加油！",
            },
          },
          {
            block: "subhead",
            text: {
              en: "2026 TOCFL & CCCC Test Registration",
              zh: "2026 華語文能力測驗（TOCFL）暨兒童華語文能力測驗（CCCC）報名",
            },
          },
          {
            // Visually identical to the 9/11 and 9/18 issues' flyer (same
            // dates, fees, and site details) — reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-09-11-tocfl-cccc.jpg",
            alt: {
              en: "Flyer for the 2026 Bay Area TOCFL and CCCC Chinese proficiency tests, with dates, fees, and contact info.",
              zh: "2026年度舊金山灣區華語文能力測驗宣傳單，列出測驗日期、費用與聯絡方式。",
            },
            caption: {
              en: "Test date: November 8, 2026, 11 AM–1 PM, at two sites — the Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas (TOCFL and CCCC), and the North California Chinese Culture and Learning Center, 275 6th Ave., San Francisco (TOCFL only). Registration deadline: October 1, 2026; results in mid-January 2027. Fees: CCCC $30, TOCFL $40.",
              zh: "測驗日期：2026年11月8日，上午11點至下午1點，共兩處考場——金山灣區僑教服務中心（100 S. Milpitas Blvd., Milpitas，可測 TOCFL 與 CCCC）及北加州中華文化學習中心（275 6th Avenue, San Francisco，僅測 TOCFL）。報名截止日期：2026年10月1日；成績公佈日期：2027年1月中旬。報名費：CCCC $30、TOCFL $40。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The Association of Northern California Chinese Schools (ANCCS) and the Taipei Economic and Cultural Office in San Francisco (TECO in SF) are co-hosting the 2026 Test of Chinese as a Foreign Language (TOCFL) and Children's Chinese Competency Certification (CCCC). Students are encouraged to sign up and get a sense of their Chinese proficiency and learning progress. The school is coordinating registration for all participating students — please register promptly if you're interested. [More info](https://drive.google.com/file/d/1C68SpNiEUSWaZzGZAkos4jVaRlxYwIIg/view).",
              zh: "北加州中文學校聯合會與駐舊金山台北文化辦事處，即將共同辦理2026年度「華語文能力測驗」（TOCFL）及「兒童華語文能力測驗」（CCCC），鼓勵各位學生踴躍報名參加，藉此瞭解自己的中文程度及學習成果。目前由校方統一辦理報名，欲報考的學生請從速報名。[詳情請參閱](https://drive.google.com/file/d/1C68SpNiEUSWaZzGZAkos4jVaRlxYwIIg/view)。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Date:** November 8, 2026",
                zh: "**測驗日期：**2026年11月8日",
              },
              {
                en: "**Test Time:** 11:00 AM (TOCFL: 2 hours; CCCC: 1 hour)",
                zh: "**測驗時間：**上午11點（華測 TOCFL：2小時；兒測 CCCC：1小時）",
              },
              {
                en: "**Test Site:** Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas, CA 95035",
                zh: "**測驗地點：**灣區華僑文教中心，100 S. Milpitas Blvd., Milpitas, CA 95035",
              },
              {
                en: "**FCS Registration Deadline:** September 30, 2026",
                zh: "**本校報名截止日期：**2026年9月30日",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "**1) Children's Chinese Competency Certification (CCCC)** — for Classes T3–T8, C3–C8",
              zh: "**1）兒童華語文能力測驗 CCCC** — 適用 T3–T8、C3–C8 班級",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Fee:** $30 (Traditional or Simplified version)",
                zh: "**報名費：**$30（正體或簡體字版本）",
              },
              {
                en: "**Registration form:** [forms.gle/W8msEjLzsVfWqYHY8](https://forms.gle/W8msEjLzsVfWqYHY8)",
                zh: "**報名表：**[forms.gle/W8msEjLzsVfWqYHY8](https://forms.gle/W8msEjLzsVfWqYHY8)",
              },
              {
                en: "**More info:** [CCCC_LR_2023.pdf](https://tocfl.edu.tw/assets/files/literature/CCCC_LR_2023.pdf)",
                zh: "**詳情請參閱：**[CCCC_LR_2023.pdf](https://tocfl.edu.tw/assets/files/literature/CCCC_LR_2023.pdf)",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "**2) Test of Chinese as a Foreign Language (TOCFL)** — for Class T8 and all AC classes",
              zh: "**2）華語文能力測驗 TOCFL** — 適用 T8 及所有 AC 班級",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Fee:** $40 (Traditional or Simplified version)",
                zh: "**報名費：**$40（正體或簡體字版本）",
              },
              {
                en: "**Registration form:** [forms.gle/M5Ak4oi9ZXvPaW3S9](https://forms.gle/M5Ak4oi9ZXvPaW3S9)",
                zh: "**報名表：**[forms.gle/M5Ak4oi9ZXvPaW3S9](https://forms.gle/M5Ak4oi9ZXvPaW3S9)",
              },
              {
                en: "**More info:** [Information of TOCFL Listening & Reading (PDF)](https://www.roc-taiwan.org/uploads/sites/160/2016/01/Information-of-TOCFL-Listening-Reading.pdf)",
                zh: "**詳情請參閱：**[TOCFL 聽力與閱讀測驗說明 (PDF)](https://www.roc-taiwan.org/uploads/sites/160/2016/01/Information-of-TOCFL-Listening-Reading.pdf)",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "For questions about the tests, please contact Rose ([culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)), or come by the FCS Office (classroom #229) Saturdays 11 AM – 1 PM.",
              zh: "如有任何疑問，請聯繫 Rose（[culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)），或於週六上午11點至下午1點親臨FCS辦公室（229教室）洽詢。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Double Ten National Day T-Shirt Design Contest",
              zh: "雙十國慶「創意文創T-shirt」設計大賽",
            },
          },
          {
            // Visually identical to the 9/11 and 9/18 issues' flyer (same
            // deadline, prizes, age groups) — reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-09-11-tshirt-contest.jpg",
            alt: {
              en: "Flyer for the Double Ten National Day T-shirt design contest, with a QR code to register.",
              zh: "雙十國慶「創意文創T-shirt」設計大賽宣傳單，並附報名 QR code。",
            },
            caption: {
              en: "Theme: \"My National Day, My Style.\" Age groups: 5–8, 9–12, 13+. Designs must include at least one of: National Day, culture, or creativity. Deadline: October 3, 2026. Prizes: 1st $150, 2nd $80, 3rd $50, honorable mention $20.",
              zh: "比賽主題：「我的國慶，我的風格」。年齡分組：5–8歲、9–12歲、13歲以上。設計須包含國慶、文化、創意元素至少一項。截止日期：2026年10月3日。獎金：特優 $150、優選 $80、佳作 $50、入選 $20。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Hosted by the Association of Northern California Chinese Schools and co-sponsored by the San Jose International Jaycees, this contest invites students to design their own Double Ten National Day T-shirt!",
              zh: "北加州中文學校聯合會主辦、聖荷西國際傑人會協辦，歡迎同學們發揮創意，設計專屬雙十國慶T-shirt！",
            },
          },
          {
            block: "list",
            items: [
              { en: "Early/Lower Elementary (ages 5–8)", zh: "幼兒／低年級組（5–8歲）" },
              { en: "Upper Elementary/Middle (ages 9–12)", zh: "中高年級組（9–12歲）" },
              { en: "Teen (ages 13+)", zh: "青少年組（13歲以上）" },
            ],
          },
          {
            block: "prose",
            text: {
              en: "For full details and registration, scan the QR code on the flyer or visit [this link](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view).",
              zh: "詳情與報名請掃描海報上的 QR code，或參考[這個連結](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view)。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "SF Sun Yat-Sen Memorial Hall Essay Contest",
              zh: "金山國父紀念館徵文比賽",
            },
          },
          {
            // Byte-identical to the 9/04 and 9/18 issues' graphic (verified by
            // hash) — reused rather than duplicated. No restated text again
            // this week, so the caption is carried forward as-is.
            block: "image",
            src: "/images/news/enews-2026-09-04-essay-contest.jpg",
            alt: {
              en: "Flyer for the Dr. Sun Yat-Sen Memorial Hall of SF's essay contest for Chinese school students.",
              zh: "金山國父紀念館徵文比賽宣傳單，徵求曾就讀中文學校的青少年學生投稿。",
            },
            caption: {
              en: "Open to students ages 12–22 who have attended a Chinese school. Write 800–1200 characters in Chinese (handwritten or typed; no AI-generated writing) on one of two topics about Dr. Sun Yat-sen. Submit by email to sskidspreschool@yahoo.com by **October 15, 2026**; winners are announced October 25. Prizes: 1st $500, 2nd $300, 3rd $200, honorable mention $100 each. Winners must attend the awards ceremony on November 7, 2026 at 11am at the Memorial Hall (838 Stockton St, SF) and give brief remarks. Contact: (510) 449-7375 (Director Yang Kun-shan).",
              zh: "曾就讀中文學校、年齡 12–22 歲的青少年學生皆可投稿。以中文書寫（手寫或打字，嚴禁使用 AI 寫作），字數 800 至 1200 字，就孫中山先生相關的兩個題目擇一發揮。請於 **2026 年 10 月 15 日**前 email 至 sskidspreschool@yahoo.com，10 月 25 日公佈得獎名單。獎金：第一名 $500、第二名 $300、第三名 $200，佳作若干名各 $100。得獎人須於 2026 年 11 月 7 日上午 11 點親自出席在金山國父紀念館（838 Stockton St, SF）舉辦的頒獎典禮並簡短致詞。聯絡電話：(510) 449-7375（楊昆山館長）。",
            },
          },
          {
            block: "subhead",
            text: { en: "Volunteer Service Award", zh: "學生志工服務獎" },
          },
          {
            block: "prose",
            text: {
              en: "🔥 The Association of Northern California Chinese Schools (ANCCS) Student Volunteer Service Award is now open for applications! This award recognizes Chinese school students for their community service hours, with Bronze, Silver, and Gold tiers for both Teens and Young Adults.",
              zh: "🔥 北加州中文學校聯合會學生志工服務獎開始報名！本獎項表彰中文學校學生的社區服務時數，Teen 組與 Young Adult 組皆設有銅、銀、金三個獎項。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Teen** (ages 11–15): 🥉 Bronze 50–74 hrs ｜ 🥈 Silver 75–99 hrs ｜ 🥇 Gold 100+ hrs",
                zh: "**Teen**（年齡 11–15 歲）：🥉 銅獎 50–74 小時 ｜ 🥈 銀獎 75–99 小時 ｜ 🥇 金獎 100 小時以上",
              },
              {
                en: "**Young Adult** (16+): 🥉 Bronze 100–174 hrs ｜ 🥈 Silver 175–249 hrs ｜ 🥇 Gold 250+ hrs",
                zh: "**Young Adult**（年齡 16 歲以上）：🥉 銅獎 100–174 小時 ｜ 🥈 銀獎 175–249 小時 ｜ 🥇 金獎 250 小時以上",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Application deadline: **October 1, 2026**. Details at [www.anccs.org](https://www.anccs.org).",
              zh: "申請截止日：**2026 年 10 月 1 日**。詳情請上官網：[www.anccs.org](https://www.anccs.org)。",
            },
          },
        ],
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        // Byte-identical to the 8/21 issue's regenerated graphic (verified by
        // hash) — reused rather than duplicated.
        image: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the photo in the 8/14 issue (verified by
            // hash), so the committed file is reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // Replicated from the .eml Angela sent via MailKing (2026-09-18, 10:01
    // PDT). Draft token generated with `openssl rand -hex 3`.
    //
    // Thirteen images embedded in the sent HTML (verified by opening each
    // one, not inferred from surrounding markup):
    // - Campus map (A Note from the Principal) — matches (same 600x500
    //   graphic, re-encoded by the mail step so the bytes differ) the map
    //   just committed to the Student Resources page this week
    //   (public/images/resources/classroom-map-2026-27-full.jpg, PR
    //   "Student Resources: update campus map with clearer horseshoe closure
    //   callout"). Reused that site asset directly rather than duplicating it
    //   under images/news, and linked to its page for the full-size view.
    // - Fire drill recap photo (Week 5 School Update) — new, committed as
    //   enews-2026-09-18-fire-drill-recap.jpg. Kept the sent JPEG as-is
    //   (already 836x627 / 90 KB; recompressing at quality 85 came out larger).
    // - TOCFL Information Session flyer — new, committed as
    //   enews-2026-09-18-tocfl-info-session.jpg. Kept the sent JPEG as-is
    //   (already 1125x1456 / 135 KB; recompressing at quality 85 came out
    //   larger).
    // - TOCFL/CCCC test registration flyer — visually identical to the 9/11
    //   issue's enews-2026-09-11-tocfl-cccc.jpg (same 591x458 graphic,
    //   re-encoded on the way through the mail step, so the hash differs but
    //   a side-by-side is pixel-for-pixel the same poster). Reused rather
    //   than duplicated.
    // - AAEOY (Asian American Engineer of the Year) Award & Conference flyer
    //   — new, committed as enews-2026-09-18-aaeoy.jpg (PNG source
    //   recompressed to JPEG quality 85, 619 KB -> 215 KB, no visible loss).
    // - Double Ten T-shirt design contest flyer — visually identical to the
    //   9/11 issue's enews-2026-09-11-tshirt-contest.jpg (same 396x561
    //   graphic, re-encoded, hash differs). Reused rather than duplicated.
    // - SF Sun Yat-Sen Memorial Hall essay contest flyer — byte-identical
    //   (verified by hash) to enews-2026-09-04-essay-contest.jpg, reused.
    //   Carried forward silently in the sent email again (no restated text,
    //   same Oct 15 deadline, positioned identically between the T-shirt
    //   contest and the Volunteer Service Award), so this issue reuses that
    //   entry's subhead/caption verbatim.
    // - Classroom Use Guidelines flyer — byte-identical (verified by hash) to
    //   enews-2026-08-21-classroom-use-guidelines.png, reused. Sent as a
    //   bare heading + image with no body text this week — the principal's
    //   note itself now carries the before/after-photo reminder that used to
    //   live in this section's addendum, so that addendum isn't repeated here.
    // - Volunteer-team photo (Join Our Volunteer Team) — byte-identical
    //   (verified by hash) to enews-2026-08-14-volunteer-team.jpg, reused.
    // The masthead logo and the WASC seal are evergreen chrome, not issue
    // content (the WASC line was email.ts boilerplate at the time; since removed).
    // The two gold-sponsor logos are the recurring ones already committed
    // under public/images/sponsors/ — hrefs re-verified against this week's
    // sent HTML (ivymax.com, fremontunitedautoservice.com), unchanged.
    //
    // Fixes made transcribing the copy:
    // - Normalized the hyphen dashes in the principal's note to em dashes to
    //   match the site's style elsewhere in this file.
    // - Changed `http://aaeoy2026.eventbrite.com` and `http://www.anccs.org`
    //   to `https://` (both confirmed to resolve).
    // - "Week 5 School Update" (matching the "Week 3/4 School Update" title
    //   used the last two issues) replaces the sent email's own heading
    //   ("第五週更新 / Week 5 Update").
    // - The TOCFL/CCCC registration, Double Ten T-shirt contest, and
    //   Volunteer Service Award items in General Announcements are
    //   word-for-word unchanged from the 9/11 issue (same dates, fees, and
    //   links), so that copy is carried forward rather than retranscribed.
    //
    // Evergreen sections carried forward verbatim from the most recent issue:
    // Join Our Volunteer Team, Donate & Double Your Contribution, the sponsor
    // roster.
    date: "2026-09-18",
    label: { en: "September 18, 2026", zh: "2026年9月18日" },
    summary: {
      en: "Horseshoe driveway closed for construction — park in Visitor Parking; fire drill recap, plus a TOCFL info session this Saturday (9/19).",
      zh: "校門口圓環車道因施工封閉，請改停訪客停車場；本期回顧消防演習花絮，並預告本週六（9/19）TOCFL說明會。",
    },
    // Kept from the original `draft: "6f67c3"` token so the email-preview page
    // stays at its unguessable review URL rather than jumping to a guessable
    // dated one now that this issue is published.
    emailToken: "6f67c3",
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "Hope everyone's had a great week so far! First, a quick reminder: **the horseshoe driveway in front of the school is currently closed for construction — please park in the Visitor Parking lot and follow the designated walking route for drop-off/pick-up instead**. Thank you for your flexibility!",
              zh: "希望大家這週都過得順利！先跟大家做個快速提醒：**校門口圓環車道目前因施工封閉，請改至訪客停車場停車，並依指定步行路線接送學生**。感謝大家的彈性配合！",
            },
          },
          {
            block: "image",
            src: "/images/resources/classroom-map-2026-27-full.jpg",
            alt: {
              en: "Campus map showing parking, drop-off, and walking routes, and the area currently closed for construction",
              zh: "校園地圖，標示停車、接送與行走路線，以及目前施工封閉的區域",
            },
            caption: {
              en: "Park in Visitor Parking, then follow the walking route to Drop Off and the Classrooms/Office. The horseshoe driveway and the construction/renovation area along the front of campus are off-limits — do not block it.",
              zh: "請將車輛停放於訪客停車場，沿行走路線步行至下車區，再前往教室區／辦公室。校門口圓環車道與施工整修區域請勿進入或停車。",
            },
          },
          {
            block: "prose",
            text: {
              en: "See the [Student Resources page](/student-resources#classroom-map) for the full-size, zoomable map.",
              zh: "完整、可放大檢視的地圖，請見[學生資源頁面](/student-resources#classroom-map)。",
            },
          },
          {
            block: "prose",
            text: {
              en: "One more note: **please help make sure classrooms are returned to the way they looked at the start of class before you leave (desks and chairs back in place, materials put away, and the room left clean and tidy)**. Over the past few weeks, we've received several complaints from Irvington High School about the condition of the classrooms, and this affects our ability to continue renting the facility. We're setting up a more formal photo-documentation system, with teachers and room parents helping capture before-and-after photos of each classroom, but we also need every family's help to make sure classrooms are returned to their original state after use. This is truly a shared responsibility, so thank you in advance for your support!",
              zh: "另外也想跟大家提醒一下：**請務必在離開教室前，協助將教室恢復到上課前的樣子（包含桌椅擺放、物品歸位及整潔）**。最近幾週，我們陸續收到 Irvington 高中對於教室狀況的反映，這會影響到學校能否持續承租場地，因此想請大家一起重視這件事。我們目前正著手建立更完整的教室拍照記錄機制，會請老師與班級家長代表在上課前後協助拍照留存，但也需要每位家長與同學的配合，確保教室使用後能恢復原狀。這是我們共同的責任，感謝大家的支持與協助！",
            },
          },
          {
            block: "prose",
            text: {
              en: "With the Mid-Autumn Festival coming up on 9/25, we'd like to wish everyone a very happy Mid-Autumn Festival ahead of time — may it be a time of togetherness and joy with your families!",
              zh: "中秋節即將於9/25到來，在此提前祝福大家中秋節快樂，閤家團圓、平安喜樂！",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 5 School Update", zh: "第五週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Fire Drill Recap — A Great Success!",
              zh: "消防演習圓滿完成！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-18-fire-drill-recap.jpg",
            alt: {
              en: "Students and teachers gathered outside holding classroom number signs after the fire drill.",
              zh: "消防演習後，學生與老師在戶外手持班級號碼牌集合的畫面。",
            },
            caption: {
              en: "Saturday, September 12 — everyone reached their assembly point quickly and headcounts were completed without a hitch.",
              zh: "9月12日（週六）— 大家都迅速前往指定集合點，並確實完成清點。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Last Saturday's (9/12) fire drill went smoothly! Thank you to all our teachers, families, and students for your cooperation. Everyone made their way to the designated meeting points quickly, and headcounts were completed without a hitch. A great result for our safety practice.",
              zh: "上週六（9/12）的消防演習圓滿順利完成，感謝所有老師、家長與同學的配合！大家都迅速前往指定集合點，並確實完成清點，展現了良好的安全演練成果。",
            },
          },
          {
            block: "prose",
            text: {
              en: "See more photos [here](https://photos.app.goo.gl/Fp8hMQxvbb96YZeC6).",
              zh: "更多照片請[點此查看](https://photos.app.goo.gl/Fp8hMQxvbb96YZeC6)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "TOCFL Information Session",
          zh: "舊金山灣區華語文能力測驗（TOCFL）說明會",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "Is your child's Chinese learning on track? Join us for a short info session to find out! Starting in Grade 3, we recommend children take the CCCC — the children's version of the TOCFL — to check their progress at the right level. Curious what level your child should be at, or what this all means? Come find out at our info session! Questions: [culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)",
              zh: "您孩子的中文學習進度如何？歡迎參加簡短的說明會，一探究竟！從三年級起，建議孩子參加 CCCC（兒童華語文能力測驗，TOCFL 兒童版），以確認學習進度是否達標。想知道您的孩子該達到哪個級別嗎？歡迎來說明會了解詳情！洽詢：[culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-18-tocfl-info-session.jpg",
            alt: {
              en: "Flyer for the TOCFL information session, with the date, time, and location.",
              zh: "TOCFL 說明會宣傳單，列出日期、時間與地點。",
            },
            caption: {
              en: "Saturday, September 19, 2026, 11:10 AM – 12:00 PM, at Irvington High School, Classroom #218.",
              zh: "2026年9月19日（週六）上午11:10至12:00，於 Irvington High School 218 教室舉行。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**9/26/2026** — Picture Day",
                zh: "**9/26/2026** — 拍照日",
              },
              {
                en: "**10/3/2026** — Midterm Exam",
                zh: "**10/3/2026** — 期中考試",
              },
              {
                en: "**10/10/2026** — Street Food Festival; Academic Contest sign-up starts",
                zh: "**10/10/2026** — 街頭美食園遊會、學術競賽報名開始",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        // Byte-identical to the 8/21 issue's regenerated graphic (verified by
        // hash) — reused rather than duplicated.
        image: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "2026 TOCFL & CCCC Test Registration",
              zh: "2026 華語文能力測驗（TOCFL）暨兒童華語文能力測驗（CCCC）報名",
            },
          },
          {
            // Visually identical to the 9/11 issue's flyer (verified by
            // side-by-side comparison; the hash differs because the image
            // was re-encoded again on the way through this week's email) —
            // reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-09-11-tocfl-cccc.jpg",
            alt: {
              en: "Flyer for the 2026 Bay Area TOCFL and CCCC Chinese proficiency tests, with dates, fees, and contact info.",
              zh: "2026年度舊金山灣區華語文能力測驗宣傳單，列出測驗日期、費用與聯絡方式。",
            },
            caption: {
              en: "Test date: November 8, 2026, 11 AM–1 PM, at two sites — the Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas (TOCFL and CCCC), and the North California Chinese Culture and Learning Center, 275 6th Ave., San Francisco (TOCFL only). Registration deadline: October 1, 2026; results in mid-January 2027. Fees: CCCC $30, TOCFL $40.",
              zh: "測驗日期：2026年11月8日，上午11點至下午1點，共兩處考場——金山灣區僑教服務中心（100 S. Milpitas Blvd., Milpitas，可測 TOCFL 與 CCCC）及北加州中華文化學習中心（275 6th Avenue, San Francisco，僅測 TOCFL）。報名截止日期：2026年10月1日；成績公佈日期：2027年1月中旬。報名費：CCCC $30、TOCFL $40。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The Association of Northern California Chinese Schools (ANCCS) and the Taipei Economic and Cultural Office in San Francisco (TECO in SF) are co-hosting the 2026 Test of Chinese as a Foreign Language (TOCFL) and Children's Chinese Competency Certification (CCCC). Students are encouraged to sign up and get a sense of their Chinese proficiency and learning progress. The school is coordinating registration for all participating students — please register promptly if you're interested. [More info](https://drive.google.com/file/d/1C68SpNiEUSWaZzGZAkos4jVaRlxYwIIg/view).",
              zh: "北加州中文學校聯合會與駐舊金山台北文化辦事處，即將共同辦理2026年度「華語文能力測驗」（TOCFL）及「兒童華語文能力測驗」（CCCC），鼓勵各位學生踴躍報名參加，藉此瞭解自己的中文程度及學習成果。目前由校方統一辦理報名，欲報考的學生請從速報名。[詳情請參閱](https://drive.google.com/file/d/1C68SpNiEUSWaZzGZAkos4jVaRlxYwIIg/view)。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Date:** November 8, 2026",
                zh: "**測驗日期：**2026年11月8日",
              },
              {
                en: "**Test Time:** 11:00 AM (TOCFL: 2 hours; CCCC: 1 hour)",
                zh: "**測驗時間：**上午11點（華測 TOCFL：2小時；兒測 CCCC：1小時）",
              },
              {
                en: "**Test Site:** Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas, CA 95035",
                zh: "**測驗地點：**灣區華僑文教中心，100 S. Milpitas Blvd., Milpitas, CA 95035",
              },
              {
                en: "**FCS Registration Deadline:** September 30, 2026",
                zh: "**本校報名截止日期：**2026年9月30日",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "**1) Children's Chinese Competency Certification (CCCC)** — for Classes T3–T8, C3–C8",
              zh: "**1）兒童華語文能力測驗 CCCC** — 適用 T3–T8、C3–C8 班級",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Fee:** $30 (Traditional or Simplified version)",
                zh: "**報名費：**$30（正體或簡體字版本）",
              },
              {
                en: "**Registration form:** [forms.gle/W8msEjLzsVfWqYHY8](https://forms.gle/W8msEjLzsVfWqYHY8)",
                zh: "**報名表：**[forms.gle/W8msEjLzsVfWqYHY8](https://forms.gle/W8msEjLzsVfWqYHY8)",
              },
              {
                en: "**More info:** [CCCC_LR_2023.pdf](https://tocfl.edu.tw/assets/files/literature/CCCC_LR_2023.pdf)",
                zh: "**詳情請參閱：**[CCCC_LR_2023.pdf](https://tocfl.edu.tw/assets/files/literature/CCCC_LR_2023.pdf)",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "**2) Test of Chinese as a Foreign Language (TOCFL)** — for Class T8 and all AC classes",
              zh: "**2）華語文能力測驗 TOCFL** — 適用 T8 及所有 AC 班級",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Fee:** $40 (Traditional or Simplified version)",
                zh: "**報名費：**$40（正體或簡體字版本）",
              },
              {
                en: "**Registration form:** [forms.gle/M5Ak4oi9ZXvPaW3S9](https://forms.gle/M5Ak4oi9ZXvPaW3S9)",
                zh: "**報名表：**[forms.gle/M5Ak4oi9ZXvPaW3S9](https://forms.gle/M5Ak4oi9ZXvPaW3S9)",
              },
              {
                en: "**More info:** [Information of TOCFL Listening & Reading (PDF)](https://www.roc-taiwan.org/uploads/sites/160/2016/01/Information-of-TOCFL-Listening-Reading.pdf)",
                zh: "**詳情請參閱：**[TOCFL 聽力與閱讀測驗說明 (PDF)](https://www.roc-taiwan.org/uploads/sites/160/2016/01/Information-of-TOCFL-Listening-Reading.pdf)",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "For questions about the tests, please contact Rose ([culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)), or come by the FCS Office (classroom #229) Saturdays 11 AM – 1 PM.",
              zh: "如有任何疑問，請聯繫 Rose（[culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)），或於週六上午11點至下午1點親臨FCS辦公室（229教室）洽詢。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "AAEOY (Asian American Engineer of the Year) Award & Conference",
              zh: "美國亞裔工程師獎年會",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-18-aaeoy.jpg",
            alt: {
              en: "Flyer for the 2025–2026 AAEOY Award & Conference, an afternoon of AI talks and a panel discussion.",
              zh: "2025–2026 美國亞裔工程師獎年會宣傳單，內容包含 AI 主題講座與座談會。",
            },
            caption: {
              en: "Saturday, September 19, 2026, 1:00–4:00 PM, Santa Clara Convention Center. Free Education Track AI talks plus a raffle, open to high schoolers, college students, and professionals.",
              zh: "2026年9月19日（週六）下午1:00至4:00，於 Santa Clara Convention Center 舉行。免費 Education Track AI 主題講座及抽獎活動，適合高中生、大學生及各行業人士參加。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Is this Saturday, 9/19, 1:00–4:00 PM at the Santa Clara Convention Center. A free afternoon of AI talks (Education Track and Technology Track) plus a raffle, open to high schoolers, college students, and professionals. [Free registration](https://aaeoy2026.eventbrite.com).",
              zh: "將於本週六（9/19）下午1:00–4:00 在 Santa Clara Convention Center 舉行，提供免費的 AI 主題講座（Education Track 及 Technology Track）及抽獎活動，適合高中生、大學生及各行業人士參加。[免費報名](https://aaeoy2026.eventbrite.com)。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Double Ten National Day T-Shirt Design Contest",
              zh: "雙十國慶「創意文創T-shirt」設計大賽",
            },
          },
          {
            // Visually identical to the 9/11 issue's flyer (verified by
            // side-by-side comparison; the hash differs because the image
            // was re-encoded again on the way through this week's email) —
            // reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-09-11-tshirt-contest.jpg",
            alt: {
              en: "Flyer for the Double Ten National Day T-shirt design contest, with a QR code to register.",
              zh: "雙十國慶「創意文創T-shirt」設計大賽宣傳單，並附報名 QR code。",
            },
            caption: {
              en: "Theme: \"My National Day, My Style.\" Age groups: 5–8, 9–12, 13+. Designs must include at least one of: National Day, culture, or creativity. Deadline: October 3, 2026. Prizes: 1st $150, 2nd $80, 3rd $50, honorable mention $20.",
              zh: "比賽主題：「我的國慶，我的風格」。年齡分組：5–8歲、9–12歲、13歲以上。設計須包含國慶、文化、創意元素至少一項。截止日期：2026年10月3日。獎金：特優 $150、優選 $80、佳作 $50、入選 $20。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Hosted by the Association of Northern California Chinese Schools and co-sponsored by the San Jose International Jaycees, this contest invites students to design their own Double Ten National Day T-shirt!",
              zh: "北加州中文學校聯合會主辦、聖荷西國際傑人會協辦，歡迎同學們發揮創意，設計專屬雙十國慶T-shirt！",
            },
          },
          {
            block: "list",
            items: [
              { en: "Early/Lower Elementary (ages 5–8)", zh: "幼兒／低年級組（5–8歲）" },
              { en: "Upper Elementary/Middle (ages 9–12)", zh: "中高年級組（9–12歲）" },
              { en: "Teen (ages 13+)", zh: "青少年組（13歲以上）" },
            ],
          },
          {
            block: "prose",
            text: {
              en: "For full details and registration, scan the QR code on the flyer or visit [this link](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view).",
              zh: "詳情與報名請掃描海報上的 QR code，或參考[這個連結](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view)。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "SF Sun Yat-Sen Memorial Hall Essay Contest",
              zh: "金山國父紀念館徵文比賽",
            },
          },
          {
            // Byte-identical to the 9/04 issue's graphic (verified by hash) —
            // reused rather than duplicated. No restated text again this
            // week, so the caption is carried forward as-is.
            block: "image",
            src: "/images/news/enews-2026-09-04-essay-contest.jpg",
            alt: {
              en: "Flyer for the Dr. Sun Yat-Sen Memorial Hall of SF's essay contest for Chinese school students.",
              zh: "金山國父紀念館徵文比賽宣傳單，徵求曾就讀中文學校的青少年學生投稿。",
            },
            caption: {
              en: "Open to students ages 12–22 who have attended a Chinese school. Write 800–1200 characters in Chinese (handwritten or typed; no AI-generated writing) on one of two topics about Dr. Sun Yat-sen. Submit by email to sskidspreschool@yahoo.com by **October 15, 2026**; winners are announced October 25. Prizes: 1st $500, 2nd $300, 3rd $200, honorable mention $100 each. Winners must attend the awards ceremony on November 7, 2026 at 11am at the Memorial Hall (838 Stockton St, SF) and give brief remarks. Contact: (510) 449-7375 (Director Yang Kun-shan).",
              zh: "曾就讀中文學校、年齡 12–22 歲的青少年學生皆可投稿。以中文書寫（手寫或打字，嚴禁使用 AI 寫作），字數 800 至 1200 字，就孫中山先生相關的兩個題目擇一發揮。請於 **2026 年 10 月 15 日**前 email 至 sskidspreschool@yahoo.com，10 月 25 日公佈得獎名單。獎金：第一名 $500、第二名 $300、第三名 $200，佳作若干名各 $100。得獎人須於 2026 年 11 月 7 日上午 11 點親自出席在金山國父紀念館（838 Stockton St, SF）舉辦的頒獎典禮並簡短致詞。聯絡電話：(510) 449-7375（楊昆山館長）。",
            },
          },
          {
            block: "subhead",
            text: { en: "Volunteer Service Award", zh: "學生志工服務獎" },
          },
          {
            block: "prose",
            text: {
              en: "🔥 The Association of Northern California Chinese Schools (ANCCS) Student Volunteer Service Award is now open for applications! This award recognizes Chinese school students for their community service hours, with Bronze, Silver, and Gold tiers for both Teens and Young Adults.",
              zh: "🔥 北加州中文學校聯合會學生志工服務獎開始報名！本獎項表彰中文學校學生的社區服務時數，Teen 組與 Young Adult 組皆設有銅、銀、金三個獎項。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Teen** (ages 11–15): 🥉 Bronze 50–74 hrs ｜ 🥈 Silver 75–99 hrs ｜ 🥇 Gold 100+ hrs",
                zh: "**Teen**（年齡 11–15 歲）：🥉 銅獎 50–74 小時 ｜ 🥈 銀獎 75–99 小時 ｜ 🥇 金獎 100 小時以上",
              },
              {
                en: "**Young Adult** (16+): 🥉 Bronze 100–174 hrs ｜ 🥈 Silver 175–249 hrs ｜ 🥇 Gold 250+ hrs",
                zh: "**Young Adult**（年齡 16 歲以上）：🥉 銅獎 100–174 小時 ｜ 🥈 銀獎 175–249 小時 ｜ 🥇 金獎 250 小時以上",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Application deadline: **October 1, 2026**. Details at [www.anccs.org](https://www.anccs.org).",
              zh: "申請截止日：**2026 年 10 月 1 日**。詳情請上官網：[www.anccs.org](https://www.anccs.org)。",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the photo in the 8/14 issue (verified by
            // hash), so the committed file is reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // Replicated from the .eml Angela sent via MailKing (2026-09-11, 15:39
    // PDT). Draft token generated with `openssl rand -hex 3`.
    //
    // Six images embedded in the sent HTML (verified by opening each one, not
    // inferred from surrounding markup):
    // - Construction reroute campus map (Week 4 School Update) — new, this
    //   week's entrance closure + new walking route. Committed as
    //   enews-2026-09-11-campus-map.jpg. Kept the sent JPEG as-is:
    //   recompressing at quality 85 came out LARGER (702 KB vs 558 KB), so the
    //   original was kept per "keep the smaller file." (Angela separately sent
    //   an undated, chrome-free version of this same map — whether to swap
    //   the /fire-safety-style bare map in for a FUTURE page is a decision
    //   deferred until after this issue ships; this issue keeps the sent
    //   version with the campus-notice header/legend/reminder intact.)
    // - Dated "Fire Drill 9/12/2026" flyer — committed as
    //   enews-2026-09-11-fire-drill.jpg. Unlike the evergreen /fire-safety
    //   page (PRs #50-52 on main, which intentionally uses an undated map),
    //   the newsletter is itself a dated weekly artifact, so a dated flyer is
    //   the right fit here — confirmed with the principal rather than
    //   assumed. Recompressing at quality 85 came out larger (594 KB vs 469
    //   KB), so the sent JPEG was kept as-is. The flyer's assembly-point facts
    //   (BK -> basketball court, Dance Studio -> courtyard, All Classrooms/
    //   AC-AP -> the marked Evacuation Area) are repeated in the caption, and
    //   the section still links to /fire-safety for the full plan.
    // - TOCFL/CCCC test flyer — new, committed as
    //   enews-2026-09-11-tocfl-cccc.jpg (PNG source recompressed to JPEG
    //   quality 85, 365 KB -> 106 KB, no visible loss). The flyer shows a
    //   SECOND test site (275 6th Ave, SF — TOCFL only) that the sent body
    //   text never mentions; carried into the image caption since that's the
    //   one place a screen reader or an images-blocked inbox would otherwise
    //   miss it entirely.
    // - Double Ten T-shirt design contest flyer — new, committed as
    //   enews-2026-09-11-tshirt-contest.jpg (PNG recompressed to JPEG quality
    //   85, 367 KB -> 113 KB, no visible loss).
    // - SF Sun Yat-Sen Memorial Hall essay contest flyer — byte-identical
    //   (verified by hash) to the 9/04 issue's
    //   enews-2026-09-04-essay-contest.jpg, reused. Carried forward silently
    //   in the sent email (no restated text, same Oct 15 deadline), so this
    //   issue reuses that entry's subhead/caption verbatim.
    // - Classroom Use Guidelines flyer — byte-identical (verified by hash) to
    //   enews-2026-08-21-classroom-use-guidelines.png, reused.
    // - Volunteer-team photo (Join Our Volunteer Team) — byte-identical
    //   (verified by hash) to enews-2026-08-14-volunteer-team.jpg, reused.
    // The masthead logo and the WASC seal are evergreen chrome, not issue
    // content (the WASC line was email.ts boilerplate at the time; since removed).
    // The two gold-sponsor logos are the recurring ones already committed
    // under public/images/sponsors/ — hrefs re-verified against this week's
    // sent HTML (ivymax.com, fremontunitedautoservice.com), unchanged.
    //
    // Fixes made transcribing the copy:
    // - Stripped Google Drive tracking suffixes (`?usp=sharing` /
    //   `?usp=drive_link`) from the calendar and double-your-contribution
    //   links, and changed `http://www.anccs.org` to `https://`.
    // - "Week 4 School Update" (matching the "Week 3 School Update" title
    //   used the last two issues) replaces the sent subject's own heading
    //   ("第四週：防火演習 / Week 4 Update: Fire Drill"), with the construction
    //   reroute and the fire drill as its two subheads — the reroute map was
    //   sent positioned right after the principal's note, ahead of that
    //   heading, so it reads as this week's news roundup rather than only
    //   being about the drill.
    // - Donate & Double Your Contribution copy carried forward verbatim from
    //   the standing evergreen text already in this file (per the skill: this
    //   section is evergreen), rather than the slightly different phrasing
    //   the sent email happened to use this week (「透過…稅務抵減」vs「通過…稅收
    //   優惠」, 傳承 vs 傳遞, etc.) — treated as incidental drift, not intended
    //   copy changes.
    //
    // Evergreen sections carried forward verbatim from the most recent issue:
    // Join Our Volunteer Team, Donate & Double Your Contribution, the sponsor
    // roster.
    date: "2026-09-11",
    label: { en: "September 11, 2026", zh: "2026年9月11日" },
    summary: {
      en: "Two fire drills and a new construction-reroute walking route this Saturday (9/12); TOCFL/CCCC test registration and the Double Ten T-shirt design contest are now open.",
      zh: "本週六（9/12）將舉行兩場消防演習，並因施工啟用新的接送步行路線；華語文能力測驗（TOCFL/CCCC）與雙十國慶 T-shirt 設計大賽同步開放報名。",
    },
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "We hope you all enjoyed a wonderful Labor Day long weekend! This Saturday, September 12th, we'll resume regular classes as usual. We'll also be holding this semester's fire drill (two sessions, at 9:30 AM and 11:30 AM). This is a routine safety exercise; please see the details and map below.",
              zh: "希望大家度過了一個愉快的勞動節長週末！本週六（9/12）我們將照常上課，同時也將舉行本學期的消防演習（分兩場，分別於上午9:30及11:30進行）。這是例行的安全演練，詳細集合地點請參閱下方說明及圖示。",
            },
          },
          {
            block: "prose",
            text: {
              en: "One more update: due to nearby construction, the original walking path's entrance has been sealed off. Please use the new walking route for student drop-off/pick-up; see the updated map below. Thank you for your flexibility!",
              zh: "另外提醒，因鄰近施工，原有行走路線的入口已封閉，家長接送學生請改走新的步行路線，詳見下方最新路線圖。感謝大家的彈性配合！",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 4 School Update", zh: "第四週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Construction: New Walking Route",
              zh: "施工：新行走路線",
            },
          },
          {
            block: "prose",
            text: {
              en: "Because of construction next to campus, the entrance the old walking path used is now sealed off. Please follow the new drop-off/pick-up walking route shown below.",
              zh: "因鄰近校園的施工，原有行走路線的入口已封閉。請家長接送學生時改走下圖標示的新步行路線。",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-11-campus-map.jpg",
            alt: {
              en: "Aerial campus map showing the new parent parking, drop-off, and walking route around the area now closed for construction.",
              zh: "校園空拍地圖，標示新的家長停車、接送與行走路線，並標出目前施工封閉的區域。",
            },
            caption: {
              en: "Park in Visitor Parking, follow the walking route (green) to the Drop Zone, then to Classrooms/Office. Dance Studio students continue to that building directly. The construction/renovation area (red) along the east side of campus is off-limits.",
              zh: "請將車輛停放於家長／訪客停車場，沿行走路線（綠色）步行至下車區，再前往教室區／辦公室。舞蹈教室學生請直接前往舞蹈教室。校園東側施工整修區域（紅色）請勿進入。",
            },
          },
          {
            block: "subhead",
            text: { en: "Fire Drill", zh: "消防演習" },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-11-fire-drill.jpg",
            alt: {
              en: "Flyer for the September 12, 2026 fire drill, marking each area's assembly point on the campus map.",
              zh: "2026年9月12日消防演習宣傳單，於校園地圖上標示各區集合地點。",
            },
            caption: {
              en: "Saturday, September 12 — two drills, at 9:30 AM and 11:30 AM. BK stays at the basketball court; Dance Studio evacuates to the courtyard; all classrooms and AC/AP evacuate to the marked Evacuation Area.",
              zh: "9月12日（週六）— 分兩場，上午9:30及11:30。BK 留在籃球場；舞蹈教室疏散至中庭；所有教室與學分班（AC/AP）疏散至標示的疏散區域。",
            },
          },
          {
            block: "prose",
            text: {
              en: "When you hear the alarm, evacuate calmly and quickly; once at the meeting point, check in with your teacher for attendance; stay with your class and don't return to the building until told it's safe. This is a routine safety exercise, so there's no need for concern.",
              zh: "聽到警報時請保持鎮定、迅速離開建築物；抵達集合點後請向老師報到清點人數；在獲得安全通知前請勿返回教室，並全程與班上同學保持在一起。這是例行安全演習，請勿驚慌。",
            },
          },
          {
            block: "prose",
            text: {
              en: "See the [Fire Safety & Evacuation Plan page](/fire-safety) for the full plan and standards.",
              zh: "完整的疏散計畫與標準，請見[消防安全與疏散計畫頁面](/fire-safety)。",
            },
          },
        ],
        links: [
          {
            label: {
              en: "Fire Safety & Evacuation Plan",
              zh: "消防安全與疏散計畫",
            },
            href: "/fire-safety",
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**9/12/2026** — Fire Drill",
                zh: "**9/12/2026** — 消防演習",
              },
              {
                en: "**9/26/2026** — Picture Day",
                zh: "**9/26/2026** — 拍照日",
              },
              {
                en: "**10/3/2026** — Midterm Exam",
                zh: "**10/3/2026** — 期中考試",
              },
              {
                en: "**10/10/2026** — Street Food Festival; Academic Contest sign-up starts",
                zh: "**10/10/2026** — 街頭美食園遊會、學術競賽報名開始",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        blocks: [
          {
            // Byte-identical to the 8/21 issue's regenerated graphic
            // (verified by hash) — reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
            alt: {
              en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
              zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
            },
            caption: {
              en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
              zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Addendum: Before/After Photos",
              zh: "教室使用規則補充：上課前後照片留存",
            },
          },
          {
            block: "prose",
            text: {
              en: "Fremont Chinese School rents classroom space from Irvington High School, and maintaining a good relationship with them depends on leaving each room exactly as we found it.",
              zh: "費利蒙中文學校承租 Irvington High School 的教室上課，維持良好的合作關係、確實將教室恢復原狀非常重要。",
            },
          },
          {
            block: "prose",
            text: {
              en: "We've set up a shared photo album for every classroom to help document room conditions before and after each class. If you're the room parent responsible for photos and haven't received your classroom's album link yet, please check with your child's teacher. Thank you for your help!",
              zh: "我們已為每間教室建立共用相簿，方便記錄上課前後的教室狀況。班親會／愛心家長若尚未收到教室相簿連結，請向班導師詢問，並於上課前後協助拍照上傳。謝謝大家的配合！",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "2026 TOCFL & CCCC Test Registration",
              zh: "2026 華語文能力測驗（TOCFL）暨兒童華語文能力測驗（CCCC）報名",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-11-tocfl-cccc.jpg",
            alt: {
              en: "Flyer for the 2026 Bay Area TOCFL and CCCC Chinese proficiency tests, with dates, fees, and contact info.",
              zh: "2026年度舊金山灣區華語文能力測驗宣傳單，列出測驗日期、費用與聯絡方式。",
            },
            caption: {
              en: "Test date: November 8, 2026, 11 AM–1 PM, at two sites — the Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas (TOCFL and CCCC), and the North California Chinese Culture and Learning Center, 275 6th Ave., San Francisco (TOCFL only). Registration deadline: October 1, 2026; results in mid-January 2027. Fees: CCCC $30, TOCFL $40.",
              zh: "測驗日期：2026年11月8日，上午11點至下午1點，共兩處考場——金山灣區僑教服務中心（100 S. Milpitas Blvd., Milpitas，可測 TOCFL 與 CCCC）及北加州中華文化學習中心（275 6th Avenue, San Francisco，僅測 TOCFL）。報名截止日期：2026年10月1日；成績公佈日期：2027年1月中旬。報名費：CCCC $30、TOCFL $40。",
            },
          },
          {
            block: "prose",
            text: {
              en: "The Association of Northern California Chinese Schools (ANCCS) and the Taipei Economic and Cultural Office in San Francisco (TECO in SF) are co-hosting the 2026 Test of Chinese as a Foreign Language (TOCFL) and Children's Chinese Competency Certification (CCCC). Students are encouraged to sign up and get a sense of their Chinese proficiency and learning progress. The school is coordinating registration for all participating students — please register promptly if you're interested. [More info](https://drive.google.com/file/d/1C68SpNiEUSWaZzGZAkos4jVaRlxYwIIg/view).",
              zh: "北加州中文學校聯合會與駐舊金山台北文化辦事處，即將共同辦理2026年度「華語文能力測驗」（TOCFL）及「兒童華語文能力測驗」（CCCC），鼓勵各位學生踴躍報名參加，藉此瞭解自己的中文程度及學習成果。目前由校方統一辦理報名，欲報考的學生請從速報名。[詳情請參閱](https://drive.google.com/file/d/1C68SpNiEUSWaZzGZAkos4jVaRlxYwIIg/view)。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Date:** November 8, 2026",
                zh: "**測驗日期：**2026年11月8日",
              },
              {
                en: "**Test Time:** 11:00 AM (TOCFL: 2 hours; CCCC: 1 hour)",
                zh: "**測驗時間：**上午11點（華測 TOCFL：2小時；兒測 CCCC：1小時）",
              },
              {
                en: "**Test Site:** Bay Area Overseas Chinese Culture and Education Service Center, 100 S. Milpitas Blvd., Milpitas, CA 95035",
                zh: "**測驗地點：**灣區華僑文教中心，100 S. Milpitas Blvd., Milpitas, CA 95035",
              },
              {
                en: "**FCS Registration Deadline:** September 30, 2026",
                zh: "**本校報名截止日期：**2026年9月30日",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "**1) Children's Chinese Competency Certification (CCCC)** — for Classes T3–T8, C3–C8",
              zh: "**1）兒童華語文能力測驗 CCCC** — 適用 T3–T8、C3–C8 班級",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Fee:** $30 (Traditional or Simplified version)",
                zh: "**報名費：**$30（正體或簡體字版本）",
              },
              {
                en: "**Registration form:** [forms.gle/W8msEjLzsVfWqYHY8](https://forms.gle/W8msEjLzsVfWqYHY8)",
                zh: "**報名表：**[forms.gle/W8msEjLzsVfWqYHY8](https://forms.gle/W8msEjLzsVfWqYHY8)",
              },
              {
                en: "**More info:** [CCCC_LR_2023.pdf](https://tocfl.edu.tw/assets/files/literature/CCCC_LR_2023.pdf)",
                zh: "**詳情請參閱：**[CCCC_LR_2023.pdf](https://tocfl.edu.tw/assets/files/literature/CCCC_LR_2023.pdf)",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "**2) Test of Chinese as a Foreign Language (TOCFL)** — for Class T8 and all AC classes",
              zh: "**2）華語文能力測驗 TOCFL** — 適用 T8 及所有 AC 班級",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Test Fee:** $40 (Traditional or Simplified version)",
                zh: "**報名費：**$40（正體或簡體字版本）",
              },
              {
                en: "**Registration form:** [forms.gle/M5Ak4oi9ZXvPaW3S9](https://forms.gle/M5Ak4oi9ZXvPaW3S9)",
                zh: "**報名表：**[forms.gle/M5Ak4oi9ZXvPaW3S9](https://forms.gle/M5Ak4oi9ZXvPaW3S9)",
              },
              {
                en: "**More info:** [Information of TOCFL Listening & Reading (PDF)](https://www.roc-taiwan.org/uploads/sites/160/2016/01/Information-of-TOCFL-Listening-Reading.pdf)",
                zh: "**詳情請參閱：**[TOCFL 聽力與閱讀測驗說明 (PDF)](https://www.roc-taiwan.org/uploads/sites/160/2016/01/Information-of-TOCFL-Listening-Reading.pdf)",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "For questions about the tests, please contact Rose ([culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)), or come by the FCS Office (classroom #229) Saturdays 11 AM – 1 PM.",
              zh: "如有任何疑問，請聯繫 Rose（[culture-contest@fremontchineseschool.org](mailto:culture-contest@fremontchineseschool.org)），或於週六上午11點至下午1點親臨FCS辦公室（229教室）洽詢。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Double Ten National Day T-Shirt Design Contest",
              zh: "雙十國慶「創意文創T-shirt」設計大賽",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-11-tshirt-contest.jpg",
            alt: {
              en: "Flyer for the Double Ten National Day T-shirt design contest, with a QR code to register.",
              zh: "雙十國慶「創意文創T-shirt」設計大賽宣傳單，並附報名 QR code。",
            },
            caption: {
              en: "Theme: \"My National Day, My Style.\" Age groups: 5–8, 9–12, 13+. Designs must include at least one of: National Day, culture, or creativity. Deadline: October 3, 2026. Prizes: 1st $150, 2nd $80, 3rd $50, honorable mention $20.",
              zh: "比賽主題：「我的國慶，我的風格」。年齡分組：5–8歲、9–12歲、13歲以上。設計須包含國慶、文化、創意元素至少一項。截止日期：2026年10月3日。獎金：特優 $150、優選 $80、佳作 $50、入選 $20。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Hosted by the Association of Northern California Chinese Schools and co-sponsored by the San Jose International Jaycees, this contest invites students to design their own Double Ten National Day T-shirt!",
              zh: "北加州中文學校聯合會主辦、聖荷西國際傑人會協辦，歡迎同學們發揮創意，設計專屬雙十國慶T-shirt！",
            },
          },
          {
            block: "list",
            items: [
              { en: "Early/Lower Elementary (ages 5–8)", zh: "幼兒／低年級組（5–8歲）" },
              { en: "Upper Elementary/Middle (ages 9–12)", zh: "中高年級組（9–12歲）" },
              { en: "Teen (ages 13+)", zh: "青少年組（13歲以上）" },
            ],
          },
          {
            block: "prose",
            text: {
              en: "For full details and registration, scan the QR code on the flyer or visit [this link](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view).",
              zh: "詳情與報名請掃描海報上的 QR code，或參考[這個連結](https://drive.google.com/file/d/1LgfldFTDf_ChYeQxIXdbFfuS1RHwkMN0/view)。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "SF Sun Yat-Sen Memorial Hall Essay Contest",
              zh: "金山國父紀念館徵文比賽",
            },
          },
          {
            // Byte-identical to the 9/04 issue's graphic (verified by hash) —
            // reused rather than duplicated. No restated text this week, so
            // the caption is carried forward as-is.
            block: "image",
            src: "/images/news/enews-2026-09-04-essay-contest.jpg",
            alt: {
              en: "Flyer for the Dr. Sun Yat-Sen Memorial Hall of SF's essay contest for Chinese school students.",
              zh: "金山國父紀念館徵文比賽宣傳單，徵求曾就讀中文學校的青少年學生投稿。",
            },
            caption: {
              en: "Open to students ages 12–22 who have attended a Chinese school. Write 800–1200 characters in Chinese (handwritten or typed; no AI-generated writing) on one of two topics about Dr. Sun Yat-sen. Submit by email to sskidspreschool@yahoo.com by **October 15, 2026**; winners are announced October 25. Prizes: 1st $500, 2nd $300, 3rd $200, honorable mention $100 each. Winners must attend the awards ceremony on November 7, 2026 at 11am at the Memorial Hall (838 Stockton St, SF) and give brief remarks. Contact: (510) 449-7375 (Director Yang Kun-shan).",
              zh: "曾就讀中文學校、年齡 12–22 歲的青少年學生皆可投稿。以中文書寫（手寫或打字，嚴禁使用 AI 寫作），字數 800 至 1200 字，就孫中山先生相關的兩個題目擇一發揮。請於 **2026 年 10 月 15 日**前 email 至 sskidspreschool@yahoo.com，10 月 25 日公佈得獎名單。獎金：第一名 $500、第二名 $300、第三名 $200，佳作若干名各 $100。得獎人須於 2026 年 11 月 7 日上午 11 點親自出席在金山國父紀念館（838 Stockton St, SF）舉辦的頒獎典禮並簡短致詞。聯絡電話：(510) 449-7375（楊昆山館長）。",
            },
          },
          {
            block: "subhead",
            text: { en: "Volunteer Service Award", zh: "學生志工服務獎" },
          },
          {
            block: "prose",
            text: {
              en: "🔥 The Association of Northern California Chinese Schools (ANCCS) Student Volunteer Service Award is now open for applications! This award recognizes Chinese school students for their community service hours, with Bronze, Silver, and Gold tiers for both Teens and Young Adults.",
              zh: "🔥 北加州中文學校聯合會學生志工服務獎開始報名！本獎項表彰中文學校學生的社區服務時數，Teen 組與 Young Adult 組皆設有銅、銀、金三個獎項。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Teen** (ages 11–15): 🥉 Bronze 50–74 hrs ｜ 🥈 Silver 75–99 hrs ｜ 🥇 Gold 100+ hrs",
                zh: "**Teen**（年齡 11–15 歲）：🥉 銅獎 50–74 小時 ｜ 🥈 銀獎 75–99 小時 ｜ 🥇 金獎 100 小時以上",
              },
              {
                en: "**Young Adult** (16+): 🥉 Bronze 100–174 hrs ｜ 🥈 Silver 175–249 hrs ｜ 🥇 Gold 250+ hrs",
                zh: "**Young Adult**（年齡 16 歲以上）：🥉 銅獎 100–174 小時 ｜ 🥈 銀獎 175–249 小時 ｜ 🥇 金獎 250 小時以上",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Application deadline: **October 1, 2026**. Details at [www.anccs.org](https://www.anccs.org).",
              zh: "申請截止日：**2026 年 10 月 1 日**。詳情請上官網：[www.anccs.org](https://www.anccs.org)。",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the photo in the 8/14 issue (verified by
            // hash), so the committed file is reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // Replicated from the .eml Angela sent via MailKing (2026-09-04, 10:00
    // PDT). Four images embedded in the sent HTML (verified by opening each
    // one, not inferred from surrounding markup):
    // - Taiwan-delegation group photo (Week 3 School Update) — new, committed
    //   as enews-2026-09-04-taiwan-visitors.jpg (PNG source recompressed to
    //   JPEG, no visible quality loss).
    // - Classroom Use Guidelines flyer — byte-identical (verified by hash) to
    //   the 8/21 issue's enews-2026-08-21-classroom-use-guidelines.png, reused
    //   rather than duplicated.
    // - SF Sun Yat-Sen Memorial Hall essay-contest flyer (General
    //   Announcements) — new, committed as enews-2026-09-04-essay-contest.jpg
    //   (kept the sent JPEG as-is; re-encoding at quality 85 came out larger).
    //   No plain-text description existed for this one since it's graphic
    //   only, so the caption is a full transcription/translation of the
    //   flyer's rules — confirm the romanization of the contact's name
    //   (楊昆山 → "Yang Kun-shan") and the facts against the source graphic.
    // - Volunteer-team photo (Join Our Volunteer Team) — byte-identical
    //   (verified by hash) to the 8/14 issue's
    //   enews-2026-08-14-volunteer-team.jpg, reused.
    // The two gold-sponsor logos are the recurring ones already committed
    // under public/images/sponsors/.
    //
    // Two fixes made transcribing the copy:
    // - The Taiwan-visitor paragraph called Professor Cheng Zi-yu "herself" in
    //   one sentence and "He" in the next. Confirmed with the principal that
    //   she is female, so both sentences now use "she/her".
    // - Stripped Google Drive tracking suffixes (`?usp=sharing` /
    //   `?usp=drive_link`) from the calendar, volunteer-positions, and
    //   double-your-contribution links, and used the site-relative `/teachers`
    //   path instead of the absolute URL in the sent email — consistent with
    //   how internal links are written elsewhere in this file.
    //
    // Evergreen sections (Meet Our Teachers, the Volunteer Service Award
    // details, Join Our Volunteer Team copy, Donate & Double Your
    // Contribution, the sponsor roster) are carried forward verbatim from the
    // 2026-08-28 issue rather than re-derived, since the sent copy for those
    // matches word for word.
    date: "2026-09-04",
    label: { en: "September 4, 2026", zh: "2026年9月4日" },
    summary: {
      en: "Labor Day (9/5): no school. A visiting professor and 15 teacher-trainees from Taiwan sit in on classes, and both the Sun Yat-Sen Memorial essay contest and the ANCCS Volunteer Service Award open for applications.",
      zh: "9/5（週六）勞動節停課一天。國立臺灣體育運動大學教授與15位師資培訓生蒞校交流，金山國父紀念館徵文比賽與北加州中文學校聯合會學生志工服務獎同步開放申請。",
    },
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "Just a quick note to remind everyone that there is no school this Saturday, September 5th, for the Labor Day long weekend. Wishing you all a restful and enjoyable weekend with family! We'll see everyone back at school on Saturday, September 12th.",
              zh: "提醒大家，本週六（9/5）適逢勞動節長週末，學校停課一天。祝大家有個輕鬆愉快的長週末，多陪伴家人、好好休息！我們將於 9/12（週六）恢復正常上課，屆時再與大家見面！",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 3 School Update", zh: "第三週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: { en: "Visitors from Taiwan", zh: "台灣貴賓蒞校交流" },
          },
          {
            block: "prose",
            text: {
              en: "Last week, Fremont Chinese School was honored to welcome a special group of visitors! Professor Cheng Zi-yu from National Taiwan Sport University — a skilled diabolo performer in her own right — visited our Yo-Yo (Diabolo) class, delighting both teachers and students. She was joined by 15 teacher-trainees from universities across Taiwan, who sat in on our bilingual and credit classes to observe and exchange ideas. [See more photos here](https://photos.app.goo.gl/WiHGnaTysBoSGnqv5).",
              zh: "上週，費利蒙中文學校很榮幸地迎來一群特別的訪客！來自國立臺灣體育運動大學的鄭子翊教授親臨本校扯鈴班觀摩指導 — 鄭教授本身就是扯鈴高手，讓師生們驚喜連連。隨行的還有 15 位來自臺灣各大專院校的師資培訓生，一同走進雙語班與學分班進行交流觀摩。歡迎大家[點此欣賞更多照片](https://photos.app.goo.gl/WiHGnaTysBoSGnqv5)！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-04-taiwan-visitors.jpg",
            alt: {
              en: "FCS students, teachers, and the visiting Taiwan delegation posing together outdoors with a Fremont Chinese School banner and diabolos.",
              zh: "費利蒙中文學校師生與來訪的臺灣師培團在校園戶外合影，手持校旗並展示扯鈴。",
            },
            caption: {
              en: "FCS students and teachers with visiting Professor Cheng Zi-yu and 15 teacher-trainees from universities across Taiwan.",
              zh: "費利蒙中文學校師生與來訪的鄭子翊教授及 15 位來自臺灣各大專院校的師資培訓生合影。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**9/05/2026** — No school, Labor Day long weekend",
                zh: "**9/05/2026** — 停課，勞動節長週末",
              },
              {
                en: "**9/12/2026** — Fire Drill",
                zh: "**9/12/2026** — 消防演習",
              },
              {
                en: "**9/26/2026** — Picture Day",
                zh: "**9/26/2026** — 拍照日",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        blocks: [
          {
            // Byte-identical to the 8/21 issue's regenerated graphic
            // (verified by hash) — reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
            alt: {
              en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
              zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
            },
            caption: {
              en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
              zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "Addendum: Before/After Photos",
              zh: "教室使用規則補充：上課前後照片留存",
            },
          },
          {
            block: "prose",
            text: {
              en: "Fremont Chinese School rents classroom space from Irvington High School, and maintaining a good relationship with them depends on leaving each room exactly as we found it.",
              zh: "費利蒙中文學校承租 Irvington High School 的教室上課，維持良好的合作關係、確實將教室恢復原狀非常重要。",
            },
          },
          {
            block: "prose",
            text: {
              en: "We've set up a shared photo album for every classroom to help document room conditions before and after each class. If you're the room parent responsible for photos and haven't received your classroom's album link yet, please check with your child's teacher. Thank you for your help!",
              zh: "我們已為每間教室建立共用相簿，方便記錄上課前後的教室狀況。班親會／愛心家長若尚未收到教室相簿連結，請向班導師詢問，並於上課前後協助拍照上傳。謝謝大家的配合！",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "SF Sun Yat-Sen Memorial Hall Essay Contest",
              zh: "金山國父紀念館徵文比賽",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-09-04-essay-contest.jpg",
            alt: {
              en: "Flyer for the Dr. Sun Yat-Sen Memorial Hall of SF's essay contest for Chinese school students.",
              zh: "金山國父紀念館徵文比賽宣傳單，徵求曾就讀中文學校的青少年學生投稿。",
            },
            caption: {
              en: "Open to students ages 12–22 who have attended a Chinese school. Write 800–1200 characters in Chinese (handwritten or typed; no AI-generated writing) on one of two topics about Dr. Sun Yat-sen. Submit by email to sskidspreschool@yahoo.com by **October 15, 2026**; winners are announced October 25. Prizes: 1st $500, 2nd $300, 3rd $200, honorable mention $100 each. Winners must attend the awards ceremony on November 7, 2026 at 11am at the Memorial Hall (838 Stockton St, SF) and give brief remarks. Contact: (510) 449-7375 (Director Yang Kun-shan).",
              zh: "曾就讀中文學校、年齡 12–22 歲的青少年學生皆可投稿。以中文書寫（手寫或打字，嚴禁使用 AI 寫作），字數 800 至 1200 字，就孫中山先生相關的兩個題目擇一發揮。請於 **2026 年 10 月 15 日**前 email 至 sskidspreschool@yahoo.com，10 月 25 日公佈得獎名單。獎金：第一名 $500、第二名 $300、第三名 $200，佳作若干名各 $100。得獎人須於 2026 年 11 月 7 日上午 11 點親自出席在金山國父紀念館（838 Stockton St, SF）舉辦的頒獎典禮並簡短致詞。聯絡電話：(510) 449-7375（楊昆山館長）。",
            },
          },
          {
            block: "subhead",
            text: { en: "Volunteer Service Award", zh: "學生志工服務獎" },
          },
          {
            block: "prose",
            text: {
              en: "🔥 The Association of Northern California Chinese Schools (ANCCS) Student Volunteer Service Award is now open for applications! This award recognizes Chinese school students for their community service hours, with Bronze, Silver, and Gold tiers for both Teens and Young Adults.",
              zh: "🔥 北加州中文學校聯合會學生志工服務獎開始報名！本獎項表彰中文學校學生的社區服務時數，Teen 組與 Young Adult 組皆設有銅、銀、金三個獎項。",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Teen** (ages 11–15): 🥉 Bronze 50–74 hrs ｜ 🥈 Silver 75–99 hrs ｜ 🥇 Gold 100+ hrs",
                zh: "**Teen**（年齡 11–15 歲）：🥉 銅獎 50–74 小時 ｜ 🥈 銀獎 75–99 小時 ｜ 🥇 金獎 100 小時以上",
              },
              {
                en: "**Young Adult** (16+): 🥉 Bronze 100–174 hrs ｜ 🥈 Silver 175–249 hrs ｜ 🥇 Gold 250+ hrs",
                zh: "**Young Adult**（年齡 16 歲以上）：🥉 銅獎 100–174 小時 ｜ 🥈 銀獎 175–249 小時 ｜ 🥇 金獎 250 小時以上",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Application deadline: **October 1, 2026**. Details at [www.anccs.org](https://www.anccs.org).",
              zh: "申請截止日：**2026 年 10 月 1 日**。詳情請上官網：[www.anccs.org](https://www.anccs.org)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Meet Our Teachers", zh: "認識我們的老師" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "Want to learn more about the teachers working with your child? Visit our [Teacher Bios page](/teachers) for background on each teacher, along with their contact info — so you can reach out directly with any questions.",
              zh: "想更了解陪伴孩子學習的老師們嗎？歡迎造訪我們的[教師介紹頁面](/teachers)，除了每位老師的簡介與教學背景，也附上聯絡方式，讓您有任何問題都能直接與老師聯繫！",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the photo in the 8/14 issue (verified by
            // hash), so the committed file is reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // Week 3 of the 2026-27 school year. Replicated from the .eml Angela
    // actually sent via the legacy MailKing flow (2026-08-28 13:00 ET) — NOT
    // built from her abandoned in-repo draft (see the `def1ea` entry below,
    // kept as-is for in-person troubleshooting). The sent email has strictly
    // more content than that draft: Parking Reminder, the ANCCS Volunteer
    // Service Award, and Meet Our Teachers are all present here but were
    // missing from `def1ea`.
    //
    // Both gaps `def1ea` was staged with are resolved as of this draft:
    // - Yo-Yo photo: the sent email includes one (iPhone photo, EXIF/GPS
    //   stripped before committing). Event details (Kids Fun Festival,
    //   Cupertino Memorial Park Amphitheater, Global Traditions & Finale
    //   segment) came from the email body text.
    // - Class Schedule PDF / student-resources preview images: already
    //   regenerated on disk (dated 8/24/2026, C2/C5 correctly in room 221)
    //   before this draft was written — confirmed by reading the PDF and the
    //   committed preview PNGs directly, not just trusting the claim.
    //
    // Classroom-change wording keeps the site's established teacher-name
    // English spellings (Ms. Wun, Ms. Lau — matching the class schedule and
    // teachers page) rather than the ad hoc pinyin romanization the sent
    // email used ("Wen Shuling", "Guan Xiuling") for the same two teachers.
    //
    // Reused byte-identical (verified by hash) from earlier issues rather
    // than re-added: the volunteer team photo and the Classroom Use flyer
    // (both from 8/14 and 8/21 respectively). The campus map and the
    // Volunteer TA flyer are the same graphics too — pixel-diffed near-zero
    // against the committed files, differing only in this week's export
    // compression — so those paths were reused as well instead of adding
    // near-duplicate files.
    date: "2026-08-28",
    label: { en: "August 28, 2026", zh: "2026年8月28日" },
    summary: {
      en: "Week 3: one classroom moves to Room 221, a parking reminder, our Chinese Yo-Yo team's festival debut, and the ANCCS Volunteer Service Award opens for applications.",
      zh: "第三週：C2、C5 班教室改至 221 教室、停車溫馨提醒、扯鈴隊校外演出花絮，以及北加州中文學校聯合會學生志工服務獎開始報名。",
    },
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "It's wonderful to see our school year settling into a rhythm — that busy, cheerful hum on campus every Saturday is one of my favorite things. Thank you for your continued patience as a few details keep coming into focus: some classroom assignments are still in motion, and we'll keep you posted as these settle.",
              zh: "很高興看到新學期逐漸步上軌道，每週六校園裡那股熱鬧又充滿活力的氣氛，一直是我最喜歡的時刻之一。也謝謝大家持續的耐心與體諒：目前仍有部分教室安排持續微調中，相關安排確定後會再與大家更新。",
            },
          },
          {
            block: "prose",
            text: {
              en: "I'm also delighted to share that more parents have stepped forward to join our staff this year — it's wonderful to see so many familiar and new faces pitching in around campus. Thank you for bringing such great energy to FCS!",
              zh: "另外也很開心與大家分享，今年有更多家長加入我們的教職員行列！看到這麼多熟悉與新加入的面孔一起在校園裡忙碌付出，真的很感動，謝謝大家為費利蒙中文學校注入滿滿的活力！",
            },
          },
          {
            block: "prose",
            text: {
              en: "Thank you again for your continued support — here's to a great year ahead!",
              zh: "再次感謝大家一路以來的支持，期待與大家共度精彩的新學期！",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 3 School Update", zh: "第三週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: { en: "Classroom Change", zh: "教室異動" },
          },
          {
            block: "prose",
            text: {
              en: "One classroom change this week:",
              zh: "本週僅有一項教室異動：",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**C2** (Ms. Wun) and **C5** (Ms. Lau) move from room 218 to **room 221**.",
                zh: "**C2 班**（溫淑齡老師）與 **C5 班**（關秀鈴老師）由 218 教室改至 **221 教室**上課。",
              },
            ],
          },
          {
            block: "subhead",
            text: { en: "Parking Reminder", zh: "停車溫馨提醒" },
          },
          {
            block: "prose",
            text: {
              en: "Friendly reminder that staff and teachers will need to display a parking placard, and the school will check periodically — please help by avoiding the staff/teacher parking areas.",
              zh: "也藉這個機會提醒大家：教職員停車需出示停車證，校方將不定期查核，請家長協助避免停放於教師/員工專用車格。",
            },
          },
          {
            block: "prose",
            text: {
              en: "If you're dropping off, picking up, or need to park to come onto campus, please use the Visitor Parking lot (on the Greenpark Dr side, per the campus map). Thanks for helping keep parking running smoothly!",
              zh: "接送或需下車進入校園時，請將車輛停放於家長/訪客停車場（Greenpark Dr 側，如校園地圖所示）。謝謝大家的配合，讓校園停車動線更加順暢！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-08-14-campus-map.jpg",
            alt: {
              en: "Campus map marking visitor and staff parking, the blue drop-off route along Greenpark Drive, the green walking route, the new classrooms, and the wing closed for renovation.",
              zh: "校園地圖，標示家長／訪客與教職員停車場、沿 Greenpark Drive 的藍色接送路線、綠色行走路線、新教室位置，以及施工期間停用的舊教室區。",
            },
          },
        ],
        links: [
          {
            label: {
              en: "2026–2027 Class Schedule (PDF, updated 8/24)",
              zh: "2026–2027 學年度班級時間表（PDF，8/24 更新）",
            },
            href: "/FCS_2026-2027_Class_Schedule.pdf",
          },
          {
            label: {
              en: "Classes, teachers & classrooms",
              zh: "班級、教師與教室一覽",
            },
            href: "/student-resources",
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**9/05/2026** — No school, Labor Day long weekend",
                zh: "**9/05/2026** — 停課，勞動節長週末",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: {
              en: "Chinese Yo-Yo (Diabolo) Team Performance Highlight",
              zh: "扯鈴隊演出花絮",
            },
          },
          {
            block: "prose",
            text: {
              en: "Last Saturday, our Chinese Yo-Yo (Diabolo) team performed at the 2026 Kids Fun Festival at Cupertino Memorial Park Amphitheater, taking the stage during the afternoon's Global Traditions & Finale lineup. Our students did a fantastic job representing FCS, thank you to everyone who came out to cheer them on! Kids interested in giving it a try are still welcome to join us for a trial Yo-Yo class.",
              zh: "上週六，本校扯鈴隊受邀於 Cupertino Memorial Park 圓形劇場舉行的「2026 Kids Fun Festival」演出，在下午壓軸的「Global Traditions & Finale」環節登場。孩子們的精彩演出為費利蒙中文學校爭光，謝謝所有到場為孩子們加油打氣的家長與朋友！也歡迎對扯鈴有興趣的小朋友隨時加入試上扯鈴課！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-08-28-yoyo-performance.jpg",
            alt: {
              en: "FCS students performing with diabolos on an outdoor festival stage.",
              zh: "費利蒙中文學校學生在戶外節慶舞台上表演扯鈴。",
            },
            caption: {
              en: "Saturday, August 22, 2026 — Kids Fun Festival, Cupertino Memorial Park Amphitheater, Global Traditions & Finale segment.",
              zh: "2026年8月22日（週六）— Kids Fun Festival，Cupertino Memorial Park 圓形劇場，「Global Traditions & Finale」環節。",
            },
          },
          {
            block: "subhead",
            text: { en: "Volunteer Service Award", zh: "學生志工服務獎" },
          },
          {
            block: "prose",
            text: {
              en: "🔥 The Association of Northern California Chinese Schools (ANCCS) Student Volunteer Service Award is now open for applications. It recognises Chinese school students for their community service hours:",
              zh: "🔥 北加州中文學校聯合會學生志工服務獎開始報名！本獎項表彰中文學校學生的社區服務時數：",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Teen** (ages 11–15): 🥉 Bronze 50–74 hrs ｜ 🥈 Silver 75–99 hrs ｜ 🥇 Gold 100+ hrs",
                zh: "**Teen**（年齡 11–15 歲）：🥉 銅獎 50–74 小時 ｜ 🥈 銀獎 75–99 小時 ｜ 🥇 金獎 100 小時以上",
              },
              {
                en: "**Young Adult** (16+): 🥉 Bronze 100–174 hrs ｜ 🥈 Silver 175–249 hrs ｜ 🥇 Gold 250+ hrs",
                zh: "**Young Adult**（年齡 16 歲以上）：🥉 銅獎 100–174 小時 ｜ 🥈 銀獎 175–249 小時 ｜ 🥇 金獎 250 小時以上",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Application deadline: **October 1, 2026**. Details at [www.anccs.org](https://www.anccs.org).",
              zh: "申請截止日：**2026 年 10 月 1 日**。詳情請上官網：[www.anccs.org](https://www.anccs.org)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "Meet Our Teachers", zh: "認識我們的老師" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "Want to learn more about the teachers working with your child? Visit our [Teacher Bios page](/teachers) for background on each teacher, along with their contact info — so you can reach out directly with any questions.",
              zh: "想更了解陪伴孩子學習的老師們嗎？歡迎造訪我們的[教師介紹頁面](/teachers)，除了每位老師的簡介與教學背景，也附上聯絡方式，讓您有任何問題都能直接與老師聯繫！",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the photo in the 8/14 issue (verified by
            // hash), so the committed file is reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "flyer",
        title: { en: "Volunteer TA Needed", zh: "誠徵國高中義工小老師" },
        // Pixel-diffed against this week's export: mean channel diff <1,
        // consistent with recompression noise, not a redrawn flyer — reused.
        image: "/images/news/enews-2026-08-14-volunteer-ta.jpg",
        alt: {
          en: "Flyer recruiting high school student volunteer teaching assistants, with a QR code to register.",
          zh: "招募高中生義工小老師的宣傳單，並附報名 QR code。",
        },
        caption: {
          en: "Fremont Chinese School is looking for high school student volunteers to serve as Teaching Assistants — helping in the classroom, tutoring online, or supporting school events.",
          zh: "費利蒙中文學校誠徵高中生擔任義工小老師！無論是到班協助教學、線上輔導，或是協助活動進行，都歡迎加入我們的行列，一起為學弟妹的中文學習盡一份心力。",
        },
        links: [
          {
            label: { en: "Sign up to be a TA", zh: "義工小老師報名" },
            href: "https://docs.google.com/forms/d/e/1FAIpQLScN1hL35KbtGTcy_4Yq2KjQNrqra6G7rUf-TDfqcCGpRXOauA/viewform",
          },
        ],
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        // Byte-identical to the 8/21 issue's regenerated graphic (verified by
        // hash) — reused rather than duplicated.
        image: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // Week 3 of the 2026-27 school year. Drafted directly in this repo from
    // Angela's notes (first issue run through the updated skill end to end).
    date: "2026-08-28",
    label: { en: "August 28, 2026", zh: "2026年8月28日" },
    draft: "def1ea",
    gaps: [
      "Chinese yo-yo (diabolo) performance highlight — need the photo album link (marked TODO in the copy), plus who performed and where/when it took place, to write it up with real detail instead of a generic mention.",
      "The Class Schedule PDF and the classroom-schedule preview images on /student-resources still show C2 and C5 in room 218 — they need regenerating to show room 221 before this issue is confirmed accurate.",
    ],
    summary: {
      en: "Week 3: campus life is settling into a rhythm, a few classroom and walking-path tweaks continue, and we highlight last weekend's Chinese yo-yo performance.",
      zh: "第三週：校園生活逐漸步上軌道，教室與行走動線仍有微調，本期並精選上週末的扯鈴表演花絮。",
    },
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "It's wonderful to see our school year settling into a rhythm — that busy, cheerful hum on campus every Saturday is one of my favorite things. Thank you for your continued patience as a few details keep coming into focus: some classroom assignments are still in motion, and we'll keep you posted as these settle.",
              zh: "很高興看到新學期逐漸步上軌道，每週六校園裡那股熱鬧又充滿活力的氣氛，一直是我最喜歡的時刻之一。也謝謝大家持續的耐心與體諒：目前仍有部分教室安排持續微調中，相關安排確定後會再與大家更新。",
            },
          },
          {
            block: "prose",
            text: {
              en: "I'm also delighted to share that more parents have stepped forward to join our staff this year — it's wonderful to see so many familiar and new faces pitching in around campus. Thank you for bringing such great energy to FCS!",
              zh: "另外也很開心與大家分享，今年有更多家長加入我們的教職員行列！看到這麼多熟悉與新加入的面孔一起在校園裡忙碌付出，真的很感動，謝謝大家為費利蒙中文學校注入滿滿的活力！",
            },
          },
          {
            block: "prose",
            text: {
              en: "Thank you again for your continued support — here's to a great year ahead!",
              zh: "再次感謝大家一路以來的支持，期待與大家共度精彩的新學期！",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 3 School Update", zh: "第三週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: { en: "Classroom Change", zh: "教室異動" },
          },
          {
            block: "prose",
            text: {
              en: "One classroom change this week:",
              zh: "本週僅有一項教室異動：",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**C2** (Ms. Wun) and **C5** (Ms. Lau) move from room 218 to **room 221**.",
                zh: "**C2 班**（溫淑齡老師）與 **C5 班**（關秀鈴老師）由 218 教室改至 **221 教室**上課。",
              },
            ],
          },
        ],
        links: [
          {
            label: {
              en: "Classes, teachers & classrooms",
              zh: "班級、教師與教室一覽",
            },
            href: "/student-resources",
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "Chinese Yo-Yo (Diabolo) Performance Highlight",
          zh: "扯鈴表演花絮",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "Last weekend, our students dazzled everyone with a Chinese yo-yo (diabolo) performance — thank you to everyone who came out to watch and cheer them on! [More photos here](TODO: ask Angela for the photo album link).",
              zh: "上週末，本校學生的扯鈴表演精彩亮相，謝謝所有到場為孩子們加油打氣的家長與朋友！[更多照片請見這裡](TODO: ask Angela for the photo album link)。",
            },
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**9/05/2026** — No school, Labor Day long weekend",
                zh: "**9/05/2026** — 停課，勞動節長週末",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the photo in the 8/14 issue (verified by hash),
            // so the committed file is reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "flyer",
        title: {
          en: "Class Highlight: Power Sculpt",
          zh: "課程精選：燃力舞塑",
        },
        image: "/images/news/enews-2026-08-14-power-sculpt.jpg",
        alt: {
          en: "Flyer for the adult Power Sculpt class, listing the warm-up, core training, and Latin line dance segments, with a QR code to register.",
          zh: "成人「燃力舞塑」課程宣傳單，說明暖身、核心訓練與拉丁排舞三個段落，並附報名 QR code。",
        },
        caption: {
          en: "Saturdays, 11:10 AM – 12:00 PM, Irvington High School dance room. 15 min warm-up and dumbbell conditioning, 15 min core training, 20 min Latin line dance.",
          zh: "每週六上午 11:10–12:00，Irvington High School 舞蹈教室。15 分鐘暖身與啞鈴塑身、15 分鐘核心訓練、20 分鐘拉丁排舞。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Language Support Club", zh: "語文輔導社" },
        image: "/images/news/enews-2026-08-14-language-support-club.jpg",
        alt: {
          en: "Flyer for the free Language Support Club, with photos of students at a past session holding their artwork.",
          zh: "免費「語文輔導社」宣傳單，內有學生於歷次活動中展示作品的照片。",
        },
        caption: {
          en: "Free. Every Saturday, 11:10 AM – 12:00 PM, Room 222. Join the Google Classroom with code **fwdggvj5**.",
          zh: "免費。每週六上午 11:10–12:00，教室 222。Google Classroom 代碼：**fwdggvj5**。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        image: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Volunteer TA Needed", zh: "誠徵國高中義工小老師" },
        image: "/images/news/enews-2026-08-14-volunteer-ta.jpg",
        alt: {
          en: "Flyer recruiting high school student volunteer teaching assistants, with a QR code to register.",
          zh: "招募高中生義工小老師的宣傳單，並附報名 QR code。",
        },
        caption: {
          en: "Fremont Chinese School is looking for high school student volunteers to serve as Teaching Assistants — helping in the classroom, tutoring online, or supporting school events.",
          zh: "費利蒙中文學校誠徵高中生擔任義工小老師！無論是到班協助教學、線上輔導，或是協助活動進行，都歡迎加入我們的行列，一起為學弟妹的中文學習盡一份心力。",
        },
        links: [
          {
            label: { en: "Sign up to be a TA", zh: "義工小老師報名" },
            href: "https://docs.google.com/forms/d/e/1FAIpQLScN1hL35KbtGTcy_4Yq2KjQNrqra6G7rUf-TDfqcCGpRXOauA/viewform",
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // Week 2 of the 2026-27 school year. Replicated from the issue Angela
    // drafted in cloudHQ for the 8/22 class; she sends that version by email,
    // this is the web record.
    //
    // Published 2026-08-21 to coincide with the email Angela sends that morning
    // from cloudHQ — so /enews/ matches what parents receive.
    //
    // Reconciled against her final .eml (sent 2026-08-20 22:32 PT), which
    // resolved all three gaps this issue was staged with: the photo album URL,
    // the volunteer team photo (byte-identical to 8/14, so reused), and the
    // regenerated Classroom Use flyer.
    //
    // Power Sculpt, Language Support Club, Volunteer TA and the campus map are
    // reused unchanged from the 2026-08-14 entry. Their filenames still carry
    // the 08-14 date, which will read oddly once they recur for months; worth
    // renaming to undated paths in a separate pass.
    date: "2026-08-21",
    label: { en: "August 21, 2026", zh: "2026年8月21日" },
    summary: {
      en: "Week 2: several classrooms have moved, staff parking now needs a placard, and the ANCCS Student Volunteer Service Award is open for applications.",
      zh: "第二週：多個班級教室有異動、教職員停車需出示停車證，北加州中文學校聯合會學生志工服務獎開始報名。",
    },
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: { en: "Dear FCS Families,", zh: "各位家長好：" },
          },
          {
            block: "prose",
            text: {
              en: "What an exciting first day of the new school year! It was wonderful to see familiar faces reunite and watch our new students settle into campus life — as principal, it truly warmed my heart, and thank you all for making the first day so memorable. You can check out more photos from the first day here: [First Day Photo Album](https://photos.app.goo.gl/CR1UPZiwqSBcJbnn8).",
              zh: "新學期的第一天真是充滿活力又令人興奮！看到熟悉的面孔重聚，也看到新生逐漸熟悉校園環境，身為校長真心替大家感到開心，也謝謝大家一起讓開學日如此難忘。更多開學日的精彩花絮照片，歡迎點擊以下連結觀看：[開學日照片集](https://photos.app.goo.gl/CR1UPZiwqSBcJbnn8)。",
            },
          },
          {
            block: "prose",
            text: {
              en: "I'd also like to take this opportunity to thank all of our parents for your patience and flexibility with the classroom adjustments on day one. Since we only officially gained access to some of our classrooms on the first day of school, our teachers had to quickly adapt and rearrange classroom assignments to make sure every class had a suitable space. We know last-minute changes can be inconvenient, and we truly appreciate your understanding as our team worked through the adjustments.",
              zh: "藉這個機會，也想特別感謝所有家長在開學第一天教室臨時調整時展現的耐心與配合。由於我們是開學當天才正式拿到部分教室的使用權，老師們必須在當天迅速應變、調整教室安排，確保每個班級都有合適的上課空間。我們知道臨時異動難免造成不便，也非常感謝大家的體諒，讓我們的團隊能順利完成調整。",
            },
          },
          {
            block: "prose",
            text: {
              en: "I also want to let you know that a few classroom assignments have since been confirmed and updated. You'll find the full details in the **Week 2 School Update** section below; please be sure to check the updated classroom roster there to confirm whether your child's classroom has changed.",
              zh: "另外也想提醒大家，開學後有幾間教室的安排已經確認更新，詳細內容會在下方「**第二週學校近況**」段落中說明，也請家長務必至下方確認最新的教室名冊，確認孩子的教室是否有異動。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Thank you again for your continued support and understanding — wishing everyone a wonderful new school year!",
              zh: "再次謝謝大家對學校一路以來的支持與體諒，祝福大家新學期一切順利！",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: { en: "Week 2 School Update", zh: "第二週學校近況" },
        blocks: [
          {
            block: "subhead",
            text: { en: "Classroom Changes", zh: "教室異動更新" },
          },
          {
            block: "prose",
            text: {
              en: "Based on feedback we received after the start of school, and taking each class's size and space needs into account, we've updated the classroom assignments for the following classes:",
              zh: "根據開學後收集到的教室使用回饋，並考量各班學生人數與空間需求，我們調整了以下班級的教室安排：",
            },
          },
          {
            // DELIBERATELY DIFFERS FROM THE SENT EMAIL, on instruction.
            //
            // Her final email lists these as "Room 212 (was 225): Ms. Yin",
            // which has the Yin/Lee pair backwards — she is contacting K1/T8
            // and T3/T7 directly. Every other entry in her list is correct.
            //
            // Rooms below are verified against both revisions of
            // FCS_2026-2027_Class_Schedule.pdf — 7/27 (before) and 8/18
            // (after) — which agree that Yin ends in 225 and Lee in 212.
            block: "list",
            items: [
              {
                en: "**Ms. Chiu** (T1, T4) moves from **213** to **214**; **Ms. Cheng** (T2, T6) moves from **214** to **213**.",
                zh: "**邱智欣老師**（T1、T4）由 **213** 教室改至 **214** 教室；**鄭怡文老師**（T2、T6）由 **214** 教室改至 **213** 教室。",
              },
              {
                en: "**Ms. Yin** (K1, T8) moves from **212** to **225**; **Ms. Lee** (T3, T7) moves from **225** to **212**.",
                zh: "**尹清賢老師**（K1、T8）由 **212** 教室改至 **225** 教室；**李淑萍老師**（T3、T7）由 **225** 教室改至 **212** 教室。",
              },
              {
                en: "**Ms. Wu** (AC3) moves from **204** to **207**; **Ms. Chang** (AC1) moves from **207** to **204**.",
                zh: "**吳秀華老師**（AC3）由 **204** 教室改至 **207** 教室；**張郁君老師**（AC1）由 **207** 教室改至 **204** 教室。",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Two additional classroom changes were made because of the rooms themselves:",
              zh: "另外也有兩項教室調整，是因應教室本身的狀況所做的異動：",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**AC2** (Ms. Ding) moves from room 203 to **room 228** — room 203 had no desks set up.",
                zh: "**AC2 班**（丁皓婷老師）：原 203 教室因未配置課桌椅，改至 **228 教室**上課。",
              },
              {
                en: "**Abacus classes** (AB1, AB2, AB3 — Mr. Chen) move from room 216 to **room 227** — room 216 turned out to be a storage room and is not usable as a classroom.",
                zh: "**珠心算班**（AB1、AB2、AB3，陳萬宗老師）：原 216 教室確認為儲藏室、無法作為教室使用，改至 **227 教室**上課。",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "These are the only classes affected. Please refer to the updated classroom map below to confirm your child's new room.",
              zh: "以上為本次有教室異動的班級。請家長參考下方最新教室位置圖，確認孩子班級的新教室位置。",
            },
          },
          {
            block: "subhead",
            text: { en: "Parking Reminder", zh: "停車溫馨提醒" },
          },
          {
            block: "prose",
            text: {
              en: "A friendly reminder about parking: **starting this week, all staff and teachers need to display a parking placard**, and the school will be checking periodically. Please help us out by avoiding the staff and teacher parking areas, so our teachers always have a spot.",
              zh: "也藉這個機會提醒大家停車相關事宜：**從本週開始，所有教職員停車時都需出示停車證**，校方也會不定期查核。麻煩家長協助避免將車停放於教師／員工專用停車格，以免造成教職員停車不便。",
            },
          },
          {
            block: "prose",
            text: {
              en: "If you're dropping off, picking up, or need to park to come onto campus, please use the **Visitor Parking lot** on the Greenpark Dr side, as shown on the campus map below. Thank you for helping keep parking on campus running smoothly!",
              zh: "家長接送或需要下車進入校園時，請將車輛停放於**「家長／訪客停車場」**（Greenpark Dr 側，如下方校園地圖所示）。謝謝大家的配合，讓校園停車動線更加順暢！",
            },
          },
          {
            block: "image",
            src: "/images/news/enews-2026-08-14-campus-map.jpg",
            alt: {
              en: "Campus map marking visitor and staff parking, the blue drop-off route along Greenpark Drive, the green walking route, the new classrooms, and the wing closed for renovation.",
              zh: "校園地圖，標示家長／訪客與教職員停車場、沿 Greenpark Drive 的藍色接送路線、綠色行走路線、新教室位置，以及施工期間停用的舊教室區。",
            },
          },
        ],
        links: [
          {
            label: {
              en: "2026–2027 Class Schedule (PDF, updated 8/18)",
              zh: "2026–2027 學年度班級時間表（PDF，8/18 更新）",
            },
            href: "/FCS_2026-2027_Class_Schedule.pdf",
          },
          {
            label: {
              en: "Classes, teachers & classrooms",
              zh: "班級、教師與教室一覽",
            },
            href: "/student-resources",
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**9/05/2026** — No school, Labor Day long weekend",
                zh: "**9/05/2026** — 停課，勞動節長週末",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "prose",
        title: { en: "General Announcements", zh: "其他公告" },
        numbered: true,
        blocks: [
          {
            block: "subhead",
            text: { en: "Volunteer Service Award", zh: "學生志工服務獎" },
          },
          {
            block: "prose",
            text: {
              en: "🔥 The Association of Northern California Chinese Schools (ANCCS) Student Volunteer Service Award is now open for applications. It recognises Chinese school students for their community service hours:",
              zh: "🔥 北加州中文學校聯合會學生志工服務獎開始報名！本獎項表彰中文學校學生的社區服務時數：",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Teen** (ages 11–15): 🥉 Bronze 50–74 hrs ｜ 🥈 Silver 75–99 hrs ｜ 🥇 Gold 100+ hrs",
                zh: "**Teen**（年齡 11–15 歲）：🥉 銅獎 50–74 小時 ｜ 🥈 銀獎 75–99 小時 ｜ 🥇 金獎 100 小時以上",
              },
              {
                en: "**Young Adult** (16+): 🥉 Bronze 100–174 hrs ｜ 🥈 Silver 175–249 hrs ｜ 🥇 Gold 250+ hrs",
                zh: "**Young Adult**（年齡 16 歲以上）：🥉 銅獎 100–174 小時 ｜ 🥈 銀獎 175–249 小時 ｜ 🥇 金獎 250 小時以上",
              },
            ],
          },
          {
            block: "prose",
            text: {
              en: "Application deadline: **October 1, 2026**. Details at [www.anccs.org](https://www.anccs.org).",
              zh: "申請截止日：**2026 年 10 月 1 日**。詳情請上官網：[www.anccs.org](https://www.anccs.org)。",
            },
          },
          {
            block: "subhead",
            text: {
              en: "16th International Kids'N Fun Festival",
              zh: "第16屆國際童玩節",
            },
          },
          {
            block: "prose",
            text: {
              en: "📅 Saturday **8/22**, 10 AM – 4 PM ｜ 📍 Cupertino Memorial Park ｜ Free admission",
              zh: "📅 **8月22日（週六）** 10AM–4PM ｜ 📍 Cupertino Memorial Park ｜ 免費入場",
            },
          },
          {
            block: "prose",
            text: {
              en: "This year the festival doubles in size: 120+ booths and 20 countries, with cultural experiences, world cuisine, interactive games, and a special performance by the award-winning Hsinchu Taoshan Elementary Choir showcasing Tayal culture. RSVP online for a free pinwheel, plus a free Tesla parking shuttle. 👉 [www.kidsfunfest.org](https://www.kidsfunfest.org)",
              zh: "今年童玩節擴大規模，120+ 攤位、20 國文化單位共襄盛舉，有文化體驗、世界美食、互動遊戲，以及新竹縣桃山國小合唱團的泰雅文化表演。線上預約還送精美小風車，並有 Tesla 提供免費停車接駁。👉 [www.kidsfunfest.org](https://www.kidsfunfest.org)",
            },
          },
        ],
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            // Byte-identical to the photo in the 8/14 issue (verified by hash),
            // so the committed file is reused rather than duplicated.
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty. [See the open positions](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view).",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。[查看義工職缺一覽](https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view)。",
            },
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "flyer",
        title: {
          en: "Class Highlight: Power Sculpt",
          zh: "課程精選：燃力舞塑",
        },
        image: "/images/news/enews-2026-08-14-power-sculpt.jpg",
        alt: {
          en: "Flyer for the adult Power Sculpt class, listing the warm-up, core training, and Latin line dance segments, with a QR code to register.",
          zh: "成人「燃力舞塑」課程宣傳單，說明暖身、核心訓練與拉丁排舞三個段落，並附報名 QR code。",
        },
        caption: {
          en: "Saturdays, 11:10 AM – 12:00 PM, Irvington High School dance room. 15 min warm-up and dumbbell conditioning, 15 min core training, 20 min Latin line dance.",
          zh: "每週六上午 11:10–12:00，Irvington High School 舞蹈教室。15 分鐘暖身與啞鈴塑身、15 分鐘核心訓練、20 分鐘拉丁排舞。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Language Support Club", zh: "語文輔導社" },
        image: "/images/news/enews-2026-08-14-language-support-club.jpg",
        alt: {
          en: "Flyer for the free Language Support Club, with photos of students at a past session holding their artwork.",
          zh: "免費「語文輔導社」宣傳單，內有學生於歷次活動中展示作品的照片。",
        },
        caption: {
          en: "Free. Every Saturday, 11:10 AM – 12:00 PM, Room 222. Join the Google Classroom with code **fwdggvj5**.",
          zh: "免費。每週六上午 11:10–12:00，教室 222。Google Classroom 代碼：**fwdggvj5**。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        // Regenerated graphic, supplied 2026-08-20: the long-standing
        // "Irvington Hish School" typo is fixed. Kept as PNG — a flat-colour
        // graphic compresses smaller as PNG (197 KB) than as JPEG (246 KB).
        image: "/images/news/enews-2026-08-21-classroom-use-guidelines.png",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Volunteer TA Needed", zh: "誠徵國高中義工小老師" },
        image: "/images/news/enews-2026-08-14-volunteer-ta.jpg",
        alt: {
          en: "Flyer recruiting high school student volunteer teaching assistants, with a QR code to register.",
          zh: "招募高中生義工小老師的宣傳單，並附報名 QR code。",
        },
        caption: {
          en: "Fremont Chinese School is looking for high school student volunteers to serve as Teaching Assistants — helping in the classroom, tutoring online, or supporting school events.",
          zh: "費利蒙中文學校誠徵高中生擔任義工小老師！無論是到班協助教學、線上輔導，或是協助活動進行，都歡迎加入我們的行列，一起為學弟妹的中文學習盡一份心力。",
        },
        links: [
          {
            label: { en: "Sign up to be a TA", zh: "義工小老師報名" },
            href: "https://docs.google.com/forms/d/e/1FAIpQLScN1hL35KbtGTcy_4Yq2KjQNrqra6G7rUf-TDfqcCGpRXOauA/viewform",
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School. [Instructions and an example](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit).",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。[捐款方式說明與範例](https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit)。",
            },
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
  {
    // First issue of the 2026-27 school year. Reproduced from the email sent
    // 2026-08-14 00:28 PT ahead of the 8/15 first day of school.
    //
    // Published 2026-08-20, after the fact: the original went out by email
    // through the school's previous mail tool, so this entry is the web record
    // of it rather than something the site announced first.
    //
    // PENDING: the Classroom Use Policy graphic is a legacy flyer that has been
    // wrong for years ("Irvington Hish School") and is being regenerated. When
    // the replacement lands, swap both its image AND its caption — the caption
    // paraphrases the rules the old graphic lists, so a rules change makes it
    // wrong in a way the build cannot catch.
    date: "2026-08-14",
    label: { en: "August 14, 2026", zh: "2026年8月14日" },
    summary: {
      en: "Welcome to 2026–27. School starts Saturday, August 15 — with new classroom numbers, a changed drop-off route, and a campus map to check before you arrive.",
      zh: "2026–27 學年 8 月 15 日（週六）開學：教室編號有變動、接送與步行動線調整，請提前查看校園地圖與班級時間表。",
    },
    sections: [
      {
        kind: "prose",
        title: { en: "A Note from the Principal", zh: "校長的話" },
        blocks: [
          {
            block: "prose",
            text: {
              en: "Dear FCS Families,",
              zh: "親愛的費利蒙中文學校家長們：",
            },
          },
          {
            block: "prose",
            text: {
              en: "Welcome to the 2026–2027 school year! I'm honored to step into the role of Principal at Fremont Chinese School, and I'm looking forward to getting to know our students, families, and staff in the weeks ahead.",
              zh: "歡迎大家蒞臨 2026–2027 學年度！我很榮幸接任本校校長一職，期待在接下來的日子裡與各位學生、家長及教職員相識相知。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Before we dive into the school year, I want to give you an important heads-up about **Saturday, August 15 — our first day of school**. Because of the ongoing construction on campus, a few things will look different this year. Please read the sections below carefully, and please don't hesitate to email me directly at [Principal@fremontchineseschool.org](mailto:Principal@fremontchineseschool.org) if you have any questions.",
              zh: "在正式開學之前，我想先提醒大家一個重要事項：由於校園內持續進行的施工工程，今年的 **8 月 15 日（星期六）開學日**將會有些不同之處，懇請家長們仔細閱讀以下說明。若有任何疑問，歡迎隨時來信 [Principal@fremontchineseschool.org](mailto:Principal@fremontchineseschool.org) 與我聯繫。",
            },
          },
          {
            block: "prose",
            text: {
              en: "Thank you for your patience as we navigate these changes together, and I can't wait to see everyone on Saturday! 🚀",
              zh: "感謝大家在我們共同適應這些變化的過程中給予的耐心與體諒，期待星期六與大家見面！🚀",
            },
          },
        ],
        signoff: {
          en: "Warmly, Angela — Principal, Fremont Chinese School",
          zh: "謹上　夏芷筠　費利蒙中文學校校長",
        },
      },
      {
        kind: "prose",
        title: {
          en: "First Day of School — Saturday, August 15, 2026",
          zh: "開學首日資訊 — 2026年8月15日（週六）",
        },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-08-14-campus-map.jpg",
            alt: {
              en: "Campus map marking visitor and staff parking, the blue drop-off route along Greenpark Drive, the green walking route, the new classrooms, and the wing closed for renovation.",
              zh: "校園地圖，標示家長／訪客與教職員停車場、沿 Greenpark Drive 的藍色接送路線、綠色行走路線、新教室位置，以及施工期間停用的舊教室區。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Class start times vary by class.** Please check the 2026–2027 Class Schedule below to confirm your child's exact start time, teacher, and classroom.",
              zh: "**各班上課時間不同。**請查閱下方的 2026–2027 學年度班級時間表，確認貴子女的上課時間、教師及教室。",
            },
          },
          {
            block: "prose",
            text: {
              en: "⚠️ **Important: classroom numbers have changed.** Because of the ongoing construction, several classes have been reassigned to new rooms this year. If you received a class/classroom assignment email earlier from our registration team, please note that it may reference the old room numbers. Before Saturday, please double-check your child's current classroom on the schedule, then locate that room on the campus map above.",
              zh: "⚠️ **重要提醒：教室編號有變動。**由於校園施工，今年多個班級的教室已重新分配。若您先前收到註冊組寄發的班級／教室通知信，請注意信中所列可能為「舊」教室編號。請於星期六前，先查閱時間表確認貴子女目前的教室編號，再依照上方校園地圖找到該教室位置。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Please plan to arrive a little earlier than usual.** With new room locations and walking routes, we want to make sure every family has enough time to find their classroom comfortably before class starts.",
              zh: "**請提早到校。**由於教室位置及步行路線有所變更，懇請家長們提早出發，以確保有充裕時間帶孩子找到教室。",
            },
          },
        ],
        links: [
          {
            label: {
              en: "2026–2027 Class Schedule (PDF)",
              zh: "2026–2027 學年度班級時間表（PDF）",
            },
            href: "/FCS_2026-2027_Class_Schedule.pdf",
          },
          {
            label: {
              en: "Classes, teachers & classrooms",
              zh: "班級、教師與教室一覽",
            },
            href: "/student-resources",
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "Parking, Drop-off & Walking Routes",
          zh: "停車、接送與步行路線",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "Parking areas and drop-off/pick-up locations have also changed. Please see the campus map above and the details below:",
              zh: "停車區域及接送地點同樣有所調整，請參考上方校園地圖及以下說明：",
            },
          },
          {
            block: "list",
            items: [
              {
                en: "**Parking:** as in years past, parents and visitors must park in the Visitor Parking area. Staff Parking is reserved for teachers and staff displaying a valid placard.",
                zh: "**停車：**與往年相同，家長／訪客請停放於「家長／訪客停車場」(Visitor Parking)。教師／員工停車場僅供持有停車證之教職員使用。",
              },
              {
                en: "**Drop-off:** if you'd like to drop your child off closer to the classrooms, please follow the blue Drop Off Route shown on the map. For everyone's safety, please stay at or below the posted speed limit.",
                zh: "**接送：**若您想將孩子送至較靠近教室的地點，請依照地圖上的藍色「接送路線」(Drop Off Route) 行駛。為了大家的安全，請務必遵守速限。",
              },
              {
                en: "**Walking in:** if you're parking and walking your child in, please follow the green Walking Route shown on the map to reach the new classrooms.",
                zh: "**步行入校：**若您計畫停車後陪同孩子步行到教室，請依照地圖上的綠色「行走路線」(Walking Route) 前往新教室。",
              },
            ],
          },
        ],
      },
      {
        kind: "prose",
        title: {
          en: "School Calendar 2026–2027",
          zh: "學校行事曆 2026–2027",
        },
        blocks: [
          {
            block: "prose",
            text: { en: "**Coming event(s):**", zh: "**近期活動：**" },
          },
          {
            block: "list",
            items: [
              {
                en: "**8/15/2026** — First day of the school year 🎉",
                zh: "**8/15/2026** — 開學首日，第一天上課 🎉",
              },
              {
                en: "**9/05/2026** — No school, Labor Day long weekend",
                zh: "**9/05/2026** — 停課，勞動節長週末",
              },
            ],
          },
        ],
        links: [
          {
            label: { en: "Download calendar (Chinese)", zh: "下載行事曆（中文版）" },
            href: "https://drive.google.com/file/d/1kUl_nhpdAC0WLE0r6smb2fSjDUzRmSdX/view",
          },
          {
            label: { en: "Download calendar (English)", zh: "下載行事曆（英文版）" },
            href: "https://drive.google.com/file/d/1mHm8B4-LnNZkqqOY8qMvG7OReWaconzM/view",
          },
        ],
      },
      {
        kind: "callout",
        title: { en: "Join Our Volunteer Team", zh: "加入幹事團隊" },
        blocks: [
          {
            block: "image",
            src: "/images/news/enews-2026-08-14-volunteer-team.jpg",
            alt: {
              en: "FCS parent volunteers and staff standing together behind a Fremont Chinese School banner.",
              zh: "費利蒙中文學校家長義工與教職員在校旗前合影。",
            },
          },
          {
            block: "prose",
            text: {
              en: "💪 **Help build the FCS community — volunteer roles for the 2026–27 school year.**",
              zh: "💪 **攜手打造費利蒙大家庭 — 2026–27 學年義工招募。**",
            },
          },
          {
            block: "prose",
            text: {
              en: "We're excited that many new parents have already joined our volunteer team this year — thank you! We can always use more help. From event planning to photography, translation to administration, there's a role to fit your skills and schedule. Parents matched to a good-fit role are also exempt from traffic and crossing duty.",
              zh: "我們很高興今年已有許多新家長加入幹事團隊，謝謝大家的付出！我們仍歡迎更多家長加入 — 從活動規劃、攝影、翻譯到行政，總能找到適合您的角色。找到合適崗位的家長，還可免除交通導護值勤。",
            },
          },
        ],
        links: [
          {
            label: { en: "See open volunteer positions", zh: "查看義工職缺一覽" },
            href: "https://drive.google.com/file/d/1500DSGZhrjpR4s9M4s8_OLxgXv7k5ePN/view",
          },
        ],
        cta: {
          label: {
            en: "Volunteer sign-up 2026–27",
            zh: "2026–27 學年義工報名表",
          },
          href: "https://forms.gle/MtdWWWUWagNWP1u8A",
        },
      },
      {
        kind: "flyer",
        title: {
          en: "Class Highlight: Power Sculpt",
          zh: "課程精選：燃力舞塑",
        },
        image: "/images/news/enews-2026-08-14-power-sculpt.jpg",
        alt: {
          en: "Flyer for the adult Power Sculpt class, listing the warm-up, core training, and Latin line dance segments, with a QR code to register.",
          zh: "成人「燃力舞塑」課程宣傳單，說明暖身、核心訓練與拉丁排舞三個段落，並附報名 QR code。",
        },
        caption: {
          en: "Saturdays, 11:10 AM – 12:00 PM, Irvington High School dance room. 15 min warm-up and dumbbell conditioning, 15 min core training, 20 min Latin line dance.",
          zh: "每週六上午 11:10–12:00，Irvington High School 舞蹈教室。15 分鐘暖身與啞鈴塑身、15 分鐘核心訓練、20 分鐘拉丁排舞。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Language Support Club", zh: "語文輔導社" },
        image: "/images/news/enews-2026-08-14-language-support-club.jpg",
        alt: {
          en: "Flyer for the free Language Support Club, with photos of students at a past session holding their artwork.",
          zh: "免費「語文輔導社」宣傳單，內有學生於歷次活動中展示作品的照片。",
        },
        caption: {
          en: "Free. Every Saturday, 11:10 AM – 12:00 PM, Room 222 — no club in week 1 (8/15). Join the Google Classroom with code **fwdggvj5**.",
          zh: "免費。每週六上午 11:10–12:00，教室 222 — 第一週（8/15）不開課。Google Classroom 代碼：**fwdggvj5**。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Classroom Use Policy", zh: "教室使用規則" },
        image: "/images/news/enews-2026-08-14-classroom-use-guidelines.jpg",
        alt: {
          en: "Classroom use guidelines flyer listing nine rules for using Irvington High School classrooms.",
          zh: "教室使用規則宣傳單，列出使用 Irvington High School 教室的九項規定。",
        },
        caption: {
          en: "We share Irvington High School's classrooms: no food, leave desks and floors clean, return desks to where you found them, and don't use the equipment, drawers, fridge, microwave, or anything on the teacher's desk.",
          zh: "本校借用 Irvington High School 教室上課：請勿在教室內飲食，下課前清理桌面與地面、將桌椅歸回原位，並請勿使用教室內的設備、抽屜、冰箱、微波爐或講桌上的物品。",
        },
      },
      {
        kind: "flyer",
        title: { en: "Volunteer TA Needed", zh: "誠徵國高中義工小老師" },
        image: "/images/news/enews-2026-08-14-volunteer-ta.jpg",
        alt: {
          en: "Flyer recruiting high school student volunteer teaching assistants, with a QR code to register.",
          zh: "招募高中生義工小老師的宣傳單，並附報名 QR code。",
        },
        caption: {
          en: "Fremont Chinese School is looking for high school student volunteers to serve as Teaching Assistants — helping in the classroom, tutoring online, or supporting school events.",
          zh: "費利蒙中文學校誠徵高中生擔任義工小老師！無論是到班協助教學、線上輔導，或是協助活動進行，都歡迎加入我們的行列，一起為學弟妹的中文學習盡一份心力。",
        },
        links: [
          {
            label: { en: "Sign up to be a TA", zh: "義工小老師報名" },
            href: "https://docs.google.com/forms/d/e/1FAIpQLScN1hL35KbtGTcy_4Yq2KjQNrqra6G7rUf-TDfqcCGpRXOauA/viewform",
          },
        ],
      },
      {
        kind: "callout",
        title: {
          en: "Donate & Double Your Contribution",
          zh: "捐款與雙倍貢獻",
        },
        blocks: [
          {
            block: "prose",
            text: {
              en: "FCS is a non-profit 501(c) organization. Donations are tax-deductible (IRS tax ID: **94-2978949**) and help Fremont Chinese School continue to operate, teach Chinese courses, and pass on Chinese culture.",
              zh: "費利蒙中文學校是一家非營利性 501(c) 組織。您可以透過向費利蒙中文學校捐款來享受稅務抵減（IRS tax ID: **94-2978949**）。您的捐款將幫助本校繼續運營、教授中文課程並傳承中華文化。",
            },
          },
          {
            block: "prose",
            text: {
              en: "**Double your contribution:** thank you for volunteering at school! Your employer may offer volunteer cash rewards — please consider donating those rewards to Fremont Chinese School.",
              zh: "**雙倍貢獻：**感謝您在學校擔任義工！您的雇主也許提供義工獎勵金，歡迎將這筆獎勵金捐助給學校。",
            },
          },
        ],
        links: [
          {
            label: {
              en: "How to donate employer volunteer rewards (instructions and example)",
              zh: "義工獎勵金捐款方式說明與範例",
            },
            href: "https://docs.google.com/presentation/d/1Op2TlZ4wFSz7epqziWHmEauqEa5FnqRJ5yJofqQhpqs/edit",
          },
        ],
        cta: {
          label: { en: "Donate", zh: "前往捐款" },
          href: "/donate",
        },
      },
      {
        kind: "sponsors",
        title: {
          en: "2026 Yearbook Gold Sponsors",
          zh: "2026 年刊金牌贊助商",
        },
        logos: [
          {
            name: "IvyMAX 飛達教育",
            image: "/images/sponsors/ivymax.jpg",
            href: "https://ivymax.com",
          },
          {
            // The source email linked this logo to ichenartacademy.com, a
            // different business. Correct URL confirmed by the school
            // 2026-08-20. A longtime, very supportive sponsor — expect it to
            // recur, but confirm the roster each issue.
            name: "Fremont United Auto Service Inc. 聯合汽車修理中心",
            image: "/images/sponsors/fremont-united-auto.jpg",
            href: "https://www.fremontunitedautoservice.com/",
          },
        ],
      },
    ],
  },
];

/**
 * Every issue, drafts included, newest first. Only the route generator needs
 * this — it builds a permalink for drafts too. Everything reader-facing should
 * use `publishedIssues` so a draft never leaks into a listing.
 */
export const sortedIssues: NewsletterIssue[] = [...issues].sort((a, b) =>
  b.date.localeCompare(a.date),
);

/**
 * The last date (YYYY-MM-DD, Pacific) whose issues count as released: today
 * plus one day, so an issue can still be published the Thursday before its
 * Friday date, as usual.
 *
 * An approved issue dated later than this is SCHEDULED: its pages are built
 * but it stays out of listings and out of /enews-email/latest.json, so the
 * Friday sender doesn't see it early (it would skip the current week's issue
 * as "not this week"). The site rebuilds on a schedule (deploy.yml), so the
 * issue is released automatically the day before its date. This lets the
 * principal approve an issue a week or more ahead, e.g. while traveling.
 */
const releaseCutoff: string = (() => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
  }).format(new Date());
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
})();

/** Approved and released issues only, newest first. */
export const publishedIssues: NewsletterIssue[] = sortedIssues.filter(
  (i) => !i.draft && i.date <= releaseCutoff,
);

/** The issue /enews/ shows. `undefined` until something is published. */
export const latestIssue: NewsletterIssue | undefined = publishedIssues[0];

/**
 * True once at least one issue is PUBLISHED — gates the footer link and the
 * /news card. A repo holding nothing but drafts still shows no eNews section.
 */
export const hasIssues = publishedIssues.length > 0;

/**
 * The URL segment for an issue: the review token while it is a draft, the bare
 * date once published. Single source of truth for issue URLs — routes, links,
 * and the sitemap filter all derive from this.
 *
 * The two forms cannot collide: tokens are hex, dates are YYYY-MM-DD, and
 * "archive" is neither.
 */
export function issueSlug(issue: NewsletterIssue): string {
  return issue.draft ?? issue.date;
}

/**
 * The URL segment for the issue's EMAIL preview page, or `undefined` if it has
 * none. Falls back to `draft` so an issue still being drafted gets a preview
 * page without `emailToken` ever needing to be set by hand — `emailToken`
 * only has to be assigned explicitly at publish time (Step 7 moves the token
 * from `draft` into it), to keep this page's URL from changing there. Once an
 * issue is published AND has had `emailToken` removed by a deliberate cleanup
 * pass, both fall through to `undefined` and the page stops existing.
 */
export function emailSlug(issue: NewsletterIssue): string | undefined {
  return issue.emailToken ?? issue.draft;
}

/** Walk every string in a value, however deeply nested. */
function* walkStrings(value: unknown): Generator<string> {
  if (typeof value === "string") yield value;
  else if (Array.isArray(value)) for (const v of value) yield* walkStrings(v);
  else if (value && typeof value === "object")
    for (const v of Object.values(value)) yield* walkStrings(v);
}

/**
 * Everything unresolved about an issue: the notes in `gaps`, plus every link
 * still carrying the `TODO` sentinel, found by scanning all copy so a marker
 * cannot be missed because someone forgot to also list it.
 */
export function collectGaps(issue: NewsletterIssue): string[] {
  const found = [...(issue.gaps ?? [])];

  // One link needing a URL is ONE gap, even though it appears twice — once per
  // locale. Group by the marker's note so the count matches the number of
  // things a human has to go and find, and list both labels on the line.
  const byNote = new Map<string, string[]>();
  for (const text of walkStrings(issue.sections)) {
    for (const m of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
      const [, label, href] = m;
      if (!isGapHref(href)) continue;
      const note = href.slice(GAP.length).replace(/^:\s*/, "");
      const labels = byNote.get(note) ?? [];
      if (!labels.includes(label)) labels.push(label);
      byNote.set(note, labels);
    }
  }
  for (const [note, labels] of byNote) {
    const named = labels.map((l) => `"${l}"`).join(" / ");
    found.push(`Missing link target for ${named}${note ? ` — ${note}` : ""}`);
  }
  return found;
}

// Publication gate. An issue with open gaps may exist as a DRAFT — that is the
// point, so reviewers can see the holes on the real page — but must not be
// published. Removing `draft` while gaps remain fails the build here rather
// than quietly shipping "link missing" to parents.
//
// `publishWithGaps` overrides it, and requires a stated reason.
for (const issue of issues) {
  if (issue.draft || issue.publishWithGaps) continue;
  const gaps = collectGaps(issue);
  if (gaps.length > 0) {
    throw new Error(
      `[enews] Refusing to publish the ${issue.date} issue with ` +
        `${gaps.length} unresolved gap(s):\n` +
        gaps.map((g) => `  - ${g}`).join("\n") +
        `\n\nResolve them, or keep the issue staged by restoring its \`draft\` ` +
        `token. To publish anyway, set \`publishWithGaps\` on the issue to the ` +
        `reason — but only when the user has explicitly asked for that.`,
    );
  }
}

/** Look up one issue by its URL slug. Finds drafts (by tokenized slug) too. */
export function findIssue(slug: string): NewsletterIssue | undefined {
  return sortedIssues.find((i) => issueSlug(i) === slug);
}

/**
 * Neighbours of an issue in publication order, for the prev/next footer.
 * `newer`/`older` rather than prev/next — less ambiguous on a dated archive.
 * Walks published issues only, so a draft is never linked from a live page and
 * has no neighbours of its own.
 */
export function issueNeighbours(date: string): {
  newer?: NewsletterIssue;
  older?: NewsletterIssue;
} {
  const i = publishedIssues.findIndex((x) => x.date === date);
  if (i === -1) return {};
  return { newer: publishedIssues[i - 1], older: publishedIssues[i + 1] };
}

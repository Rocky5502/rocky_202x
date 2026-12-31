/* Browser-level portfolio QA using real Chromium (CI runner). */
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.AUDIT_BASE || "http://127.0.0.1:4173/rocky_202x/";
const directory = path.resolve("artifacts/browser-audit");
fs.mkdirSync(directory, { recursive: true });
const routes = [
  ["/", "Chandan Kumar Sah"],
  ["/publications", "Publications"],
  ["/projects", "Research projects"],
  ["/research", "Research & projects"],
  ["/service", "Academic service"],
  ["/recognition", "Recognition & talks"],
  ["/awards", "Awards & Appreciation"],
  ["/news", "News & milestones"],
  ["/notes", "Notes from the Unknown"],
  ["/notes/essays/the-boy-from-nepal-who-refused-to-stop-dreaming", "The Boy from Nepal Who Refused to Stop Dreaming"],
  ["/notes/essays/the-experiments-that-failed", "The Experiments That Failed"],
  ["/notes/essays/what-does-it-mean-to-be-a-scientist-in-the-age-of-ai", "In the Age of AI, What Does It Mean to Be a Scientist?"],
  ["/notes/essays/why-i-choose-to-study-uncertainty", "Why I Choose to Study Uncertainty"],
  ["/notes/essays/dear-younger-me-success-is-not-what-you-think", "Dear Younger Me: Success Is Not What You Think"],
  ["/notes/essays/when-ai-says-i-know", "When AI Says"],
  ["/notes/are-we-asking-the-right-questions", "Are We Asking the Right Questions?"],
  ["/notes/ten-rules-phd-research-ai", "In Love with the Unknown"],
  ["/connect", "Opportunities & support"],
  ["/cv", "CV & Skills"],
  ["/cv/education", "Education"],
  ["/cv/skills", "Research & technical skills"],
  ["/cv/languages", "Programming & languages"],
];
const issues = [];
const observations = [];
const ok = (condition, message) => {
  if (!condition) { issues.push(message); console.error("FAIL: " + message); }
  else console.log("PASS: " + message);
};
const url = (route) => BASE + "#"+ route;
async function dimensions(page) {
  return page.evaluate(() => ({
    inner: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    title: document.title,
    h1: Array.from(document.querySelectorAll("main h1")).map(node => node.textContent.trim()),
  }));
}
async function auditA11y(page, route) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  const problems = results.violations.map(v => ({
    id: v.id, impact: v.impact, affected: v.nodes.length,
    targets: v.nodes.slice(0, 3).map(n => n.target.join(",")),
  }));
  observations.push({ route, accessibility: problems });
  for (const p of problems) {
    console.log("AXE: " + route + " " + JSON.stringify(p));
    if (p.impact === "critical" || p.impact === "serious") issues.push("Accessibility " + route + ": " + p.id + " (" + p.impact + ")");
  }
}
(async () => {
  const browser = await chromium.launch({headless: true});
  try {
    const context = await browser.newContext({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1});
    const page = await context.newPage();
    const scriptErrors = [];
    const brokenOwnAssets = [];
    page.on("pageerror", error => scriptErrors.push(error.message));
    page.on("response", response => {
      if (response.url().startsWith("http://127.0.0.1:4173/") && response.status() >= 400) brokenOwnAssets.push(response.status() + " " + response.url());
    });
    for (const [route, heading] of routes) {
      await page.goto(url(route), {waitUntil: "domcontentloaded", timeout: 30000});
      const info = await dimensions(page);
      observations.push({route, ...info});
      ok(info.h1.length === 1, route + " has exactly one H1 (" + info.h1.join(", ") + ")");
      ok(info.h1[0]?.startsWith(heading), route + " H1 begins with the correct page title");
      ok(info.scroll <= info.inner + 2, route + " has no horizontal overflow at 1440px (" + info.scroll + "/" + info.inner + ")");
      ok(info.title.includes("Chandan Kumar Sah"), route + " has route-specific document title");
    }
    await page.goto(url("/"), {waitUntil: "domcontentloaded"});
    const supervision = await page.locator(".home-supervision").evaluate(section => ({
      heading: section.querySelector("h2")?.textContent?.trim(),
      links: section.querySelectorAll("a, [role='link'], button, [tabindex]").length,
      cards: Array.from(section.querySelectorAll(".supervisor-profile")).map(card => ({
        tag: card.tagName,
        href: card.getAttribute("href"),
        name: card.querySelector(".supervisor-name")?.textContent?.trim(),
        role: card.querySelector(".supervisor-profile-info")?.textContent?.trim(),
      })),
      emailLinks: section.querySelectorAll('a[href^="mailto:"]').length,
      displayedEmails: (section.textContent||"").includes("@buaa.edu.cn"),
      colors: Array.from(section.querySelectorAll(".supervisor-name")).map(el => getComputedStyle(el).backgroundColor),
    }));
    const universitySeal = page.locator(".home-supervision .beihang-emblem");
    await universitySeal.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const img = document.querySelector(".home-supervision .beihang-emblem");
      return img && img.complete && img.naturalWidth > 60;
    }, { timeout: 12000 });
    ok(await universitySeal.getAttribute("alt") === "Beihang University emblem", "Beihang seal has meaningful accessible English text");
    ok((await universitySeal.getAttribute("src")) === "/rocky_202x/assets/beihang-university-emblem.png", "Beihang seal is locally hosted without browser calls to third parties");
    ok(await universitySeal.evaluate(img => img.naturalWidth > 60 && img.naturalHeight > 60), "Beihang seal asset loads properly in a real Chromium browser");
    ok(supervision.heading === "PhD supervision", "Home displays PhD supervision heading");
    ok((await page.locator(".supervision-affiliation").innerText()) === "Beihang University · School of Computer Science and Engineering · Institute of Software Engineering · Beijing, China", "Home identifies the full Beihang institute and city in English");
    ok(supervision.links === 0 &&
      supervision.cards.length === 2 &&
      supervision.cards[0].tag === "DIV" && supervision.cards[0].href === null &&
      supervision.cards[0].name === "Li Zhang" && supervision.cards[0].role === "Professor" &&
      supervision.cards[1].tag === "DIV" && supervision.cards[1].href === null &&
      supervision.cards[1].name === "Xiaoli Lian" && supervision.cards[1].role === "Assistant Professor",
      "Faculty cards preserve academic information without clickable professor profile links");
    ok(supervision.emailLinks === 0 && !supervision.displayedEmails,
      "Supervision section exposes no faculty email addresses");
    ok(supervision.colors.length === 2 && supervision.colors[0] !== supervision.colors[1] &&
      supervision.colors.every(color => color !== "rgba(0, 0, 0, 0)"),
      "Supervisor names have distinct visible blue and green backgrounds");
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    ok(!!policy && policy.includes("connect-src 'self' https://api.github.com") && policy.includes("frame-src https://giscus.app") && policy.includes("object-src 'none'"), "Production browser policy limits external APIs and embedded frames to approved GitHub and giscus hosts");
    ok(!!policy && /script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/.test(policy), "Inline structured data is hash-pinned, not broadly executable");
    ok(!policy.split("; ").find(part => part.startsWith("script-src "))?.includes("'unsafe-inline'"), "Production CSP rejects arbitrary inline JavaScript");
    ok(await page.locator('meta[name="referrer"]').getAttribute("content") === "no-referrer", "External visitors' browsing path is not leaked via Referrer header");
    const externalSafety = await page.locator('a[target="_blank"]').evaluateAll(links => links.every(node => node.rel.includes("noopener") && node.rel.includes("noreferrer")));
    ok(externalSafety, "All externally opened homepage links are protected against tabnabbing");
    await page.evaluate(() => {
      const script = document.createElement("script");
      script.textContent = "document.documentElement.dataset.cspProbe = 'unsafe'";
      document.body.appendChild(script);
      script.remove();
    });
    ok(await page.evaluate(() => !document.documentElement.dataset.cspProbe), "Chromium CSP blocks simulated inline script injection");
    const primaryNavigation = page.getByRole("navigation", {name: "Primary navigation"});
    ok(await primaryNavigation.getByRole("link").count() === 8, "Top navigation contains eight entries including the new Notes article");
    ok(await primaryNavigation.getByRole("link", {name: "Recognition", exact: true}).count() === 0, "Recognition does not appear in the top desktop navigation");
    ok(await primaryNavigation.getByRole("link", {name: "Projects", exact: true}).count() === 0, "Projects does not appear in the top desktop navigation");
    ok(await page.getByText(/A Nepalese 🇳🇵 PhD scholar at Beihang University/).count() === 1, "Homepage introduces the researcher with academic and international experience");
    const intro = page.locator(".hero-description");
    ok((await intro.innerText()).includes("over 10 countries"), "English biography includes international academic representation");
    await page.getByRole("group", {name:"Introduction language"}).getByRole("button", {name:"नेपाली"}).click();
    ok(await intro.getAttribute("lang") === "ne" && (await intro.innerText()).includes("१० भन्दा बढी देश"), "Nepali biography displays from its local language control");
    await page.getByRole("group", {name:"Introduction language"}).getByRole("button", {name:"中文"}).click();
    ok(await intro.getAttribute("lang") === "zh-CN" && (await intro.innerText()).includes("十多个国家"), "Chinese biography displays independently of navigation locale");
    await page.getByRole("group", {name:"Introduction language"}).getByRole("button", {name:"English"}).click();
    ok(await intro.getAttribute("lang") === "en", "Biography returns to English without navigating");
    ok(!(await page.locator(".hero-description").innerText()).includes("Chandan Kumar Sah"), "Name appears in H1, not redundantly in the introduction");
    ok(await page.getByText("Advancing reliable AI through uncertainty, evidence, and verification.").count() === 1, "Homepage has new research-led headline");
    ok((await page.locator(".portrait-research-number").innerText()).trim() === "18+", "Research record presents the supported 18+ scholarly-work count");
    ok(await page.locator(".portrait-research-record").getAttribute("href") === "#/publications", "Research-output summary links to source-backed publication records");
    ok((await page.locator(".portrait-research-record").innerText()).includes("18+"), "Research highlight displays 18+ catalogued works");
    ok((await page.locator(".portrait-research-record").innerText()).includes("Research works"), "Research highlight uses a concise academically careful label");
    ok(await page.locator(".portrait-research-record small").count() === 0, "Portrait research highlight has no publication-type caption");
    ok(await page.locator(".portrait-highlight-list li").count() === 6, "Portrait displays six compact academic highlights");
    ok((await page.locator(".portrait-highlight-list").innerText()).includes("2nd Place (Graduate) · ACM SRC, ASE 2025"), "ACM ASE 2025 Graduate SRC second-place award is present");
    ok(await page.locator(".portrait-highlight-list").innerText().then(t=>t.includes("Excellent Paper · AUA Postgraduate Forum")), "AUA highlight preserves actual Excellent Paper designation");
    ok(await page.locator(".portrait-highlight-list").innerText().then(t=>t.includes("Scholarships · 2 CSC + Belt and Road")), "Scholarships are not mislabeled as three identical CSC grants");
    ok(await page.locator(".portrait-highlight-list sup").count() === 0, "Portrait honors show no ECIR dagger markers");
    ok(await page.locator(".portrait-highlights-note").count() === 0, "No ECIR verification footnote appears under portrait");
    ok(await page.getByRole("link",{name:"Recognition details"}).getAttribute("href") === "#/recognition", "Portrait highlights link to existing Recognition page");
    ok(await page.locator(".publication-list .publication-row").count() === 6, "Homepage features four 2027 acceptances, CCS and the autonomous-vehicle preprint");
    ok(await page.locator(".news-preview-card").count() === 4, "All four recent acceptance announcements are visible on the homepage");
    for (const title of ["Know When Not to Answer", "Imperfective Uncertainty", "Beyond Self-Knowledge", "Knowing When AI Should Defer"]) {
      ok((await page.locator(".news-preview-grid").innerText()).includes(title), "Homepage announcement: " + title);
      ok((await page.locator(".publication-list").innerText()).includes(title), "Homepage publication: " + title);
    }
    ok((await page.locator(".publication-list").innerText()).includes("Advancing Autonomous Vehicle Intelligence"), "Autonomous-vehicle paper is visible among featured publications");
    ok((await page.locator(".supervisor-profile-green").innerText()).includes("Assistant Professor"), "Xiaoli Lian's owner-updated title is Assistant Professor");
        const beihangSpotlight = page.locator(".home-campus-feature");
    ok(await beihangSpotlight.count() === 1, "Homepage contains a compact October 2026 Beihang campus spotlight");
    ok((await beihangSpotlight.innerText()).includes("An AI Explorer’s Research Journey"), "Home spotlight uses original AI Explorer research-journey theme");
    ok(await beihangSpotlight.getByRole("img").count() === 1, "Homepage feature photograph has accessible image");
    ok(await beihangSpotlight.getByRole("link", {name:"Read full story"}).getAttribute("href") === "#/news?story=beihang-ai-explorer", "Homepage spotlight links directly to expanded October story");
    ok(await beihangSpotlight.locator(".home-campus-original").count() === 0, "Homepage removes redundant Chinese title beneath English heading");
    ok(await beihangSpotlight.locator(".home-campus-citation").count() === 0, "Homepage removes redundant photo source disclaimer");
    ok(await beihangSpotlight.getByRole("img").evaluate(el => el.complete && el.naturalWidth > 0), "Optimized Beihang photograph loads from site assets");
    await page.screenshot({path: path.join(directory, "home-desktop.png"), fullPage: true});
    await auditA11y(page, "home-desktop");
    await beihangSpotlight.getByRole("link", {name:"Read full story"}).click();
    ok(new URL(page.url()).hash === "#/news?story=beihang-ai-explorer", "Click Read full story opens deep-linked October feature");
    ok(await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().locator("details.news-story-details").evaluate(node=>node.open), "Deep-linked October story opens automatically");
    ok(await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().locator(".news-feature-photo img").isVisible(), "Large campus photograph is visible within opened story");
    await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().locator(".news-feature-photo img").evaluate(img=>img.decode());
    ok(await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().locator(".news-feature-photo img").evaluate(img=>img.naturalWidth>0), "Opened photo loads successfully");
    ok(await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().getByRole("link", {name:"View original full-resolution Beihang exhibition photograph"}).getAttribute("href") === "/rocky_202x/assets/beihang-ai-explorer-oct-2026-original.jpg", "Expanded photo links to unchanged full-resolution original");
    await page.screenshot({path:path.join(directory,"beihang-october-story-expanded.png"),fullPage:true});


    // Skip-link must not replace the HashRouter route with #main-content.
    await page.goto(url("/publications"), {waitUntil: "domcontentloaded"});
    const publicationText=await page.locator(".publication-list").innerText();
    ok(publicationText.includes("ASE 2025 — Student Research Competition"), "ASE 2025 publication displays official SRC track rather than Doctoral Symposium");
    ok(publicationText.includes("ICCV 2025") && publicationText.includes("CVPR 2025"), "ICCV and CVPR retain clean academic-paper venue labels");
    ok(!(await page.locator(".ranking-note").innerText()).includes("workshop paper"), "Ranking note uses concise special-track language");
    await page.goto(url("/service"), {waitUntil: "domcontentloaded"});
    const reviewerNames=await page.locator(".service-columns .quiet-list").first().innerText();
    ok(!reviewerNames.split("\\n").includes("ASE"), "ASE is not listed as a reviewing role");
    ok(["ACL ARR","AAMAS","IASEAI"].every(name=>reviewerNames.includes(name)), "Reviewer list includes ACL ARR, AAMAS, and IASEAI");
    const reviewerRows = page.locator(".review-venue-row");
    ok(await reviewerRows.count() === 14, "Reviewer service preserves nine conferences and five journals");
    const toisRow = reviewerRows.filter({hasText:"ACM Transactions on Information Systems (TOIS)"});
    ok(await toisRow.count() === 1, "TOIS appears once in reviewer journals");
    ok(await toisRow.locator(".review-venue-years").innerText() === "2026", "TOIS reviewer year is 2026");
    ok(await toisRow.locator("a.review-venue-label").getAttribute("href") === "https://dl.acm.org/loi/tois", "TOIS links to the official ACM Digital Library journal");
    ok(await toisRow.locator("a.review-venue-label .review-venue-mark-acm img").count() === 1, "Official ACM association mark is clickable with TOIS");
    ok(await page.locator(".review-venue-mark-acm img").count() === 2, "Only ACM journals use the locally stored ACM association mark");
    ok(await page.locator(".review-venue-row a.review-venue-label .review-venue-mark").count() === 14, "All 14 reviewer venue badges are included in accessible official-site links");
    ok(await page.locator(".membership-item").count() === 4, "Four professional memberships are displayed");
    const sigsoft = page.locator(".membership-item").filter({hasText:"ACM SIGSOFT"});
    ok(await sigsoft.count() === 1 && (await sigsoft.innerText()).includes("Dec 2026 – Present"), "SIGSOFT membership with December 2026 start date");
    ok(await sigsoft.locator(".membership-logo").getAttribute("href") === "https://www.sigsoft.org/", "SIGSOFT links to official site");
    await sigsoft.locator("img").scrollIntoViewIfNeeded();
    await sigsoft.locator("img").evaluate(img => img.decode());
    ok(await sigsoft.locator("img").evaluate(img => img.naturalWidth > 0), "Locally stored SIGSOFT logo loads");
    ok(await page.locator(".review-venue-note, .review-venue-mark-note").count() === 0, "Unnecessary reviewer disclaimers are absent");
    await page.screenshot({path:path.join(directory, "reviewer-roles-desktop.png"),fullPage:true});
    await page.goto(url("/cv/education"), {waitUntil: "domcontentloaded"});
    // Hash-only route transitions retain the previously clicked link’s focus.
    // Focus the first keyboard shortcut explicitly before exercising Enter.
    await page.locator(".skip-link").focus();
    ok(await page.evaluate(() => document.activeElement?.classList.contains("skip-link") === true), "Skip-to-content link can receive keyboard focus");
    await page.keyboard.press("Enter");
    ok(new URL(page.url()).hash === "#/cv/education", "Skip link preserves the active HashRouter route");
    ok(await page.evaluate(() => document.activeElement?.id === "main-content"), "Skip link moves focus to main content");
    await page.goto(url("/cv"), {waitUntil: "domcontentloaded"});
    ok(await page.locator("a.cv-layer-card").count() === 5, "CV overview has five interactive section cards");
    ok(await page.locator('a.cv-layer-card[href="#/recognition"]').count() === 1, "CV Recognition section reuses the existing Recognition route");
    ok(await page.locator('a.cv-layer-card[href="#/projects"]').count() === 1, "CV Projects section links to the existing Projects route");
    await page.locator('a.cv-layer-card[href="#/projects"]').click();
    ok(new URL(page.url()).hash === "#/projects", "CV Projects card opens the existing Projects directory");
    ok(await page.locator(".public-project-card").count() > 0, "Projects directory retains project cards");
    ok(await page.locator(".public-project-card:not(.ongoing-project-card)").count() === 9, "Public research section retains nine original repository entries");
    ok(await page.locator(".ongoing-project-card").count() === 5, "Five appropriately labeled private research previews appear");
    ok(await page.locator(".ongoing-project-card a").count() === 0, "No private research preview exposes a GitHub link");
    ok(await page.locator(".ongoing-project-card").first().getByText("Private research · Code not public").isVisible(), "Private work explicitly does not promise public code");
    const openCoderCard = page.locator(".public-project-card").filter({has:page.getByRole("heading",{name:"OpenCoder",exact:true})});
    ok(await openCoderCard.getByText("Code release coming soon").count() === 1, "OpenCoder public-repository action is replaced with coming soon");
    ok(await openCoderCard.locator("a.project-repo-link").count() === 0, "OpenCoder does not display a misleading direct code-release action");
    await page.getByRole("button",{name:"Trustworthy AI",exact:true}).click();
    ok(await page.locator(".ongoing-project-card").count() === 2, "Trustworthy AI filter shows NMI and U-FLOW as private previews");
    ok(await page.getByRole("heading",{name:"NMI · Epistemic Conservation"}).count() === 1, "NMI remains when Trustworthy AI is selected");
    ok(await page.getByRole("heading",{name:"U-FLOW"}).count() === 1, "U-FLOW is included when Trustworthy AI is selected");
    await page.getByRole("button",{name:"All projects",exact:true}).click();
    await auditA11y(page,"projects-with-private-previews");
    await page.screenshot({path:path.join(directory,"projects-desktop.png"),fullPage:true});
    ok(await page.getByRole("navigation", {name: "Projects breadcrumb"}).getByRole("link", {name: /Back to CV/}).getAttribute("href") === "#/cv", "Projects provides a breadcrumb back to CV");
    await page.goto(url("/cv"), {waitUntil:"domcontentloaded"});
    await page.locator('a.cv-layer-card[href="#/recognition"]').click();
    ok(new URL(page.url()).hash === "#/recognition", "CV Recognition card navigates to existing Recognition page");
    const backToCv = page.getByRole("navigation", {name: "Recognition breadcrumb"}).getByRole("link", {name: /Back to CV/});
    ok(await backToCv.getAttribute("href") === "#/cv", "Recognition breadcrumb provides a route back to CV");
    ok(await page.getByRole("link", {name: "Explore the Awards & Appreciation archive"}).count() === 1, "Recognition keeps Awards & Appreciation click-through");
    ok(await page.getByRole("heading", {name: "Selected talks"}).count() === 1, "Recognition keeps selected academic talks");
    await page.goto(url("/cv"), {waitUntil: "domcontentloaded"});
    ok(await page.locator(".cv-education-row").count() === 0, "CV overview does not expose degree details");
    await page.screenshot({path: path.join(directory, "cv-overview-desktop.png"), fullPage: true});
    await auditA11y(page, "cv-overview");

    await page.getByRole("link", {name: /Education.*3 degrees/i}).click();
    ok(new URL(page.url()).hash === "#/cv/education", "CV Education entry navigates correctly");
    ok(await page.locator(".cv-education-row").count() === 3, "Education displays the three degrees");
    const degreeCopy = await page.locator(".cv-education-list").innerText();
    ok(!/2025|2022|2018|present|Previous degree/i.test(degreeCopy), "University degree timeline hides all date and period labels");
    ok(degreeCopy.includes("Ph.D. · In progress"), "Date-free doctorate still shows ongoing enrollment");
    ok(await page.locator(".cv-school-card").count() === 4, "Education displays four original schools");
    await auditA11y(page, "cv-education");

    await page.goto(url("/awards"), {waitUntil: "domcontentloaded"});
    ok(await page.locator(".award-archive-card").count() === 62, "Awards archive preserves 62 records");
    await page.getByRole("searchbox", {name: "Search archived awards"}).fill("xyz-no-results-portfolio-audit");
    ok(await page.getByText("No records match these filters.").isVisible(), "Awards shows useful no-results state");
    await page.getByRole("button", {name: /Clear all filters/}).click();
    ok(await page.locator(".award-archive-card").count() === 62, "Awards reset restores the archive");
    await auditA11y(page, "awards");

    await page.goto(url("/news"), {waitUntil: "domcontentloaded"});
    ok(await page.locator(".news-entry").count() === 16, "News retains historical items and includes all four 2027 acceptances");
    ok((await page.locator(".news-entry h3").first().innerText()).includes("Know When Not to Answer"), "December 2026 acceptance announcements precede October feature");
    ok(await page.locator(".news-feature-photo img").count() === 1, "News retains one campus photo, inside story details");
    ok(!(await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().locator(".news-feature-photo img").isVisible()), "News photograph stays hidden until Read full story is opened");
    await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().locator("details.news-story-details > summary").click();
    ok(await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().locator(".news-feature-photo img").isVisible(), "Read full story expands to reveal the Beihang photograph");
    await page.locator(".news-feature-photo img").evaluate(img=>img.decode());
    ok(await page.locator(".news-feature-photo img").evaluate(el => el.complete && el.naturalWidth > 0), "News photograph loads successfully");
    ok((await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().innerText()).includes("Beihang University campus display · October 2026"), "Expanded story includes concise campus photo caption");
    ok(!(await page.locator(".news-entry").filter({hasText:"Featured in Beihang"}).first().innerText()).includes("Photograph supplied by the researcher. October 2026"), "Removed verbose photo date disclaimer");
    await page.getByRole("button", {name: "2024", exact: true}).click();
    ok(await page.locator(".news-entry").count() > 0 && await page.locator(".news-entry").count() < 12, "News year filter works");

    await page.goto(url("/connect"), {waitUntil: "domcontentloaded"});
    const support = page.locator(".support-disclosure");
    ok(await support.count() === 1, "Optional support appears as one small disclosure, not a full-width fundraising panel");
    ok(await support.evaluate(node => !node.open), "Support details are collapsed by default");
    ok(await support.evaluate(node => node.getBoundingClientRect().width <= 375), "Collapsed support remains compact on desktop");
    ok(await support.evaluate(node => Math.abs(node.getBoundingClientRect().right - node.parentElement.getBoundingClientRect().right) < 3), "Support aligns with lower right of Opportunities content");
    ok(await page.getByRole("textbox", {name: "PayPal support email address"}).count() === 0, "Payment fields are hidden until explicitly expanded");
    ok(await page.getByRole("img",{name:"WeChat Pay receiving QR code supplied by the researcher"}).count() === 0, "WeChat QR remains hidden in collapsed support disclosure");
    await auditA11y(page, "opportunities-collapsed");
    await support.locator("summary").click();
    ok(await support.evaluate(node => node.open), "Support expands using native disclosure interaction");
    ok(await page.getByRole("textbox", {name: "PayPal support email address"}).inputValue() === "sahchandan98@gmail.com", "PayPal contact remains accurate after expansion");
    ok(await page.getByRole("textbox", {name: /Google Pay contact email address/}).inputValue() === "sahchandan98@gmail.com", "Google Pay inquiry email remains accurate after expansion");
    ok(await page.getByText(/An email address is not a universal Google Pay transfer ID/).isVisible(), "Expanded support preserves recipient-verification warning");
    const wechatQr = page.getByRole("img",{name:"WeChat Pay receiving QR code supplied by the researcher"});
    ok(await wechatQr.isVisible(), "WeChat personal receiving code appears when user expands support");
    ok(await wechatQr.getAttribute("viewBox") === "0 0 45 45", "WeChat QR vector has correct module geometry");
    ok(await page.getByText("Rocky 文浩 (***R)").isVisible(), "Recipient identity is shown alongside QR");
    ok(await page.getByText(/Check the recipient shown inside WeChat Pay/).isVisible(), "WeChat transfer includes explicit recipient verification");
    await auditA11y(page, "opportunities-expanded");
    await page.screenshot({path: path.join(directory, "opportunities-support-desktop.png"), fullPage: true});
    await support.locator("summary").click();
    ok(await support.evaluate(node => !node.open), "Support closes cleanly again");

    await page.goto(url("/service"), {waitUntil:"domcontentloaded"});
    const wosLinks = page.getByRole("link", {name:"Web of Science Researcher Profile"});
    ok(await wosLinks.count() >= 1, "Academic service provides the Web of Science Researcher Profile");
    ok((await wosLinks.first().getAttribute("href")) === "https://www.webofscience.com/wos/author/record/JVY-7383-2024", "Web of Science direct profile link uses the author-provided ResearcherID");
    ok(await page.getByText("Web of Science ResearcherID: JVY-7383-2024").count() === 1, "ResearcherID is visible as a distinct scholarly identifier");

    for (const width of [320, 375, 390, 768, 1024]) {
      await page.setViewportSize({width, height: 844});
      for (const route of ["/", "/cv", "/cv/education", "/cv/skills", "/service", "/news", "/awards", "/connect"]) {
        await page.goto(url(route), {waitUntil: "domcontentloaded"});
        await page.locator("main h1").first().waitFor();
        const info = await dimensions(page);
        ok(info.scroll <= info.inner + 2, route + " has no horizontal overflow at " + width + "px (" + info.scroll + "/" + info.inner + ")");
      }
    }
    for (const width of [320, 390]) {
      await page.setViewportSize({width, height: 844});
      await page.goto(url("/connect"), {waitUntil: "domcontentloaded"});
      const compact = page.locator(".support-disclosure");
      ok(await compact.evaluate(node => !node.open), "Compact support defaults closed at " + width + "px");
      await compact.locator("summary").focus();
      await page.keyboard.press("Enter");
      ok(await compact.evaluate(node => node.open), "Keyboard Enter opens support at " + width + "px");
      const size = await dimensions(page);
      ok(size.scroll <= size.inner + 2, "Expanded support has no horizontal overflow at " + width + "px");
      await auditA11y(page, "support-mobile-expanded-" + width);
      if (width === 390) await page.screenshot({path:path.join(directory,"opportunities-support-mobile.png"),fullPage:true});
      await page.keyboard.press("Enter");
      ok(await compact.evaluate(node => !node.open), "Keyboard Enter closes support at " + width + "px");
    }
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(url("/"), {waitUntil: "domcontentloaded"});
    await page.screenshot({path: path.join(directory, "home-mobile.png"), fullPage: true});
    const menu = page.getByRole("button", {name: "Open navigation"});
    await menu.click();
    ok(await page.getByRole("navigation", {name: "Mobile navigation"}).isVisible(), "Mobile menu opens");
    ok(await page.getByRole("navigation", {name: "Mobile navigation"}).getByRole("link", {name: "Recognition", exact: true}).count() === 0, "Recognition absent from mobile menu");
    ok(await page.getByRole("navigation", {name: "Mobile navigation"}).getByRole("link", {name: "Projects", exact: true}).count() === 0, "Projects absent from mobile menu");
    await page.keyboard.press("Escape");
    ok(await page.getByRole("navigation", {name: "Mobile navigation"}).count() === 0, "Escape closes mobile menu");
    ok(await menu.evaluate(node => document.activeElement === node), "Escape returns keyboard focus to menu button");
    await menu.click();
    await page.getByRole("navigation", {name: "Mobile navigation"}).getByRole("link", {name: "CV", exact: true}).click();
    ok(new URL(page.url()).hash === "#/cv", "Mobile navigation opens CV");
    ok(await page.getByRole("navigation", {name: "Mobile navigation"}).count() === 0, "Mobile menu closes after route selection");

    const darkMode = page.getByRole("button", {name: "Switch to dark mode"});
    await darkMode.click();
    // Wait for browser paint and any requested colour/font transitions before axe.
    await page.waitForTimeout(300);
    ok(await page.locator("html.dark").count() === 1, "Dark mode toggle applies theme");
    await page.screenshot({path: path.join(directory, "cv-mobile-dark.png"), fullPage: true});
    await auditA11y(page, "cv-mobile-dark");

    // Validate real i18n behavior, including refresh, data filters and mobile layout.
    const languageButton = page.getByRole("button", {name: "Switch website to Simplified Chinese"});
    await languageButton.click();
    await page.waitForFunction(() => document.documentElement.lang === "zh-CN");
    await page.waitForTimeout(300);
    ok(await page.getByRole("heading", {name: "学术履历与技能"}).count() === 1, "CV title switches into natural Simplified Chinese");
    ok(await page.getByRole("button", {name: "切换网站语言为英语"}).count() === 1, "Language switch labels its next action accessibly in Mandarin");
    ok(await page.evaluate(() => localStorage.getItem("portfolio-language") === "zh-CN"), "Mandarin preference saved");
    await page.goto(url("/"), {waitUntil:"domcontentloaded"});
    ok(await page.locator(".supervisor-name").allTextContents().then(names => names.join(",") === "张莉,连小利"), "Home displays supervisors' actual Chinese names in Mandarin");
    ok(await page.locator(".home-supervision .beihang-emblem").getAttribute("alt") === "北京航空航天大学校徽", "Chinese-language homepage displays correct Beihang seal description");
    ok((await page.locator(".supervision-affiliation").innerText()) === "北京航空航天大学 · 计算机学院 · 软件工程研究所 · 中国北京", "Chinese homepage displays Beihang computer science school and software engineering institute");
    const chineseSupervisorCards = await page.locator(".home-supervision-profiles .supervisor-profile").evaluateAll(cards =>
      cards.map(card => ({
        tag: card.tagName,
        href: card.getAttribute("href"),
        role: card.querySelector(".supervisor-profile-info")?.textContent?.trim(),
      })));
    ok(chineseSupervisorCards.length === 2 &&
      chineseSupervisorCards.every(card => card.tag === "DIV" && card.href === null) &&
      chineseSupervisorCards[0].role === "教授" && chineseSupervisorCards[1].role === "助理研究员" &&
      await page.locator(".home-supervision a, .home-supervision [role='link'], .home-supervision button").count() === 0,
      "Chinese supervisor cards retain roles and names without any clickable faculty profile links");
    ok(await page.getByText(/来自尼泊尔 🇳🇵，现为北京航空航天大学博士研究生/).count() === 1, "Mandarin homepage uses formal name-free third-person biography");
    ok(!(await page.locator(".hero-description").innerText()).includes("Chandan Kumar Sah"), "Mandarin biography does not redundantly repeat the H1 name");
    ok((await page.locator(".portrait-research-record").innerText()).includes("科研成果"), "Research works highlight has authored Mandarin translation");
    ok(!(await page.locator(".portrait-research-record").innerText()).includes("预印本"), "Mandarin portrait highlight stays concise and does not list publication categories");
    ok(await page.locator(".portrait-highlight-list li").count() === 6, "Mandarin homepage preserves six academic highlights");
    ok((await page.locator(".portrait-highlight-list").innerText()).includes("ASE 2025 ACM 学生研究竞赛研究生组二等奖（第二名）"), "Mandarin ACM SRC ranking is correctly localized");
    ok(await page.locator(".portrait-highlight-list").innerText().then(t=>t.includes("亚洲大学联盟研究生论坛优秀论文奖")), "Mandarin award highlight correctly describes AUA Excellent Paper distinction");
    await page.goto(url("/connect"), {waitUntil:"domcontentloaded"});
    ok(await page.locator(".support-disclosure").evaluate(node => !node.open), "Mandarin research support remains discreet by default");
    ok((await page.locator(".support-disclosure summary").textContent()).includes("支持开放、负责任的人工智能研究"), "Compact support title translated into mainland Mandarin");
    await page.locator(".support-disclosure summary").click();
    ok(await page.locator(".support-disclosure").evaluate(node => node.open), "Chinese support expands on demand");
    ok(await page.getByRole("img",{name:"研究者提供的微信支付个人收款二维码"}).isVisible(), "Mandarin WeChat QR accessibility label translated");
    ok(await page.getByText(/转账前请在微信支付中核对收款方身份/).isVisible(), "Mandarin recipient verification warning visible");
    ok(await page.getByRole("textbox",{name:"PayPal support email address"}).count() === 0, "Chinese PayPal accessibility label replaces English label");
    await page.locator(".support-disclosure summary").click();
    await page.goto(url("/cv"), {waitUntil:"domcontentloaded"});
    await page.screenshot({path: path.join(directory, "cv-mobile-zh-dark.png"), fullPage: true});
    await auditA11y(page, "cv-mobile-zh-dark");

    const cnRoutes = [
      ["/research","研究方向与项目"], ["/publications","学术成果"],
      ["/projects","科研项目"], ["/service","学术服务"],
      ["/recognition","荣誉与学术交流"], ["/awards","荣誉与表彰"],
      ["/news","新闻与科研里程碑"], ["/notes","关于未知的笔记"],
      ["/notes/essays/the-boy-from-nepal-who-refused-to-stop-dreaming","那个不愿停止梦想的尼泊尔男孩"], ["/notes/essays/the-experiments-that-failed","那些失败的实验，以及它们教会我的事"], ["/notes/essays/what-does-it-mean-to-be-a-scientist-in-the-age-of-ai","在 AI 时代，成为科学家意味着什么？"], ["/notes/essays/why-i-choose-to-study-uncertainty","我为什么选择研究不确定性"], ["/notes/essays/dear-younger-me-success-is-not-what-you-think","致年少的自己：成功并不是你想象的那样"], ["/notes/essays/when-ai-says-i-know","当 AI 说“我知道”，我们应该相信吗？"],  ["/notes/are-we-asking-the-right-questions","我们是否提出了正确的问题？"], ["/notes/ten-rules-phd-research-ai","热爱未知"], ["/connect","合作机会与科研支持"],
      ["/cv","学术履历与技能"], ["/cv/education","教育经历"],
      ["/cv/skills","科研与技术能力"], ["/cv/languages","编程语言与交流语言"]
    ];
    for (const [route, expected] of cnRoutes) {
      // Embedded discussions keep remote requests active; audit application readiness, not global network idleness.
      await page.goto(url(route), {waitUntil: "domcontentloaded"});
      await page.locator("main h1").first().waitFor();
      const actual = await page.locator("main h1").first().textContent();
      ok(actual.trim() === expected, "Mandarin heading for " + route + ": " + actual.trim());
      ok(await page.evaluate(() => document.documentElement.lang) === "zh-CN", "Mandarin preference persists across " + route);
    }
    await page.goto(url("/projects"), {waitUntil: "domcontentloaded"});
    ok(await page.locator(".ongoing-project-card").count() === 5, "Mandarin Projects page preserves five research previews");
    ok((await page.locator(".ongoing-project-card").first().innerText()).includes("私人研究 · 代码暂不公开"), "Private code status translated into Mandarin without promise of publication");
    ok((await page.locator(".project-overview").innerText()).includes("项研究预览"), "Filtered private-research count localized in Mandarin");
    await page.goto(url("/news"), {waitUntil: "domcontentloaded"});
    ok(await page.locator(".news-entry").count() === 16, "All sixteen news items appear in Chinese and include the four new announcements");
    ok((await page.locator(".news-entry h3").first().textContent()).includes("获 EAAI-27 录用"), "Latest acceptance headline translated into Mandarin");
    const campusStoryZh = page.locator(".news-entry").filter({hasText:"北航校园"}).first();
    await campusStoryZh.locator(".news-story-details summary").click();
    ok(await campusStoryZh.locator(".news-feature-photo img").isVisible(), "Chinese Read full story opens exhibition photograph");
    ok((await campusStoryZh.locator(".news-feature-photo figcaption").innerText()).includes("北京航空航天大学校园展板"), "Chinese exhibition photo caption is localized");
    ok((await campusStoryZh.locator(".news-story-body p").first().textContent()).includes("人工智能探索者"), "Full October Beihang feature has natural Mandarin translation");

    await page.goto(url("/awards"), {waitUntil: "domcontentloaded"});
    ok(await page.locator(".award-archive-card").count() === 62, "All 62 awards survive Mandarin localization");
    await page.getByRole("combobox", {name: "按类别筛选档案"}).selectOption("Scholarships & fellowships");
    const scholarshipCount = await page.locator(".award-archive-card").count();
    ok(scholarshipCount > 0 && scholarshipCount < 62, "Chinese award category filter retains its stable data key");
    await page.getByRole("searchbox", {name: "搜索荣誉档案"}).fill("中国政府");
    ok(await page.locator(".award-archive-card").count() >= 1, "Award search finds translated Chinese titles");
    await page.screenshot({path: path.join(directory, "awards-mobile-zh.png"), fullPage: true});

    for (const width of [320,390,768,1024,1440]) {
      await page.setViewportSize({width,height:844});
      for (const route of ["/","/cv","/cv/education","/cv/skills","/awards","/news","/connect"]) {
        await page.goto(url(route), {waitUntil:"domcontentloaded"});
        await page.locator("main h1").first().waitFor();
        const dims = await dimensions(page);
        ok(dims.scroll <= dims.inner + 2, "Mandarin " + route + " avoids horizontal overflow at " + width + "px");
      }
    }
    await page.setViewportSize({width:390,height:844});
    await page.goto(url("/research"), {waitUntil:"domcontentloaded"});
    ok(await page.evaluate(() => localStorage.getItem("portfolio-language")) === "zh-CN", "Language preserved on reload");
    ok((await page.title()).startsWith("研究方向"), "Chinese document title and SEO metadata update");
    await page.getByRole("button", {name:"切换网站语言为英语"}).click();
    await page.waitForFunction(() => document.documentElement.lang === "en");
    ok(await page.locator("main h1").textContent() === "Research & projects", "English source restored without losing navigation state");
    ok(await page.evaluate(() => localStorage.getItem("portfolio-language")) === "en", "Returning to English persists");

    // A shareable link must beat prior preferences and preserve hash routes.
    await page.goto(BASE + "?campaign=academic&lang=zh-CN#/cv/education", {waitUntil:"domcontentloaded"});
    ok(await page.evaluate(() => document.documentElement.lang === "zh-CN"), "Explicit shared Chinese deep link overrides saved English");
    ok((await page.locator("main h1").textContent()).trim() === "教育经历", "Shared Chinese URL opens the requested CV education route");
    await page.getByRole("button", {name:"切换网站语言为英语"}).click();
    ok(await page.evaluate(() => document.documentElement.lang === "en"), "Shared link can switch back to English");
    ok(new URL(page.url()).searchParams.get("campaign") === "academic", "Language switch preserves unrelated query parameters");
    ok(new URL(page.url()).searchParams.get("lang") === "en", "Language switch writes an explicit shareable English URL");
    ok(new URL(page.url()).hash === "#/cv/education", "Language switch preserves the deep route hash");
    await page.goto(BASE + "?lang=zh-CN#/news", {waitUntil:"domcontentloaded"});
    ok(await page.evaluate(() => document.documentElement.lang === "zh-CN"), "Chinese share URL reloads correctly");
    ok((await page.locator("main h1").textContent()).trim() === "新闻与科研里程碑", "Chinese news deep link retains full translation");


    ok(scriptErrors.length === 0, "No uncaught browser JavaScript errors: " + scriptErrors.slice(0, 3).join(" | "));
    ok(brokenOwnAssets.length === 0, "No 404/500 responses for first-party assets: " + brokenOwnAssets.slice(0, 3).join(" | "));
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(directory, "audit.json"), JSON.stringify({base:BASE,issues,observations},null,2));
  console.log("Browser audit: "+observations.length+" checks, "+issues.length+" failures.");
  if (issues.length) { console.error(issues.join("\n")); process.exit(1); }
})().catch(err => { console.error("AUDIT_CRASH",err); process.exit(2); });

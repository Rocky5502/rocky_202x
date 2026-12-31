import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BrainCircuit, BriefcaseBusiness, Check, ClipboardCheck, ClipboardCopy, Code2, Github, HeartHandshake, ChevronDown, Award, BookOpenCheck, GraduationCap, Medal, UsersRound, Mail, Menu, Moon, Scale, ShieldCheck, Sun, X } from "lucide-react";
import portrait from "@/assets/portrait.jpg";
import iaseaiLogo from "@/assets/associations/iaseai.png";
import acmLogo from "@/assets/associations/acm.svg";
import sigsoftLogo from "@/assets/associations/sigsoft.png";
import {
  identity, publications, researchAreas, academicService, reviewVenueDetails, conferenceRankings, rankingSources,
  selectedTalks, type Publication,
} from "@/data/portfolio";
import { publicProjects, publicProjectUrl, ongoingProjects, type PublicProject, type OngoingProject } from "@/data/projects";
import { NewsPage, NewsPreview } from "@/components/NewsComponents";
import { AwardsInvitation, AwardsPage } from "@/components/AwardsComponents";
import CVPage, { CVEducationPage, CVSkillsPage, CVLanguagesPage } from "@/components/CVPage";
import ResearchRulesArticle, { researchRulesPath } from "@/components/ResearchRulesArticle";
import RightQuestionsEssay, { questionsEssayPath } from "@/components/RightQuestionsEssay";
import NotesIndex from "@/components/NotesIndex";
import ResearchEssayPage, { EssayThumbnail } from "@/components/SixResearchEssays";
import { researchEssayRoutes } from "@/data/researchEssays";
import { LanguageProvider, useLanguage } from "@/i18n/LanguageProvider";
import { opportunityTracks, researchSupport } from "@/data/opportunities";
import { wechatQrPath, wechatQrSize } from "@/data/wechatQr";
import "@/portfolio.css";

const researchIcons = [BrainCircuit, Code2, ClipboardCheck, ShieldCheck, Scale] as const;

const navigation = [
  { to: "/", label: "Home", end: true },
  { to: "/publications", label: "Publications" },
  { to: "/research", label: "Research" },
  { to: "/service", label: "Service" },
  { to: "/news", label: "News" },
  { to: "/notes", label: "Notes" },
  { to: "/connect", label: "Opportunities" },
  { to: "/cv", label: "CV" },
];

function ExternalLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}<ArrowUpRight aria-hidden="true" size={15} />
    </a>
  );
}

const routeMetadata: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Chandan Kumar Sah | Research in Reliable AI & Software Engineering",
    description: "Doctoral researcher at Beihang University studying uncertainty-aware language models, dependable AI and software engineering.",
  },
  "/publications": {
    title: "Publications | Chandan Kumar Sah",
    description: "Academic publications, preprints and forthcoming research, with source links and venue rankings.",
  },
  "/research": {
    title: "Research Directions | Chandan Kumar Sah",
    description: "Research in LLM uncertainty, AI for software engineering, software engineering for AI, trustworthy agent safety and fairness.",
  },
  "/projects": {
    title: "Open Research Projects | Chandan Kumar Sah",
    description: "Explore open research code for dependable AI agents, software testing, uncertainty and repository-level code generation.",
  },
  "/service": {
    title: "Academic Service | Chandan Kumar Sah",
    description: "Scholarly peer review, academic volunteer activities, and research community contributions.",
  },
  "/recognition": {
    title: "Recognition & Talks | Chandan Kumar Sah",
    description: "Academic recognition, a dedicated year-by-year awards archive, and selected scholarly presentations.",
  },
  "/awards": {
    title: "Awards & Appreciation | Chandan Kumar Sah",
    description: "A historical year-by-year archive of academic distinctions, scholarships, certificates, and participation records.",
  },
  "/cv": {
    title: "CV & Skills Overview | Chandan Kumar Sah",
    description: "An academic CV with Education, Research & Technical Skills, Languages, Recognition, and Open Research Projects.",
  },
  "/cv/education": {
    title: "Education & Research Schools | Chandan Kumar Sah",
    description: "Academic degrees, summer and winter research schools, and additional professional learning from the historical CV.",
  },
  "/cv/skills": {
    title: "AI & Software Engineering Skills | Chandan Kumar Sah",
    description: "Ten technical research competencies with links to public AI and software engineering research artifacts.",
  },
  "/cv/languages": {
    title: "Programming & Languages | Chandan Kumar Sah",
    description: "Programming and international communication languages from a source-conscious academic CV.",
  },
  "/news": {
    title: "News & Milestones | Chandan Kumar Sah",
    description: "Chronological academic news, research milestones, scholarly recognition, and the latest publication announcements.",
  },
  "/notes": {
    title: "Personal Research Notes | Chandan Kumar Sah",
    description: "Essays and personal reflections on scientific curiosity, uncertainty, and PhD research by Chandan Kumar Sah.",
  },
  [questionsEssayPath]: {
    title: "Are We Asking the Right Questions? | Chandan Kumar Sah",
    description: "A personal reflection dated March 25, 2026: from Nepal to academic encounters with Nobel laureates and the lifelong importance of asking better questions.",
  },
  [researchRulesPath]: {
    title: "In Love with the Unknown | My 10 Rules for PhD Research in the Age of AI | Chandan Kumar Sah",
    description: "A personal research manifesto by Chandan Kumar Sah, written in Beijing on October 15, 2026: ten rules for doing rigorous, independent PhD research in the age of AI.",
  },
  "/connect": {
    title: "Opportunities & Support | Chandan Kumar Sah",
    description: "Academic and industry research collaboration, visiting opportunities, fellowships and optional independent research support.",
  },
};
const fallbackMetadata = {
  title: "Page not found | Chandan Kumar Sah",
  description: "Browse the academic research portfolio of Chandan Kumar Sah.",
};

function RouteEffects() {
  const { pathname } = useLocation();
  const { tr, language } = useLanguage();
  useEffect(() => {
    const essay = researchEssayRoutes[pathname];
    const details = routeMetadata[pathname] ?? (essay ? {
      title: (language === "zh-CN" ? essay.zh.title : essay.title) + " | Chandan Kumar Sah",
      description: language === "zh-CN" ? essay.zh.subtitle : essay.subtitle,
    } : fallbackMetadata);
    document.title = tr(details.title);
    document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute("content", tr(details.description));
    document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.setAttribute("content", tr(details.title));
    document.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.setAttribute("content", tr(details.description));
  }, [pathname, tr, language]);
  // Keep reading position when switching language; reset only on navigation.
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]);
  return null;
}

function SiteHeader() {
  const { language, changeLanguage } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMenuLinkRef = useRef<HTMLAnchorElement>(null);
  const { pathname } = useLocation();
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const saved = window.localStorage.getItem("portfolio-theme");
    return saved === "light" || saved === "dark" ? saved : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("portfolio-theme", theme);
  }, [theme]);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    firstMenuLinkRef.current?.focus();
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="site-brand" to="/" aria-label="Chandan Kumar Sah, home">
          <span className="site-monogram" aria-hidden="true">CS</span>
          <span>Chandan Kumar Sah <span className="brand-suffix">/ Research</span></span>
        </Link>
        <nav aria-label="Primary navigation" className="desktop-navigation">
          {navigation.map(item => (
            <NavLink end={item.end} to={item.to} key={item.to} className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="nav-actions">
          <button type="button" className="language-switch" onClick={() => changeLanguage(language === "en" ? "zh-CN" : "en")}
            aria-label={language === "en" ? "Switch website to Simplified Chinese" : "Switch website to English"}
            title={language === "en" ? "简体中文" : "English"}>
            <span aria-hidden="true">{language === "en" ? "中文" : "EN"}</span>
          </button>
          <button type="button" className="icon-control" onClick={() => setTheme(t => t === "light" ? "dark" : "light")}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}>
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button ref={menuButtonRef} type="button" className="icon-control menu-control" onClick={() => setMenuOpen(o => !o)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="portfolio-mobile-navigation">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {menuOpen && <nav id="portfolio-mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation">
        {navigation.map((item, index) => <NavLink ref={index === 0 ? firstMenuLinkRef : undefined} end={item.end} to={item.to} key={item.to} onClick={() => setMenuOpen(false)} className={({isActive}) => isActive ? "mobile-nav-item active" : "mobile-nav-item"}>{item.label}</NavLink>)}
      </nav>}
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="content-wrap footer-inner">
        <div>
          <p className="footer-name">{identity.name}</p>
          <p className="footer-caption">{identity.position} · {identity.institution}</p>
        </div>
        <div className="footer-links">
          <ExternalLink href={identity.scholar}>Google Scholar</ExternalLink>
          <ExternalLink href={identity.orcid}>ORCID</ExternalLink>
          <ExternalLink href={identity.linkedin}>LinkedIn</ExternalLink>
          <ExternalLink href={identity.github}>GitHub</ExternalLink>
          <ExternalLink href={identity.webOfScienceProfile}>Web of Science Researcher Profile</ExternalLink>
          <Link to="/news">News</Link>
          <Link to="/notes">Research notes</Link>
          <Link to="/connect">Opportunities</Link>
          <Link to="/cv">CV & Skills</Link>
          <a href={`mailto:${identity.email}`}>Email</a>
        </div>
        <span className="footer-legal">© {new Date().getFullYear()} · Research and personal views are my own</span>
      </div>
    </footer>
  );
}

function PageHeading({ kicker, title, subtitle }: { kicker: string; title: string; subtitle: string }) {
  return <header className="page-heading">
    <p className="eyebrow">{kicker}</p>
    <h1>{title}</h1>
    <p className="page-intro">{subtitle}</p>
  </header>;
}

function SectionTitle({ eyebrow, title, destination, destinationLabel }: { eyebrow: string; title: string; destination?: string; destinationLabel?: string }) {
  return <div className="section-title-row">
    <div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>
    {destination && <Link className="inline-link" to={destination}>{destinationLabel ?? "View all"} <ArrowRight size={17} /></Link>}
  </div>;
}

function PublicationRow({ publication, index }: { publication: Publication; index?: number }) {
  return <article className="publication-row">
    <span className="publication-year">{publication.year}{typeof index === "number" && <span className="publication-index"> / {String(index + 1).padStart(2, "0")}</span>}</span>
    <div className="publication-body">
      <div className="metadata-line"><span>{publication.contribution ?? (publication.type === "Conference" || publication.type === "Workshop" ? "Academic paper" : publication.type === "Journal" ? "Journal article" : publication.type)}</span><span className="meta-dot" />{publication.venue}</div>
      <h3>{publication.linkKind === "venue" ? publication.title : <a href={publication.url} target="_blank" rel="noopener noreferrer">{publication.title}<ArrowUpRight className="title-arrow" size={16} aria-hidden="true" /></a>}</h3>
      {publication.status && <p className="acceptance-status">{publication.status.startsWith("Presented") ? "Presented" : "Accepted — final record pending"} · <ExternalLink href={publication.url}>Conference website</ExternalLink></p>}
      <p className="author-line">{publication.authors}</p>
      {publication.rankingVenue && publication.rankingScope && <div className="rank-line" aria-label="Conference venue ranking">
        <span className="rank-label">{publication.rankingScope === "host-only" ? "Host venue" : "Venue"}</span>
        <span className="rank-venue">{conferenceRankings[publication.rankingVenue].label}</span>
        {conferenceRankings[publication.rankingVenue].ccf && <span className="rank-chip">CCF {conferenceRankings[publication.rankingVenue].ccf}</span>}
        <span className="rank-chip">ICORE {conferenceRankings[publication.rankingVenue].icore}</span>
        {publication.rankingScope === "host-only" && <span className="rank-caveat">Host-conference classification only; not an individual-paper rating</span>}
      </div>}
      <span className="topic-tag">{publication.topic}</span>
    </div>
  </article>;
}

function ProjectCard({ project, compact = false }: { project: PublicProject; compact?: boolean }) {
  return <article className={compact ? "public-project-card compact" : "public-project-card"}>
    <div className="project-card-top">
      <span className="project-symbol" aria-hidden="true">{project.icon}</span>
      <span className="project-status">{project.stage}</span>
    </div>
    <p className="eyebrow">{project.category}</p>
    <h3>{project.name}</h3>
    <p className="project-description">{project.description}</p>
    {!compact && <p className="project-question">{project.question}</p>}
    <div className="project-tags">{project.tags.slice(0, compact ? 2 : 3).map(t => <span key={t}>{t}</span>)}</div>
    {project.release === "coming-soon"
      ? <span className="project-release-label"><Github size={15} aria-hidden="true" /> Code release coming soon</span>
      : <ExternalLink href={publicProjectUrl(project.repo)} className="project-repo-link"><Github size={15} /> View public repository</ExternalLink>}
  </article>;
}

function OngoingProjectCard({ project }: { project: OngoingProject }) {
  return <article className="public-project-card ongoing-project-card">
    <div className="project-card-top">
      <span className="project-symbol" aria-hidden="true">{project.icon}</span>
      <span className="project-status">{project.stage}</span>
    </div>
    <p className="eyebrow">{project.category}</p>
    <h3>{project.name}</h3>
    <p className="project-description">{project.description}</p>
    <p className="project-question">{project.question}</p>
    <div className="project-tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
    <span className="project-release-label"><ShieldCheck size={15} aria-hidden="true" /> Private research · Code not public</span>
  </article>;
}

function ProjectsPage() {
  const { tr } = useLanguage();
  const categories = ["All projects", "Software engineering", "Uncertainty & reasoning", "Trustworthy AI"] as const;
  const [selected, setSelected] = useState<string>("All projects");
  const visible = selected === "All projects" ? publicProjects : publicProjects.filter(p => p.category === selected);
  const ongoingVisible = selected === "All projects" ? ongoingProjects : ongoingProjects.filter(p => p.category === selected);
  return <div className="content-wrap interior-page">
    <nav className="cv-breadcrumb" aria-label="Projects breadcrumb"><Link to="/cv">← Back to CV</Link><span aria-hidden="true">/</span><span aria-current="page">Projects</span></nav>
    <PageHeading kicker="Engineering / 03" title="Research projects" subtitle="Selected open research repositories and ongoing investigations. Public code and private research previews are identified separately." />
    <div className="research-motif" aria-label="Research process: uncertainty leads to evidence, then verification and control">
      <span>01 <strong>Uncertainty</strong></span><ArrowRight size={16} aria-hidden="true" /><span>02 <strong>Evidence</strong></span><ArrowRight size={16} aria-hidden="true" /><span>03 <strong>Verification</strong></span><ArrowRight size={16} aria-hidden="true" /><span>04 <strong>Control</strong></span>
    </div>
    <div className="project-controls" role="group" aria-label="Filter projects by research topic">
      {categories.map(category => <button key={category} type="button" className={category === selected ? "project-filter selected" : "project-filter"} onClick={() => setSelected(category)} aria-pressed={category === selected}>{category}</button>)}
    </div>
    <div className="project-overview"><span><span>{visible.length}{tr("public repositories")}</span><span> · </span><span>{ongoingVisible.length}{tr("research previews")}</span></span><ExternalLink href={identity.github}>View complete GitHub profile</ExternalLink></div>
    <section className="project-directory-section" aria-labelledby="public-research-heading">
      <h2 id="public-research-heading">Public research & code</h2>
      <p>Selected public repositories. OpenCoder's curated code release is marked coming soon rather than advertised as a ready artifact.</p>
      <div className="public-project-grid">{visible.map(project => <ProjectCard project={project} key={project.repo} />)}</div>
    </section>
    {ongoingVisible.length > 0 && <section className="project-directory-section ongoing-research-section" aria-labelledby="private-research-heading">
      <h2 id="private-research-heading">Ongoing research · private</h2>
      <p>Selected research directions under active development. Code, manuscripts, and internal experiments are not publicly available through this page.</p>
      <div className="public-project-grid">{ongoingVisible.map(project => <OngoingProjectCard project={project} key={project.name} />)}</div>
    </section>}
  </div>;
}

// The introduction has its own three-language control; the rest of the site
// continues to use its established English/Simplified Chinese localization.
const homepageBiographies = {
  en: "A Nepalese 🇳🇵 PhD scholar at Beihang University and Chinese Government Scholarship recipient, he researches trustworthy AI, LLM uncertainty and software engineering. He has represented Nepal and Beihang at academic conferences and research events in over 10 countries.",
  ne: "नेपाली 🇳🇵 विद्यावारिधि शोधार्थी तथा चिनियाँ सरकारी छात्रवृत्ति प्राप्तकर्ता, उनी बेइहाङ विश्वविद्यालयमा विश्वसनीय कृत्रिम बुद्धिमत्ता, ठूला भाषा मोडेलको अनिश्चितता र सफ्टवेयर इन्जिनियरिङबारे अनुसन्धान गर्छन्। उनले १० भन्दा बढी देशका शैक्षिक सम्मेलन र अनुसन्धान कार्यक्रममा नेपाल तथा बेइहाङ विश्वविद्यालयको प्रतिनिधित्व गरेका छन्।",
  "zh-CN": "来自尼泊尔 🇳🇵，现为北京航空航天大学博士研究生、中国政府奖学金获得者，专注于可信人工智能、大语言模型不确定性与软件工程研究。曾代表尼泊尔和北航在十多个国家参加学术会议与科研交流活动。",
} as const;

type BiographyLanguage = keyof typeof homepageBiographies;
const biographyLanguages: { value: BiographyLanguage; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ne", label: "नेपाली" },
  { value: "zh-CN", label: "中文" },
];

function HeroBiography({ defaultLanguage }: { defaultLanguage: "en" | "zh-CN" }) {
  const [bioLanguage, setBioLanguage] = useState<BiographyLanguage>(defaultLanguage);
  return <div className="hero-biography" data-no-translate>
    <p className="hero-description" id="hero-introduction" lang={bioLanguage} aria-live="polite">
      {homepageBiographies[bioLanguage]}
    </p>
    <div className="hero-bio-languages" role="group" aria-label={defaultLanguage === "zh-CN" ? "个人简介语言" : "Introduction language"}>
      {biographyLanguages.map(option => <button type="button" key={option.value}
        lang={option.value} aria-pressed={bioLanguage === option.value}
        aria-controls="hero-introduction" onClick={() => setBioLanguage(option.value)}>{option.label}</button>)}
    </div>
  </div>;
}

function Home() {
  const { language } = useLanguage();
  const featured = publications.filter((paper, index) =>
    index < 5 || paper.url === "https://arxiv.org/abs/2503.06313"
  );
  return <>
    <section className="home-hero content-wrap">
      <div className="hero-copy">
        <p className="eyebrow">PhD Researcher · Software Engineering & AI</p>
        <h1>Chandan Kumar Sah<span className="hero-also">Rocky 文浩</span></h1>
        <p className="hero-lead">Advancing reliable AI through uncertainty, evidence, and verification.</p>
        <HeroBiography key={language} defaultLanguage={language}/>
        <Link className="availability-inline" to="/connect"><span className="availability-dot" aria-hidden="true" />Open to research collaborations, visiting opportunities and fellowships <ArrowRight size={14} aria-hidden="true" /></Link>
        <div className="hero-actions">
          <Link className="primary-action" to="/publications">Explore publications <ArrowRight size={16} /></Link>
          <ExternalLink href={identity.scholar} className="secondary-action">Google Scholar</ExternalLink>
          <ExternalLink href={identity.linkedin} className="secondary-action">LinkedIn</ExternalLink>
        </div>
        <div className="identity-line">
          <span>{identity.department}</span>
          <span className="meta-dot" />
          <a href={`mailto:${identity.email}`}>{identity.email}</a>
        </div>
      </div>
      <figure className="hero-portrait">
        <img src={portrait} alt="Portrait of Chandan Kumar Sah" width={520} height={620} decoding="async" loading="eager" />
        <figcaption className="portrait-caption">Research · Engineering · Public interest</figcaption>
        <div className="portrait-highlights" aria-label="Selected academic highlights">
          <p className="eyebrow">Selected highlights</p>
          <Link className="portrait-research-record" to="/publications">
            <span className="portrait-research-symbol" aria-hidden="true"><BookOpenCheck size={19} strokeWidth={1.45}/></span>
            <span className="portrait-research-number">{publications.length}+</span>
            <span className="portrait-research-description">
              <strong>Research works</strong>
            </span>
            <ArrowRight aria-hidden="true" size={15}/>
          </Link>
          <ul className="portrait-highlight-list">
            <li><Award aria-hidden="true" size={15} strokeWidth={1.6}/><span>Outstanding Reviewer · ECIR 2026</span></li>
            <li><UsersRound aria-hidden="true" size={15} strokeWidth={1.6}/><span>Senior PC · ECIR 2027</span></li>
            <li><Medal aria-hidden="true" size={15} strokeWidth={1.6}/><span>2nd Place (Graduate) · ACM SRC, ASE 2025</span></li>
            <li><BookOpenCheck aria-hidden="true" size={15} strokeWidth={1.6}/><span>Excellent Paper · AUA Postgraduate Forum</span></li>
            <li><GraduationCap aria-hidden="true" size={15} strokeWidth={1.6}/><span>Scholarships · 2 CSC + Belt and Road</span></li>
            <li><Medal aria-hidden="true" size={15} strokeWidth={1.6}/><span>Excellent International Graduate · Beihang</span></li>
          </ul>
          <Link to="/recognition" className="portrait-highlights-link">Recognition details <ArrowRight size={13} aria-hidden="true"/></Link>
        </div>
      </figure>
    </section>
    <section className="home-supervision content-wrap" aria-labelledby="home-supervision-heading">
      <div className="home-supervision-intro">
        <div className="supervision-heading-row">
          <img className="beihang-emblem"
            src={`${import.meta.env.BASE_URL}assets/beihang-university-emblem.png`}
            width={68} height={68} alt="Beihang University emblem" loading="lazy" decoding="async"/>
          <div className="supervision-heading-copy">
            <p className="eyebrow">Current doctoral studies</p>
            <h2 id="home-supervision-heading">PhD supervision</h2>
          </div>
        </div>
        <p className="supervision-affiliation">Beihang University · School of Computer Science and Engineering · Institute of Software Engineering · Beijing, China</p>
      </div>
      <div className="home-supervision-profiles">
        {/* Names and appointments intentionally displayed without faculty-site links. */}
        <div className="supervisor-profile supervisor-profile-blue">
          <span className="supervisor-name" lang={language === "zh-CN" ? "zh-CN" : "en"}>{language === "zh-CN" ? "张莉" : "Li Zhang"}</span>
          <span className="supervisor-profile-info">{language === "zh-CN" ? "教授" : "Professor"}</span>
        </div>
        <div className="supervisor-profile supervisor-profile-green">
          <span className="supervisor-name" lang={language === "zh-CN" ? "zh-CN" : "en"}>{language === "zh-CN" ? "连小利" : "Xiaoli Lian"}</span>
          <span className="supervisor-profile-info">{language === "zh-CN" ? "助理研究员" : "Assistant Professor"}</span>
        </div>
      </div>
    </section>
    <section className="home-campus-feature content-wrap section-divider" aria-labelledby="home-campus-feature-title">
      <figure className="home-campus-photo">
        <img src={`${import.meta.env.BASE_URL}assets/beihang-ai-explorer-oct-2026.webp`}
          alt="Beihang campus display featuring an AI research journey, titled 人工智能探索者的成长之路."
          loading="lazy" decoding="async" width={640} height={853}/>
        <figcaption>Beihang University · October 2026</figcaption>
      </figure>
      <div className="home-campus-copy">
        <p className="eyebrow">Beihang University · Campus spotlight · October 2026</p>
        <h2 id="home-campus-feature-title">An AI Explorer’s Research Journey</h2>
        <p>A Beihang campus exhibition panel highlights a doctoral research journey across artificial intelligence, academic publishing, international exchange and student leadership.</p>
        <Link to="/news?story=beihang-ai-explorer" className="inline-link">Read full story <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
    </section>
    <section className="home-about content-wrap section-divider">
      <div><p className="eyebrow">Research statement</p><h2>Reliable systems begin with knowing their limits.</h2></div>
      <div className="home-about-text"><p>The central research question is how uncertainty can guide evidence retrieval, verification, and decision-making in language-model systems—particularly in software engineering, where incorrect outputs can have significant consequences.</p><p>Related research examines algorithmic fairness, agent safety, and multimodal applications, connecting reproducible empirical evaluation with dependable software systems.</p><Link className="text-action" to="/research">Research directions <ArrowRight size={17} /></Link></div>
    </section>
    <section className="content-wrap" aria-label="Research Notes collection">
      <div className="home-manifesto-feature">
        <EssayThumbnail index={0} label="Editorial illustration of AI uncertainty" className="homepage-essay-thumb"/>
        <div>
          <p className="eyebrow">Selected essays & reflections</p>
          <h2>Notes from the Unknown</h2>
          <p>Eight essays on trustworthy AI, research, curiosity, and a journey from Nepal to Beijing.</p>
        </div>
        <Link to="/notes">Explore the essays <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>
    <NewsPreview />
    <section className="content-wrap page-section section-divider">
      <SectionTitle eyebrow="Selected writing" title="Recent publications" destination="/publications" destinationLabel="All publications" />
      <div className="publication-list">{featured.map((p,i) => <PublicationRow publication={p} key={p.title} index={i} />)}</div>
    </section>
    <section className="content-wrap page-section section-divider">
      <SectionTitle eyebrow="Research agenda" title="Research directions" destination="/research" destinationLabel="Explore the research" />
      <div className="area-grid">{researchAreas.map((area, index) => {
        const Icon = researchIcons[index] ?? BrainCircuit;
        return <article className="area-card" key={area.index}>
          <div className="area-topline"><span className="area-number">{area.index} <span className="area-total">/ 05</span></span><Icon size={19} strokeWidth={1.35} aria-hidden="true" /></div>
          <h3>{area.name}</h3><p>{area.description}</p>
          <Link to="/research" className="area-card-link" aria-label={`Explore research in ${area.name}`}>Read more <ArrowRight size={15} aria-hidden="true" /></Link>
        </article>;
      })}</div>
    </section>
    <section className="content-wrap page-section section-divider">
      <SectionTitle eyebrow="Public code" title="Selected research systems" destination="/projects" destinationLabel="All public projects" />
      <div className="public-project-grid home-project-grid">{publicProjects.filter(p => p.featured).map(project => <ProjectCard key={project.repo} project={project} compact />)}</div>
    </section>
    <section className="content-wrap home-contact section-divider">
      <div><p className="eyebrow">Academic & industry opportunities</p><h2>Building reliable AI for a better future.</h2></div>
      <div><p>I welcome academic collaborations, visiting researcher opportunities, fellowships, and research-focused industry conversations. I am also interested in future postdoctoral opportunities as I progress through my PhD.</p><Link className="text-action" to="/connect"><BriefcaseBusiness size={17} /> Opportunities and ways to connect <ArrowRight size={17} /></Link><a className="text-action" href={`mailto:${identity.email}`}><Mail size={18} /> {identity.email}</a></div>
    </section>
  </>;
}

function PublicationsPage() {
  const { tr } = useLanguage();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All topics");
  const [type, setType] = useState("All types");
  const topics = ["All topics", ...Array.from(new Set(publications.map(p => p.topic)))];
  const types = ["All types", "Academic papers", "Journal articles", "Preprints", "Book chapters"];
  const filtered = useMemo(() => publications.filter(p => {
    const q = query.trim().toLowerCase();
    return (topic === "All topics" || p.topic === topic)
      && (type === "All types" || (type === "Academic papers" && (p.type === "Conference" || p.type === "Workshop")) || (type === "Journal articles" && p.type === "Journal") || (type === "Preprints" && p.type === "Preprint") || (type === "Book chapters" && p.type === "Book chapter"))
      && (!q || [p.title, p.authors, p.venue, p.topic, p.type, String(p.year)].some(s => s.toLowerCase().includes(q) || tr(s).toLowerCase().includes(q)));
  }).sort((a,b) => b.year - a.year), [query,topic,type,tr]);
  return <div className="content-wrap interior-page">
    <PageHeading kicker="Research / 01" title="Publications" subtitle="Research papers, journal articles, preprints, and forthcoming work. Publisher links and academic records are provided wherever available." />
    <div className="toolbar">
      <label className="search-wrap"><span className="sr-only">Search publications</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by title, author, or year…" /></label>
      <label className="select-wrap"><span className="sr-only">Filter by research topic</span><select value={topic} onChange={e=>setTopic(e.target.value)}>{topics.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
      <label className="select-wrap"><span className="sr-only">Filter by publication type</span><select value={type} onChange={e=>setType(e.target.value)}>{types.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
    </div>
    <div className="record-header"><span>{filtered.length} publication{filtered.length === 1 ? "" : "s"}</span><ExternalLink href={identity.scholar}>Full profile on Google Scholar</ExternalLink></div>
    <div className="publication-list">{filtered.map((p,i)=><PublicationRow key={p.title} publication={p} index={i} />)}</div>
    {filtered.length === 0 && <p className="empty-results">No papers match these filters. Try a broader search.</p>}
    <aside className="ranking-note">
      <h2>About venue rankings</h2>
      <p>CCF (7th edition, 2026) and ICORE 2026 classify <strong>venues</strong>, not individual articles.
        Special-track and student-competition contributions do not inherit main-track ratings.
        Where relevant, host-venue rankings appear <strong>for context only</strong>.
        No ranking is inferred for unlisted venues.</p>
      <div className="ranking-sources"><ExternalLink href={rankingSources.ccf}>CCF official list (2026)</ExternalLink><ExternalLink href={rankingSources.icore}>ICORE conference database (2026)</ExternalLink></div>
    </aside>
  </div>;
}

function ResearchPage() {
  return <div className="content-wrap interior-page">
    <PageHeading kicker="Research / 02" title="Research & projects" subtitle="A small set of connected questions, rather than a catalog of every experiment in progress." />
    <div className="research-statement"><p>My research asks how to make model uncertainty useful at decision time. Confidence estimates are only useful when they influence whether an agent retrieves evidence, verifies an answer, abstains, or takes a safer path.</p></div>
    <SectionTitle eyebrow="Themes" title="Research directions" />
    <div className="research-area-list">{researchAreas.map((area, index) => {
      const Icon = researchIcons[index] ?? BrainCircuit;
      return <article key={area.index} className="research-area">
        <div className="research-area-index"><span className="area-number">{area.index}</span><Icon size={20} strokeWidth={1.3} aria-hidden="true" /></div>
        <div><h3>{area.name}</h3><p>{area.description}</p></div>
      </article>;
    })}</div>
    <div className="spaced-section"><SectionTitle eyebrow="Implementation" title="From questions to reproducible code" destination="/projects" destinationLabel="Browse GitHub projects" /></div>
    <div className="public-project-grid home-project-grid">{publicProjects.filter(p => p.featured).map(project => <ProjectCard key={project.repo} project={project} compact />)}</div>
  </div>;
}

/** Compact scholarly venue identifiers. Only ACM journal rows use an actual
 * source-backed association logo; other badges are intentional initials. */
function ReviewerVenueList({ names }: { names: readonly string[] }) {
  const { language } = useLanguage();
  return <ul className="quiet-list review-venue-list">
    {names.map(name => {
      const venue = reviewVenueDetails[name];
      if (!venue) return <li key={name} className="review-venue-row"><span>{name}</span></li>;
      return <li key={name} className="review-venue-row">
        <a className="review-venue-label" href={venue.homepage} target="_blank" rel="noopener noreferrer">
          <span className={venue.publisherMark === "acm" ? "review-venue-mark review-venue-mark-acm" : "review-venue-mark"} aria-hidden="true">
            {venue.publisherMark === "acm" ?
              <img src={acmLogo} alt="" loading="lazy" decoding="async" width={31} height={31} /> :
              <span>{venue.mark}</span>}
          </span>
          <span className="review-venue-name">{name}</span>
          <ArrowUpRight size={13} aria-hidden="true"/>
        </a>
        <span className="review-venue-years" aria-label={`${language === "zh-CN" ? "审稿年份" : "Review service years"}: ${venue.years.join(", ")}`}>
          {venue.years.join(" · ")}
        </span>
      </li>;
    })}
  </ul>;
}

function ServicePage() {
  return <div className="content-wrap interior-page">
    <PageHeading kicker="Community / 03" title="Academic service" subtitle="Peer review, professional memberships, and contributions to the research community." />
    <section className="service-section">
      <SectionTitle eyebrow="Professional associations" title="Memberships" />
      <div className="membership-grid">
        {academicService.memberships.map(m=><article className="membership-item" key={m.abbreviation}>
          <a href={m.website} target="_blank" rel="noopener noreferrer" className={`membership-logo${m.abbreviation === "SIGSOFT" ? " membership-logo-sigsoft" : ""}`} aria-label={m.abbreviation+" organization website"}>
            {m.abbreviation === "AAAI" ? <span className="membership-wordmark" aria-hidden="true">AAAI</span> : <img src={m.abbreviation === "SIGSOFT" ? sigsoftLogo : m.abbreviation === "IASEAI" ? iaseaiLogo : acmLogo} alt="" width="48" height="48" loading="lazy" decoding="async" />}
          </a>
          <div className="membership-content">
            <p className="membership-role"><span>{m.role}</span> <span aria-hidden="true">·</span> <span className="membership-date">{m.since}</span></p>
            <h3>{m.organization}</h3>
            <p className="membership-actions"><a href={m.website} target="_blank" rel="noopener noreferrer">Website <ArrowUpRight size={13} aria-hidden="true"/></a>{m.linkedIn && <a href={m.linkedIn} target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={13} aria-hidden="true"/></a>}</p>
          </div>
        </article>)}
      </div>
    </section>
    <section className="service-section section-divider">
      <SectionTitle eyebrow="Scholarly peer review" title="Reviewer roles" />
      <p className="service-intro">Reviewing across artificial intelligence, software engineering, computer vision, and information retrieval.</p>
      <div className="review-evidence review-evidence-compact" aria-label="Peer review activity">
        <div><span className="review-value">{academicService.reviewRecord.distinctManuscripts}</span><span className="review-term">Distinct manuscripts reviewed (Web of Science)</span></div>
      </div>
      <div className="service-columns">
        <div><h3>Conferences</h3><ReviewerVenueList names={academicService.conferences}/></div>
        <div><h3>Journals</h3><ReviewerVenueList names={academicService.journals}/></div>
      </div>
    </section>
    <section className="service-section section-divider">
      <SectionTitle eyebrow="Volunteer engagement" title="Community involvement" />
      <div className="simple-records">{academicService.volunteering.map(v=><article className="simple-record" key={v.organization}><span className="record-year">{v.year}</span><div><h3>{v.role}</h3><p className="record-subtitle">{v.organization}</p><p>{v.description}</p></div></article>)}</div>
    </section>
    <section className="service-section section-divider">
      <SectionTitle eyebrow="External profile" title="Academic identity" />
      <div className="profile-links"><ExternalLink href={identity.openreview}>OpenReview</ExternalLink><ExternalLink href={identity.orcid}>ORCID</ExternalLink><ExternalLink href={identity.linkedin}>LinkedIn</ExternalLink><ExternalLink href={identity.scholar}>Google Scholar</ExternalLink><ExternalLink href={identity.webOfScienceProfile}>Web of Science Researcher Profile</ExternalLink></div>
      <p className="small-note">Web of Science ResearcherID: {identity.researcherId}</p>
    </section>
  </div>;
}

function RecognitionPage() {
  return <div className="content-wrap interior-page">
    <nav className="cv-breadcrumb" aria-label="Recognition breadcrumb"><Link to="/cv">← Back to CV</Link><span aria-hidden="true">/</span><span aria-current="page">Recognition & talks</span></nav>
    <PageHeading kicker="Community / 04" title="Recognition & talks" subtitle="A focused overview of professional recognition and selected academic presentations. Browse the awards archive only if you would like more detail." />
    <section className="service-section recognition-gateway-section">
      <AwardsInvitation />
    </section>
    <section className="service-section section-divider">
      <SectionTitle eyebrow="Research presentations" title="Selected talks" />
      <div className="simple-records">{selectedTalks.map(t=><article className="simple-record" key={t.title}><span className="record-year">{t.year}</span><div><h3>{t.title}</h3><p className="record-subtitle">{t.event}</p><ExternalLink href={t.url}>Event information</ExternalLink></div></article>)}</div>
    </section>
  </div>;
}


function ConnectPage() {
  const [copyStatus, setCopyStatus] = useState<"idle" | "paypal" | "googlepay" | "unavailable">("idle");
  const copySupportEmail = async (method: "paypal" | "googlepay") => {
    try {
      await navigator.clipboard.writeText(identity.paypalEmail);
      setCopyStatus(method);
    } catch {
      setCopyStatus("unavailable");
    }
  };
  return <div className="content-wrap interior-page connect-page">
    <PageHeading
      kicker="Collaboration / 05"
      title="Opportunities & support"
      subtitle="I welcome thoughtful academic and industry collaborations that advance reliable, useful AI. My priority remains my ongoing doctoral research."
    />
    <section className="connect-overview" aria-label="Availability for academic and industry collaboration">
      <span className="availability-dot" aria-hidden="true" />
      <div><strong>Open to conversations</strong><p>Academic research · Visiting appointments · Fellowships · AI research & engineering</p></div>
    </section>
    <section className="service-section connect-section">
      <SectionTitle eyebrow="Professional interests" title="How we could work together" />
      <p className="service-intro">My interests center on uncertainty-aware language models, AI safety, software-engineering agents, trustworthy evaluation and open research infrastructure. I am particularly interested in projects that turn sound methods into tools people can use.</p>
      <div className="opportunity-list">{opportunityTracks.map((track, index) =>
        <article className="opportunity-item" key={track.title}>
          <span className="opportunity-index">{String(index + 1).padStart(2, "0")}</span>
          <div><h3>{track.title}</h3><p className="opportunity-area">{track.area}</p><p className="opportunity-summary">{track.summary}</p></div>
        </article>
      )}</div>
      <div className="connect-actions">
        <a className="primary-action" href={"mailto:" + identity.email + "?subject=Academic%20research%20opportunity"}><Mail size={16} aria-hidden="true"/> Discuss an opportunity <ArrowRight size={16} aria-hidden="true" /></a>
        <ExternalLink className="secondary-action" href={identity.linkedin}>View LinkedIn</ExternalLink>
        <ExternalLink className="secondary-action" href={identity.scholar}>Research record</ExternalLink>
      </div>
      <p className="small-note">Visiting, fellowship and employment arrangements depend on institutional permissions, funding and eligibility. Expressions of interest do not imply an immediate start date or a current appointment.</p>
    </section>
    <section className="support-section" aria-labelledby="support-research-heading">
      <details className="support-disclosure">
        <summary className="support-compact-toggle">
          <span className="support-compact-icon" aria-hidden="true"><HeartHandshake size={19} strokeWidth={1.6}/></span>
          <span className="support-compact-label">
            <span className="eyebrow">Voluntary academic support</span>
            <strong id="support-research-heading">{researchSupport.title}</strong>
          </span>
          <ChevronDown size={17} aria-hidden="true" className="support-toggle-chevron"/>
        </summary>
        <div className="support-expanded-content">
          <p className="support-statement">{researchSupport.description}</p>
          <div className="support-methods">
        <div className="support-details">
          <div className="support-payment-heading">
            <img src={researchSupport.paypalLogo} alt="" loading="lazy" decoding="async" width={35} height={35} />
            <div><strong>PayPal</strong><p>Personal research support · verify recipient</p></div>
          </div>
          <label className="support-email-label" htmlFor="paypal-recipient-address">PayPal recipient email</label>
          <div className="support-email-row">
            <input id="paypal-recipient-address" type="text" readOnly value={identity.paypalEmail} onFocus={event => event.currentTarget.select()} aria-label="PayPal support email address" />
            <button type="button" className="copy-address-button" onClick={() => copySupportEmail("paypal")} aria-label="Copy PayPal recipient email address">
              {copyStatus === "paypal" ? <Check size={15} aria-hidden="true"/> : <ClipboardCopy size={15} aria-hidden="true"/>}
              {copyStatus === "paypal" ? "Copied" : "Copy email"}
            </button>
          </div>
          <p className="copy-feedback" role="status">{copyStatus === "paypal" ? "PayPal recipient email copied." : copyStatus === "unavailable" ? "Select and copy the email above." : "Verify the recipient inside PayPal before sending any funds."}</p>
          <ExternalLink className="support-paypal-link" href={researchSupport.paypalHomepage}>Visit PayPal</ExternalLink>
        </div>
        <div className="support-details google-pay-details">
          <div className="support-payment-heading">
            <img className="google-pay-mark" src={researchSupport.googlePayMark} alt="Google Pay" loading="lazy" decoding="async" width={79} height={42} />
            <div><strong>Google Pay</strong><p>Contact to arrange a verified transfer</p></div>
          </div>
          <label className="support-email-label" htmlFor="googlepay-contact-address">Contact email for payment details</label>
          <div className="support-email-row">
            <input id="googlepay-contact-address" type="text" readOnly value={identity.paypalEmail} onFocus={event => event.currentTarget.select()} aria-label="Google Pay contact email address — not a verified payment ID" />
            <button type="button" className="copy-address-button" onClick={() => copySupportEmail("googlepay")} aria-label="Copy email for Google Pay inquiries">
              {copyStatus === "googlepay" ? <Check size={15} aria-hidden="true"/> : <ClipboardCopy size={15} aria-hidden="true"/>}
              {copyStatus === "googlepay" ? "Copied" : "Copy email"}
            </button>
          </div>
          <p className="copy-feedback" role="status">{copyStatus === "googlepay" ? "Contact email copied. This is not a verified Google Pay transfer ID." : copyStatus === "unavailable" ? "Select and copy the email above." : researchSupport.googlePayAvailability}</p>
          <a className="support-paypal-link" href={"mailto:" + identity.paypalEmail + "?subject=Google%20Pay%20support%20details"}>Ask for verified payment details <ArrowUpRight size={15} aria-hidden="true" /></a>
          <ExternalLink className="support-provider-guidelines" href={researchSupport.googlePayHelp}>Where Google Pay transfers are supported</ExternalLink>
        </div>
        <div className="support-details wechat-pay-details">
          <div className="support-payment-heading">
            <div className="wechat-pay-mark" aria-hidden="true">微</div>
            <div><strong>WeChat Pay · 微信支付</strong><p>Personal receiving QR · verify recipient</p></div>
          </div>
          <div className="wechat-pay-content">
            <svg className="wechat-pay-qr" viewBox={`0 0 ${wechatQrSize} ${wechatQrSize}`} role="img" aria-label="WeChat Pay receiving QR code supplied by the researcher" shapeRendering="crispEdges">
              <rect width={wechatQrSize} height={wechatQrSize} fill="#fff" />
              <path d={wechatQrPath} fill="#101010" />
            </svg>
            <div className="wechat-pay-explanation">
              <p className="support-email-label">QR code recipient shown in the original screenshot</p>
              <strong>{researchSupport.wechatRecipient}</strong>
              <p>{researchSupport.wechatHelp}</p>
              <p className="small-note">This is a personal payment code, not an embedded checkout or university donation portal.</p>
            </div>
          </div>
        </div>
      </div>
          <p className="support-disclaimer">{researchSupport.disclaimer} The PayPal recipient and Google Pay transfer arrangements have not been independently verified. An email address is not a universal Google Pay transfer ID. No embedded checkout or payment tracking is used.</p>
        </div>
      </details>
    </section>
  </div>;
}

function NotFound() {
  return <div className="content-wrap interior-page not-found-page">
    <PageHeading kicker="Navigation / 404" title="Let's get you to the right page" subtitle="That address isn't available here. The research portfolio has been reorganized into separate pages, so an older bookmark may no longer work." />
    <div className="not-found-actions">
      <Link to="/" className="primary-action">Return to homepage <ArrowRight size={16} aria-hidden="true" /></Link>
      <Link to="/connect" className="secondary-action">Opportunities & support <ArrowRight size={15} aria-hidden="true" /></Link>
    </div>
    <div className="not-found-directory">
      <p className="eyebrow">Browse the portfolio</p>
      <nav aria-label="Alternative pages">{navigation.filter(item => item.to !== "/").map(item => (
        <Link key={item.to} to={item.to}>{item.label}<ArrowRight size={15} aria-hidden="true" /></Link>
      ))}</nav>
    </div>
    <p className="small-note">Tip: refresh the website if you've opened an older link from a cached browser tab.</p>
  </div>;
}

function PortfolioLayout() {
  return <div className="portfolio-shell"><a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById("main-content")?.focus(); }}>Skip to content</a><RouteEffects /><SiteHeader />
    <main id="main-content" tabIndex={-1}><Routes>
      <Route path="/" element={<Home/>} />
      <Route path="/publications" element={<PublicationsPage/>} />
      <Route path="/projects" element={<ProjectsPage/>} />
      <Route path="/research" element={<ResearchPage/>} />
      <Route path="/service" element={<ServicePage/>} />
      <Route path="/recognition" element={<RecognitionPage/>} />
      <Route path="/awards" element={<AwardsPage/>} />
      <Route path="/cv" element={<CVPage/>} />
      <Route path="/cv/education" element={<CVEducationPage/>} />
      <Route path="/cv/skills" element={<CVSkillsPage/>} />
      <Route path="/cv/languages" element={<CVLanguagesPage/>} />
      <Route path="/recognition/awards" element={<Navigate to="/awards" replace />} />
      <Route path="/news" element={<NewsPage/>} />
      <Route path="/notes" element={<NotesIndex />} />
      <Route path="/notes/essays/:slug" element={<ResearchEssayPage />} />
      <Route path={questionsEssayPath} element={<RightQuestionsEssay />} />
      <Route path={researchRulesPath} element={<ResearchRulesArticle />} />
      <Route path="/connect" element={<ConnectPage/>} />
      <Route path="/opportunities" element={<Navigate to="/connect" replace />} />
      <Route path="/collaborate" element={<Navigate to="/connect" replace />} />
      <Route path="/contact" element={<Navigate to="/connect" replace />} />
      <Route path="/support" element={<Navigate to="/connect" replace />} />
      <Route path="/work-with-me" element={<Navigate to="/connect" replace />} />
      <Route path="/rocky-news" element={<Navigate to="/news" replace />} />
      <Route path="/updates" element={<Navigate to="/news" replace />} />
      <Route path="/research-areas" element={<Navigate to="/research" replace />} />
      <Route path="/papers" element={<Navigate to="/publications" replace />} />
      <Route path="/skills" element={<Navigate to="/cv/skills" replace />} />
      <Route path="/resume" element={<Navigate to="/cv" replace />} />
      <Route path="/education" element={<Navigate to="/cv/education" replace />} />
      <Route path="/languages" element={<Navigate to="/cv/languages" replace />} />
      <Route path="*" element={<NotFound/>} />
    </Routes></main><Footer />
  </div>;
}

/** Keep the language context mounted across navigation and theme changes. */
export default function PortfolioSite() {
  return <LanguageProvider><PortfolioLayout /></LanguageProvider>;
}

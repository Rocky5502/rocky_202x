import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PortfolioSite from "@/components/PortfolioSite";
import { translateText, languageFromSearch, languageSharePath } from "@/i18n/LanguageProvider";
import { zhTranslations } from "@/i18n/zh";
import { newsItems } from "@/data/news";
import { awardsArchive } from "@/data/awards";
import { researchAreas } from "@/data/portfolio";
import { researchSkills } from "@/data/cv";
import { publicProjects, ongoingProjects } from "@/data/projects";

beforeEach(() => {
  window.localStorage.removeItem("portfolio-language");
  window.history.replaceState({}, "", "/rocky_202x/");
  document.documentElement.lang = "en";
});

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><PortfolioSite/></MemoryRouter>);

describe("professional Simplified Chinese localization", () => {
  it("localizes SIGSOFT membership and reviewer roles while preserving TOIS as an official English journal title", async () => {
    renderAt("/service");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "学术服务" })).toBeInTheDocument());
    expect(screen.getByText("ACM Transactions on Information Systems (TOIS)")).toBeInTheDocument();
    expect(screen.queryByText(/审稿会议、期刊及年份由研究者本人提供/)).not.toBeInTheDocument();
    expect(screen.getByText("ACM SIGSOFT — 软件工程专业委员会")).toBeInTheDocument();
    expect(screen.getByText("ACM SIGSOFT — 软件工程专业委员会").closest("article")).toHaveTextContent("2026年12月至今");
    expect(document.querySelectorAll(".service-columns .review-venue-row")).toHaveLength(14);
    const tois = [...document.querySelectorAll(".review-venue-row")].find(row => row.textContent?.includes("(TOIS)"));
    expect(tois).toHaveTextContent("2026");
    expect(tois?.querySelector(".review-venue-years")).toHaveAttribute("aria-label", "审稿年份: 2026");
  });


  it("covers the five primary research themes and ten research skills", () => {
    for (const area of researchAreas) {
      expect(translateText(area.name, "zh-CN")).not.toBe(area.name);
      expect(translateText(area.description, "zh-CN")).not.toBe(area.description);
    }
    for (const skill of researchSkills) {
      expect(translateText(skill.name, "zh-CN")).not.toBe(skill.name);
      expect(translateText(skill.summary, "zh-CN")).not.toBe(skill.summary);
    }
    for (const project of publicProjects) {
      expect(translateText(project.description, "zh-CN")).not.toBe(project.description);
      expect(translateText(project.question, "zh-CN")).not.toBe(project.question);
    }
    for (const project of ongoingProjects) {
      expect(translateText(project.description,"zh-CN")).not.toBe(project.description);
      expect(translateText(project.question,"zh-CN")).not.toBe(project.question);
    }
  });

  it("localizes private research previews and OpenCoder code-release state", async () => {
    renderAt("/projects");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "科研项目" })).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "在研项目 · 私有" })).toBeInTheDocument();
    expect(document.querySelectorAll(".ongoing-project-card")).toHaveLength(5);
    expect(document.querySelector(".project-overview")).toHaveTextContent("5项研究预览");
    const coder = screen.getByRole("heading", { name: /^OpenCoder$/ }).closest("article");
    expect(coder).toHaveTextContent("代码整理版即将发布");
    expect(document.querySelector(".ongoing-project-card a")).toBeNull();
    expect(screen.getByRole("heading", {name:"U-FLOW"})).toBeInTheDocument();
    expect(screen.getAllByText("私人研究 · 代码暂不公开")).toHaveLength(5);
  });

  it("provides authored Chinese for all original news narratives and award titles", () => {
    expect(newsItems).toHaveLength(16);
    expect(awardsArchive).toHaveLength(62);
    expect(translateText(newsItems.find(item => item.tag === "Beihang campus feature")!.title, "zh-CN")).toContain("北航校园");
    expect(translateText(newsItems.find(item => item.tag === "Beihang campus feature")!.article, "zh-CN")).toContain("人工智能探索者的成长之路");
    for (const story of newsItems) {
      expect(zhTranslations[story.title], story.title).toBeTruthy();
      expect(zhTranslations[story.summary], story.title + " summary").toBeTruthy();
      expect(zhTranslations[story.article], story.title + " full article").toBeTruthy();
    }
    for (const award of awardsArchive) expect(zhTranslations[award.title], award.title).toBeTruthy();
  });

  it("switches navigation, metadata and document language and reverses without changing links", async () => {
    renderAt("/research");
    expect(document.documentElement.lang).toBe("en");
    expect(screen.getByRole("heading", { name: "Research & projects" })).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Switch website to Simplified Chinese" });
    fireEvent.click(button);
    await waitFor(() => expect(document.documentElement.lang).toBe("zh-CN"));
    await waitFor(() => expect(screen.getByRole("heading", { name: "研究方向与项目" })).toBeInTheDocument());
    expect(screen.getByRole("link", { name: "学术成果" })).toHaveAttribute("href", "/publications");
    expect(screen.getByRole("navigation", { name: "主导航" }).querySelector('a[href="/cv"]')).toHaveTextContent("简历");
    expect(document.title).toBe("研究方向｜Chandan Kumar Sah");
    expect(window.localStorage.getItem("portfolio-language")).toBe("zh-CN");

    fireEvent.click(screen.getByRole("button", { name: "切换网站语言为英语" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Research & projects" })).toBeInTheDocument());
    expect(document.documentElement.lang).toBe("en");
    expect(window.localStorage.getItem("portfolio-language")).toBe("en");
    expect(screen.getByRole("link", { name: "Publications" })).toHaveAttribute("href", "/publications");
  });

  it("uses the professors' actual Chinese names and official institute affiliation in Mandarin, reversible to English", async () => {
    renderAt("/");
    const section = document.querySelector<HTMLElement>(".home-supervision");
    expect(section).not.toBeNull();
    expect(within(section!).getByText("Li Zhang")).toBeInTheDocument();
    expect(within(section!).getByText("Xiaoli Lian")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(within(section!).getByText("张莉")).toBeInTheDocument());
    expect(within(section!).getByText("连小利")).toBeInTheDocument();
    expect(within(section!).getByRole("img", { name: "北京航空航天大学校徽" }).getAttribute("src")).toMatch(/\/assets\/beihang-university-emblem\.png$/);
    expect(within(section!).getByText("北京航空航天大学 · 计算机学院 · 软件工程研究所 · 中国北京")).toBeInTheDocument();
    expect(within(section!).getByText("教授")).toBeInTheDocument();
    expect(within(section!).getByText("助理研究员")).toBeInTheDocument();
    expect(within(section!).queryAllByRole("link")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "切换网站语言为英语" }));
    await waitFor(() => expect(within(section!).getByText("Li Zhang")).toBeInTheDocument());
    expect(within(section!).getByText("Xiaoli Lian")).toBeInTheDocument();
    expect(within(section!).getByText("Beihang University · School of Computer Science and Engineering · Institute of Software Engineering · Beijing, China")).toBeInTheDocument();
  });

  it("offers three biography languages without changing the overall website locale", async () => {
    renderAt("/");
    const group = screen.getByRole("group", { name: "Introduction language" });
    const bio = document.querySelector(".hero-description");
    expect(bio).toHaveAttribute("lang", "en");
    expect(bio).toHaveTextContent("over 10 countries");
    expect(within(group).getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(group).getByRole("button", { name: "नेपाली" }));
    expect(bio).toHaveAttribute("lang", "ne");
    expect(bio).toHaveTextContent("१० भन्दा बढी देश");
    expect(document.documentElement.lang).toBe("en");
    fireEvent.click(within(group).getByRole("button", { name: "中文" }));
    expect(bio).toHaveAttribute("lang", "zh-CN");
    expect(bio).toHaveTextContent("十多个国家");
    fireEvent.click(within(group).getByRole("button", { name: "English" }));
    expect(bio).toHaveTextContent("over 10 countries");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(document.querySelector(".hero-description")).toHaveAttribute("lang", "zh-CN"));
    expect(document.querySelector(".hero-description")).toHaveTextContent("十多个国家");
  });

  it("translates Nepal scholarship biography and the Web of Science link without changing its target", async () => {
    const { unmount } = renderAt("/");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(screen.getByText(/来自尼泊尔 🇳🇵，现为北京航空航天大学博士研究生/)).toBeInTheDocument());
    expect(document.querySelector(".hero-description")).not.toHaveTextContent("Chandan Kumar Sah");
    expect(screen.getByText("以不确定性分析、证据与核验推动可信人工智能研究。")).toBeInTheDocument();
    const record = document.querySelector(".portrait-research-record");
    expect(record).not.toBeNull();
    expect(record).toHaveAttribute("href", "/publications");
    expect(record).toHaveTextContent("18+");
    expect(record).toHaveTextContent("科研成果");
    expect(record).not.toHaveTextContent("预印本");
    expect(record?.querySelector("small")).toBeNull();
    const highlights = document.querySelector(".portrait-highlight-list");
    expect(highlights?.querySelectorAll("li")).toHaveLength(6);
    expect(highlights).toHaveTextContent("ECIR 2026 优秀审稿人");
    expect(highlights).toHaveTextContent("ASE 2025 ACM 学生研究竞赛研究生组二等奖（第二名）");
    expect(highlights).not.toHaveTextContent("†");
    expect(highlights).toHaveTextContent("亚洲大学联盟研究生论坛优秀论文奖");
    expect(highlights).toHaveTextContent("两次中国政府奖学金");
    expect(document.querySelector(".portrait-highlights-note")).toBeNull();
    unmount();

    renderAt("/service");
    await waitFor(() => expect(screen.getAllByRole("link", { name: "Web of Science 研究者档案" }).length).toBeGreaterThan(0));
    const links = screen.getAllByRole("link", { name: "Web of Science 研究者档案" });
    expect(links.every(link => link.getAttribute("href") ===
      "https://www.webofscience.com/wos/author/record/JVY-7383-2024")).toBe(true);
     expect(screen.getByText("Web of Science ResearcherID: JVY-7383-2024")).toBeInTheDocument();
  });

  it("provides a Simplified Chinese Recognition tile inside CV without duplicating the archive", async () => {
    renderAt("/cv");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "学术履历与技能" })).toBeInTheDocument());
    const recognitionTile = document.querySelector<HTMLAnchorElement>('a.cv-layer-card[href="/recognition"]');
    expect(recognitionTile).not.toBeNull();
    expect(recognitionTile).toHaveTextContent("荣誉与交流");
    expect(recognitionTile).toHaveTextContent("学术报告与荣誉档案");
    expect(document.querySelectorAll("a.cv-layer-card")).toHaveLength(5);
    const projectsTile = document.querySelector<HTMLAnchorElement>('a.cv-layer-card[href="/projects"]');
    expect(projectsTile).not.toBeNull();
    expect(projectsTile).toHaveTextContent("科研项目");
    expect(within(screen.getByRole("navigation", { name: "主导航" })).queryByRole("link", { name: "科研项目" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "主导航" })).queryByRole("link", { name: "荣誉与交流" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "代表性学术报告" })).not.toBeInTheDocument();
  });

  it("provides a translated return-to-CV breadcrumb on the existing Recognition page", async () => {
    renderAt("/recognition");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "荣誉与学术交流" })).toBeInTheDocument());
    const breadcrumb = screen.getByRole("navigation", { name: "Recognition breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "← 返回简历" })).toHaveAttribute("href", "/cv");
  });

  it("translates education and awards while preserving search and stable category values", async () => {
    const { unmount } = renderAt("/cv/education");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "暑期与冬季学校" })).toBeInTheDocument());
    expect(screen.getAllByText("北京航空航天大学").length).toBeGreaterThan(0);
    unmount();

    window.localStorage.setItem("portfolio-language","zh-CN");
    renderAt("/awards");
    await waitFor(() => expect(screen.getByRole("heading", { name: "荣誉与表彰" })).toBeInTheDocument());
    const category = screen.getByRole("combobox", { name: "按类别筛选档案" });
    fireEvent.change(category, { target: { value: "Scholarships & fellowships" } });
    await waitFor(() => expect(screen.queryByText("62 条记录")).not.toBeInTheDocument());
    expect((category as HTMLSelectElement).value).toBe("Scholarships & fellowships");
  });

  it("searches the unchanged English publication records using Chinese topic terms", async () => {
    renderAt("/publications");
    fireEvent.click(screen.getByRole("button", { name: "Switch website to Simplified Chinese" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "学术成果" })).toBeInTheDocument());
    const before = screen.getAllByRole("article").length;
    const search = screen.getByRole("textbox", { name: "搜索学术成果" });
    fireEvent.change(search, { target: { value: "公平性" } });
    await waitFor(() => expect(screen.getAllByRole("article").length).toBeLessThan(before));
    expect(screen.getAllByRole("article").length).toBeGreaterThan(0);
    expect(search).toHaveValue("公平性");
  });

  it("accepts shareable locale URLs and preserves the hash and unrelated query parameters", () => {
    expect(languageFromSearch("?lang=zh-CN")).toBe("zh-CN");
    expect(languageFromSearch("?audit=1&lang=en")).toBe("en");
    expect(languageFromSearch("?lang=unsupported")).toBeNull();
    expect(languageFromSearch("")).toBeNull();
    const route = "https://rocky5502.github.io/rocky_202x/?v=20261013#/cv/education";
    expect(languageSharePath(route, "zh-CN")).toBe("/rocky_202x/?v=20261013&lang=zh-CN#/cv/education");
    expect(languageSharePath(route, "en")).toBe("/rocky_202x/?v=20261013&lang=en#/cv/education");
  });

  it("prioritizes an explicit Mandarin link over English preference and keeps route in share URL", async () => {
    window.localStorage.setItem("portfolio-language", "en");
    window.history.replaceState({}, "", "/rocky_202x/?campaign=academic&lang=zh-CN#/research");
    renderAt("/research");
    await waitFor(() => expect(screen.getByRole("heading", { name: "研究方向与项目" })).toBeInTheDocument());
    expect(document.documentElement.lang).toBe("zh-CN");
    expect(window.localStorage.getItem("portfolio-language")).toBe("zh-CN");
    fireEvent.click(screen.getByRole("button", { name: "切换网站语言为英语" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Research & projects" })).toBeInTheDocument());
    expect(window.location.search).toContain("campaign=academic");
    expect(window.location.search).toContain("lang=en");
    expect(window.location.hash).toBe("#/research");
    expect(window.localStorage.getItem("portfolio-language")).toBe("en");
  });

  it("preserves exact English sources and identifiers through translation", () => {
    expect(translateText("0009-0002-4017-7970", "zh-CN")).toBe("0009-0002-4017-7970");
    expect(translateText("sahchandan98@gmail.com", "zh-CN")).toBe("sahchandan98@gmail.com");
    expect(translateText("ACM CCS", "zh-CN")).toBe("ACM CCS");
    expect(translateText("News", "en")).toBe("News");
  });
});

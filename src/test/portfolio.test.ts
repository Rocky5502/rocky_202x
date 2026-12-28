import { describe, expect, it } from "vitest";
import { publications, conferenceRankings, identity, academicService, reviewVenueDetails } from "@/data/portfolio";
import { opportunityTracks, researchSupport } from "@/data/opportunities";
import { publicProjects, publicProjectUrl, ongoingProjects } from "@/data/projects";
import { wechatQrPath, wechatQrSize } from "@/data/wechatQr";

describe("public academic record", () => {
  it("records TOIS 2026 reviewing without conflating manuscript counts or official logo claims", () => {
    const tois = "ACM Transactions on Information Systems (TOIS)";
    expect(academicService.journals.filter(v => v === tois)).toHaveLength(1);
    expect(reviewVenueDetails[tois].years).toEqual([2026]);
    expect(reviewVenueDetails[tois].homepage).toBe("https://dl.acm.org/loi/tois");
    expect(reviewVenueDetails[tois].publisherMark).toBe("acm");
    expect(academicService.reviewRecord.distinctManuscripts).toBe(5);
    expect(academicService.journals).toHaveLength(5);
    expect(academicService.conferences).toHaveLength(9);
    for (const venue of [...academicService.conferences, ...academicService.journals]) {
      const details = reviewVenueDetails[venue];
      expect(details, "Missing reviewer venue data: " + venue).toBeDefined();
      expect(details.years.length).toBeGreaterThan(0);
      expect(details.years.every(y => y === 2025 || y === 2026)).toBe(true);
      expect(details.homepage).toMatch(/^https:\/\//);
      expect(details.mark.length).toBeGreaterThan(0);
      if (details.publisherMark) expect(venue.startsWith("ACM Transactions")).toBe(true);
    }
  });


  it("uses distinct verified paper titles and public links", () => {
    expect(new Set(publications.map(p => p.title)).size).toBe(publications.length);
    expect(publications.length).toBeGreaterThan(10);
    for (const paper of publications) {
      expect(paper.title.length).toBeGreaterThan(12);
      expect(paper.authors).toMatch(/Chandan Kumar Sah/);
      expect(paper.url).toMatch(/^https:\/\//);
    }
  });

  it("preserves exact official arXiv author order for 2026 research preprints", () => {
    const titles = [
      "Beyond Self-Knowledge: Propagating Uncertainty Across Reasoning and Retrieval in LLMs",
      'Beyond "What to Retrieve": Uncertainty in Retrieval-Augmented Code Generation',
    ];
    for (const title of titles) {
      const paper = publications.find(p => p.title === title);
      expect(paper?.authors).toBe("Chandan Kumar Sah, Li Zhang, Xiaoli Lian");
      expect(paper?.type).toBe("Preprint");
      expect(paper?.url).toMatch(/^https:\/\/arxiv\.org\/abs\/2607\./);
    }
  });

  it("does not mistake preprints or workshops for regular main-track papers", () => {
    for (const paper of publications) {
      if (paper.type === "Preprint") {
        expect(paper.rankingScope).toBeUndefined();
        expect(paper.rankingVenue).toBeUndefined();
      }
      if (paper.type === "Workshop") {
        expect(paper.rankingScope).toBe("host-only");
      }
      if (paper.rankingScope === "host-only") {
        expect(paper.rankingVenue).toBeDefined();
      }
      if (paper.rankingVenue) {
        expect(conferenceRankings[paper.rankingVenue]).toBeDefined();
      }
    }
  });

  it("preserves checked ICORE 2026 and CCF 2026 reference grades", () => {
    expect(conferenceRankings.CCS).toMatchObject({ ccf: "A", icore: "A*" });
    expect(conferenceRankings.ASE).toMatchObject({ ccf: "A", icore: "A*" });
    expect(conferenceRankings.CVPR).toMatchObject({ ccf: "A", icore: "A*" });
    expect(conferenceRankings.ICCV).toMatchObject({ ccf: "A", icore: "A*" });
    expect(conferenceRankings.CSEET).toMatchObject({ icore: "C" });
    expect(conferenceRankings.CSEET.ccf).toBeUndefined();
  });
});

describe("authenticated identity and reported service", () => {
  it("lists all four distinct 2027 accepted contributions without main-track rank inflation", () => {
    const accepted = publications.filter(p => p.year === 2027);
    expect(accepted).toHaveLength(4);
    expect(accepted.map(p => p.title)).toEqual([
      "Know When Not to Answer: Calibrating AI for Selective Prediction",
      "Imperfective Uncertainty in Large Language Models",
      "Beyond Self-Knowledge: Propagating Uncertainty Across Reasoning, Retrieval, and Verification in Software Agents",
      "Knowing When AI Should Defer",
    ]);
    for (const p of accepted) {
      expect(p.status).toContain("Accepted — author-reported");
      expect(p.authors).toBe("Chandan Kumar Sah");
      expect(p.linkKind).toBe("venue");
      expect(p.rankingVenue).toBeUndefined();
    }
    expect(accepted[0].contribution).toBe("Educational contribution");
    expect(accepted[1].venue).toContain("Main Track");
    expect(accepted[2].contribution).toBe("Doctoral symposium contribution");
    expect(accepted[3].contribution).toBe("Student research contribution");
    expect(accepted[3].venue).toContain("Graduate");
  });

  it("keeps author-reported acceptance distinct from public publication evidence", () => {
    const ccs = publications.find(p => p.title === "Auditable Uncertainty Control for Secure LLM Agents");
    expect(ccs).toBeDefined();
    expect(ccs?.authors).toBe("Chandan Kumar Sah");
    expect(ccs?.status).toContain("author-reported");
    expect(ccs?.linkKind).toBe("venue");
    expect(ccs?.rankingScope).toBe("host-only");
    expect(ccs?.year).toBe(2026);
  });
});

describe("public project curation", () => {
  it("links only to separately identified public repositories", () => {
    expect(publicProjects.length).toBeGreaterThanOrEqual(8);
    expect(new Set(publicProjects.map(p => p.repo)).size).toBe(publicProjects.length);
    for (const project of publicProjects) {
      expect(publicProjectUrl(project.repo)).toBe(`https://github.com/Rocky5502/${project.repo}`);
      expect(project.name).toBeTruthy();
      expect(project.description.length).toBeGreaterThan(25);
      expect(["Research artifact", "In development"]).toContain(project.stage);
    }
  });
});


describe("curated private research and OpenCoder release controls", () => {
  it("describes five vetted private research previews without leaking links", () => {
    expect(ongoingProjects.map(p => p.name)).toEqual([
      "U-SMASH", "UOpenAI / U-PROVE", "NMI · Epistemic Conservation", "TrajUQ", "U-FLOW",
    ]);
    for (const project of ongoingProjects) {
      expect(project.stage).toBe("Private research");
      expect(project.description.length).toBeGreaterThan(40);
      expect(project.question.length).toBeGreaterThan(30);
      expect(project).not.toHaveProperty("repo");
      expect(project).not.toHaveProperty("url");
      expect(project).not.toHaveProperty("href");
    }
  });

  it("preserves public OpenCoder identity while withholding its curated code-release action", () => {
    const coder = publicProjects.find(p => p.name === "OpenCoder");
    expect(coder?.repo).toBe("OpenCoder");
    expect(coder?.release).toBe("coming-soon");
    expect(coder?.stage).toBe("In development");
    expect(publicProjects.filter(p => p.release === "coming-soon")).toHaveLength(1);
    expect(publicProjects.length).toBe(9);
  });
});

describe("professional opportunities and optional research support", () => {
  it("includes a scannable-sized owner-provided WeChat QR without external payment checkout", () => {
    expect(wechatQrSize).toBe(45);
    expect(wechatQrPath.startsWith("M")).toBe(true);
    expect(wechatQrPath.length).toBeGreaterThan(1500);
    expect(researchSupport.wechatRecipient).toContain("Rocky 文浩");
    expect(researchSupport.wechatHelp).toContain("Check the recipient");
    expect(researchSupport.disclaimer).toContain("personal");
  });

  it("uses the exact recipient email supplied by the owner without inventing a payment account URL", () => {
    expect(identity.paypalEmail).toBe("sahchandan98@gmail.com");
    expect(identity.email).toBe("sahchandan98@buaa.edu.cn");
    expect(identity.orcid).toBe("https://orcid.org/0009-0002-4017-7970");
    expect(identity.paypalEmail).not.toBe(identity.email);
    expect(researchSupport.paypalLogo).toMatch(/^https:\/\/www\.paypalobjects\.com\//);
    expect(researchSupport.paypalHomepage).toBe("https://www.paypal.com/");
    expect(researchSupport.googlePayMark).toBe("https://developers.google.com/static/pay/api/images/brand-guidelines/google-pay-mark.png");
    expect(researchSupport.googlePayAvailability).toContain("An email address alone is not a universal Google Pay payment identifier");
    expect(researchSupport.disclaimer).toContain("not a tax-deductible");
  });

  it("distinguishes current collaborations from future postdoctoral opportunities", () => {
    expect(opportunityTracks.length).toBe(4);
    expect(new Set(opportunityTracks.map(track => track.title)).size).toBe(opportunityTracks.length);
    expect(opportunityTracks.some(track => track.title.includes("Visiting"))).toBe(true);
    expect(opportunityTracks.some(track => track.title.includes("Industry"))).toBe(true);
    expect(opportunityTracks.some(track => track.title.includes("Future"))).toBe(true);
    for (const track of opportunityTracks) {
      expect(track.summary.length).toBeGreaterThan(45);
    }
  });
});

import { NextResponse } from "next/server";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/config/siteLinks";
import { STUDY_GUIDE_CATEGORIES } from "@/lib/study-guide-data";

export const dynamic = "force-static";

export function GET() {
  const studyGuideCategoryLines = STUDY_GUIDE_CATEGORIES.map(
    (cat) => `- [${cat.title}](${SITE_URL}/study-guide/${cat.slug}): ${cat.description}`
  ).join("\n");

  const studyGuideSubjectLines = STUDY_GUIDE_CATEGORIES.flatMap((cat) =>
    cat.subjects.map(
      (subj) =>
        `- [${subj.title} (${cat.shortTitle})](${SITE_URL}/study-guide/${cat.slug}/${subj.slug}): ${subj.summary}`
    )
  ).join("\n");

  const body = `# ${BRAND.fullName}

> ${BRAND.description}

PrepFord NCLEX is an independent nursing licensure examination preparation platform focused exclusively on **NCLEX-RN** (Registered Nurse) and **NCLEX-PN** (Practical / Vocational Nurse) candidates.

## Learning Pathways

- [NCLEX-RN Exam Preparation](${SITE_URL}/nclex-rn): Registered Nurse clinical judgment practice, 6-step NCSBN Clinical Judgment Measurement Model (CJMM) alignment, Computer Adaptive Testing (CAT), Readiness Assessment Tests (RAT), StandAlone practice, and detailed rationales.
- [NCLEX-PN Exam Preparation](${SITE_URL}/nclex-pn): Practical and Vocational Nurse licensure preparation, LPN/LVN scope-of-practice scenarios, 4-step Procedural Care framework, CAT, RAT, and StandAlone assessments.

## Public Study Guide & Clinical Reference (7 Domains)

- [Study Guide Overview](${SITE_URL}/study-guide): Structured 7-domain nursing clinical reference library.
${studyGuideCategoryLines}

### Featured Clinical Study Notes
${studyGuideSubjectLines}

## Platform Information & Policies

- [Platform Features](${SITE_URL}/features): Overview of unfolding EHR case studies, Tutor vs Assessment Mode, adaptive CAT pacing, and study notes.
- [For Nursing Educators](${SITE_URL}/educators): Information for nursing faculty and institutions on cohort readiness and reporting.
- [Editorial Policy & Educational Standards](${SITE_URL}/editorial-policy): Content standards, clinical scope boundaries, update practices, and educational disclaimers.
- [Frequently Asked Questions](${SITE_URL}/pages/faqs): Answers on NCLEX-RN vs NCLEX-PN, CAT/RAT/StandAlone modes, SATA validation, and study tools.
- [About ${BRAND.fullName}](${SITE_URL}/pages/about-us): Platform mission and pathway separation.
- [Subscription Plans](${SITE_URL}/pages/subscriptions): Verified NCLEX-RN and NCLEX-PN study plans.
- [NCLEX Learning Hub](${SITE_URL}/pages/blogs): Exam preparation guides and clinical judgment articles.
- [Candidate Experience](${SITE_URL}/pages/reviews): Overview of candidate study workflows.
- [Contact Support](${SITE_URL}/pages/contact-us): Candidate and educator support channel.
- [Privacy Policy](${SITE_URL}/pages/privacy-policy): Data handling and privacy commitments.
- [Terms of Service](${SITE_URL}/pages/terms-of-service): Terms governing platform usage.

## Content Boundaries & Disclaimers

- **Public vs. Protected Content**: Public pages provide pathway overviews, study guides, FAQs, and curated sample scenarios. Authenticated learner dashboards, private exam sessions, full question banks, answer keys, and learner attempt histories are strictly protected and are not exposed publicly.
- **No Institutional Affiliation**: ${BRAND.fullName} is an independent educational platform. NCLEX-RN and NCLEX-PN are registered trademarks of the National Council of State Boards of Nursing, Inc. (NCSBN), which is not affiliated with and does not endorse ${BRAND.fullName}.
- **Educational Purpose Only**: Content on ${BRAND.fullName} is designed for examination preparation and does not replace accredited nursing education, official examination guidance, or professional clinical judgment.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

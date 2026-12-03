export const SITE_URL = (process.env.SKEW_LINE_APP_DOMAIN || "https://prepford.com").replace(/\/$/, "");

export interface SiteLink {
  name: string;
  description: string;
  href: string;
}

export const SITE_LINKS: SiteLink[] = [
  { name: "NCLEX-RN", description: "NCLEX-RN clinical judgment practice, CAT, RAT, StandAlone assessments, and detailed rationales.", href: "/nclex-rn" },
  { name: "NCLEX-PN", description: "NCLEX-PN practice questions, LPN/LVN scope-of-practice scenarios, and licensure preparation.", href: "/nclex-pn" },
  { name: "Study Guide & Notes", description: "Structured nursing study notes and 7-domain NCLEX clinical reference library.", href: "/study-guide" },
  { name: "Subscription Plans", description: "Explore PrepFord NCLEX study plans for NCLEX-RN and NCLEX-PN candidates.", href: "/pages/subscriptions" },
  { name: "About PrepFord NCLEX", description: "Learn about the mission and clinical standards behind PrepFord NCLEX.", href: "/pages/about-us" },
  { name: "FAQs", description: "Answers to common questions about NCLEX-RN, NCLEX-PN, CAT, RAT, and StandAlone exams.", href: "/pages/faqs" },
  { name: "Contact Us", description: "Get in touch with PrepFord NCLEX candidate support.", href: "/pages/contact-us" },
];

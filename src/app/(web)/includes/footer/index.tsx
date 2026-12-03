"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, HelpCircle, ShieldCheck } from "lucide-react";
import { FaLinkedinIn, FaXTwitter, FaYoutube, FaFacebookF } from "react-icons/fa6";
import { BRAND } from "@/lib/brand";
import Annex from "@/app/(web)/auth/modals/Annex";

interface FooterColumn {
  heading: string;
  links: { label: string; href: string }[];
}

const footerColumns: FooterColumn[] = [
  {
    heading: "NCLEX Pathways",
    links: [
      { label: "NCLEX-RN Overview", href: "/nclex-rn" },
      { label: "NCLEX-PN Overview", href: "/nclex-pn" },
      { label: "RN Practice Questions", href: "/nclex-rn#rn-question-experience" },
      { label: "PN Practice Questions", href: "/nclex-pn#pn-question-experience" },
      { label: "Subscription Plans", href: "/pages/subscriptions" },
      { label: "Create Account", href: "/auth/register" },
    ],
  },
  {
    heading: "Learning Resources",
    links: [
      { label: "Study Guide & Notes", href: "/study-guide" },
      { label: "Blog & Learning Hub", href: "/pages/blogs" },
      { label: "NCLEX-RN Study Plans", href: "/nclex-rn#rn-study-plans" },
      { label: "NCLEX-PN Study Plans", href: "/nclex-pn#pn-study-plans" },
      { label: "Candidate Testimonials", href: "/pages/reviews" },
      { label: "Exam Preparation FAQs", href: "/pages/faqs" },
    ],
  },
  {
    heading: "Support & Community",
    links: [
      { label: "Help & FAQs", href: "/pages/faqs" },
      { label: "Contact Us", href: "/pages/contact-us" },
      { label: "For Nursing Educators", href: "/pages/contact-us" },
      { label: "Candidate Portal Login", href: "/auth/login" },
    ],
  },
  {
    heading: "Legal & Governance",
    links: [
      { label: "Terms of Service", href: "/pages/terms-of-service" },
      { label: "Privacy Policy", href: "/pages/privacy-policy" },
      { label: "About PrepFord NCLEX", href: "/pages/about-us" },
    ],
  },
];

const socialLinks = [
  { name: "LinkedIn", href: BRAND.socials.linkedin, icon: FaLinkedinIn },
  { name: "X", href: BRAND.socials.twitter, icon: FaXTwitter },
  { name: "YouTube", href: BRAND.socials.youtube, icon: FaYoutube },
  { name: "Facebook", href: BRAND.socials.facebook, icon: FaFacebookF },
];

export default function Footer() {
  const [annexOpen, setAnnexOpen] = useState(false);
  const currentYear = new Date().getFullYear();

  return (
    <>
      <footer className="bg-slate-900 text-slate-100 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Brand Info */}
            <div className="lg:col-span-4 space-y-4">
              <Link
                href="/"
                className="inline-flex items-center gap-3 text-xl font-serif font-semibold text-white hover:opacity-90 transition-opacity"
                aria-label={`${BRAND.fullName} home`}
              >
                <Image
                  src={BRAND.logo.assetPath}
                  alt={BRAND.logo.alt}
                  className="h-11 w-11 rounded-xl object-contain shrink-0"
                  width={44}
                  height={44}
                />
                <span
                  data-testid="brand-wordmark-stacked"
                  className="flex flex-col font-serif tracking-tight font-bold leading-none text-left -space-y-0.5 sm:-space-y-1 justify-center"
                >
                  <span className="text-base sm:text-lg leading-none text-[#0D9488]">PrepFord</span>
                  <span className="text-[11px] sm:text-xs font-sans font-extrabold uppercase tracking-widest leading-none text-white mt-0.5">NCLEX</span>
                </span>
              </Link>

              <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
                An independent, clinically grounded examination preparation platform dedicated to helping nursing candidates succeed on the NCLEX-RN® and NCLEX-PN® licensure exams.
              </p>

              <div className="space-y-1.5 text-xs text-slate-300 pt-1">
                <a
                  href={`mailto:${BRAND.supportEmail}`}
                  className="inline-flex items-center gap-2 hover:text-[#0D9488] transition-colors"
                  aria-label={`Email candidate support at ${BRAND.supportEmail}`}
                >
                  <Mail className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                  <span>{BRAND.supportEmail}</span>
                </a>
                <div>
                  <Link
                    href="/pages/faqs"
                    className="inline-flex items-center gap-2 hover:text-[#0D9488] transition-colors"
                    aria-label="View Candidate Help and FAQ Center"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                    <span>Candidate Help &amp; FAQ Center</span>
                  </Link>
                </div>
              </div>

              {/* Social Profile Links */}
              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">
                  Connect With Us
                </p>
                <div className="flex items-center gap-3">
                  {socialLinks.map((social) => {
                    const Icon = social.icon;
                    return (
                      <a
                        key={social.name}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-teal-400 transition-colors shadow-sm"
                        aria-label={`Follow ${BRAND.fullName} on ${social.name}`}
                      >
                        <Icon className="h-4 w-4" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Navigation Columns Grid */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
              {footerColumns.map((col) => (
                <div key={col.heading} className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    {col.heading}
                  </h3>
                  <ul className="space-y-2">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          className="text-xs sm:text-sm text-slate-300 hover:text-teal-400 hover:underline transition-colors block py-0.5"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Section: Trademark Disclaimer & Copyright */}
          <div className="mt-12 pt-6 space-y-4 border-t border-slate-800">
            <div className="rounded-xl bg-slate-800/60 border border-slate-700/60 p-4 flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-white">Official Examination Disclaimer: </strong>
                {BRAND.fullName} is an independent test preparation and educational platform. NCLEX-RN® and NCLEX-PN® are registered trademarks of the National Council of State Boards of Nursing, Inc. (NCSBN). {BRAND.fullName} is not affiliated with, sponsored by, or endorsed by the National Council of State Boards of Nursing, Inc. Diagnostic readiness indicators are signals based on practice performance and do not guarantee an official examination pass result.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 pt-2">
              <p>© {currentYear} {BRAND.fullName}. All rights reserved.</p>

              <button
                type="button"
                onClick={() => setAnnexOpen(true)}
                className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-teal-400 transition-colors cursor-pointer"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span>Powered by {BRAND.fullName} Team</span>
              </button>

              <div className="flex items-center gap-6">
                <Link href="/pages/terms-of-service" className="hover:text-teal-400 transition-colors">
                  Terms of Use
                </Link>
                <Link href="/pages/privacy-policy" className="hover:text-teal-400 transition-colors">
                  Privacy Policy
                </Link>
                <Link href="/pages/contact-us" className="hover:text-teal-400 transition-colors">
                  Support
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <Annex isOpen={annexOpen} onClose={() => setAnnexOpen(false)} />
    </>
  );
}

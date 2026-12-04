'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { BRAND } from '@/lib/brand';
import SeekModal from "@/components/common/modals/seek/SeekModal";
import ThemeToggleButton from '@/components/common/ThemeToggleButton';
import {
  ChevronDown,
  Menu,
  X,
  GraduationCap,
  Stethoscope,
  BookOpen,
  Library,
  CreditCard,
  MessageCircle,
  HelpCircle,
  Info,
  Mail,
  Search,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";

export default function Navbar() {
  const { user } = useCurrentSystemUser();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [seekOpen, setSeekOpen] = useState(false);

  const navbarRef = useRef<HTMLElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navbarRef.current && !navbarRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleMenuKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileMenuOpen(false);
      mobileMenuButtonRef.current?.focus();
    };

    document.addEventListener('keydown', handleMenuKeyDown);
    return () => document.removeEventListener('keydown', handleMenuKeyDown);
  }, [mobileMenuOpen]);

  const toggleDropdown = (name: string) => {
    setActiveDropdown(activeDropdown === name ? null : name);
  };

  const isAuthed = Boolean(user);

  return (
    <>
      <header
        ref={navbarRef}
        className={`sticky top-0 z-50 w-full transition-all duration-200 border-b ${
          scrolled
            ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xs border-slate-200/80 dark:border-slate-800 py-2.5'
            : 'bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 py-3.5'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo & Wordmark */}
          <Link
            href="/"
            className="flex items-center gap-3 text-xl font-serif font-semibold text-slate-900 dark:text-white transition-opacity hover:opacity-90"
            aria-label={`${BRAND.fullName} home`}
            onClick={() => setActiveDropdown(null)}
          >
            <Image
              src={BRAND.logo.assetPath}
              alt={BRAND.logo.alt}
              data-testid="brand-logo-mark"
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl object-contain shrink-0"
              width={44}
              height={44}
              priority
            />
            <span
              data-testid="brand-wordmark-stacked"
              className="flex flex-col font-serif tracking-tight font-bold leading-none text-left -space-y-0.5 justify-center"
            >
              <span className="text-base sm:text-lg leading-none text-teal">PrepFord</span>
              <span className="text-[11px] sm:text-xs font-sans font-extrabold uppercase tracking-widest leading-none text-slate-900 dark:text-white mt-0.5">NCLEX</span>
            </span>
          </Link>

          {/* Desktop Center Navigation */}
          <nav className="hidden lg:flex items-center gap-1 font-medium text-sm text-slate-700 dark:text-slate-200">
            {/* Nursing Dropdown */}
            <div className="relative">
              <button
                type="button"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
                  activeDropdown === 'nursing' || pathname.startsWith('/nclex-') ? 'text-teal font-semibold' : ''
                }`}
                onClick={() => toggleDropdown('nursing')}
                onMouseEnter={() => setActiveDropdown('nursing')}
              >
                <span>NCLEX Pathways</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${activeDropdown === 'nursing' ? 'rotate-180' : ''}`} />
              </button>

              {activeDropdown === 'nursing' && (
                <div
                  className="absolute left-0 top-full pt-2 z-50 w-72"
                  onMouseEnter={() => setActiveDropdown('nursing')}
                  onMouseLeave={() => setActiveDropdown(null)}
                >
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 shadow-xl">
                    <Link
                      href="/nclex-rn"
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      onClick={() => setActiveDropdown(null)}
                    >
                      <div className="p-2 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal shrink-0">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>NCLEX-RN</span>
                          <span className="text-[10px] bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-mono font-bold">RN</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Registered Nurse clinical judgment, NGN cases &amp; CAT practice.
                        </p>
                      </div>
                    </Link>

                    <Link
                      href="/nclex-pn"
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors mt-1"
                      onClick={() => setActiveDropdown(null)}
                    >
                      <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 shrink-0">
                        <Stethoscope className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>NCLEX-PN</span>
                          <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-mono font-bold">PN</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Practical &amp; Vocational Nurse data collection &amp; safety.
                        </p>
                      </div>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Study Guide Link */}
            <Link
              href="/study-guide"
              className={`px-3 py-2 rounded-lg hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                pathname.startsWith('/study-guide') || pathname.startsWith('/pages/notes') ? 'text-teal font-semibold' : ''
              }`}
              onClick={() => setActiveDropdown(null)}
            >
              Study Guide &amp; Notes
            </Link>

            {/* Products & Pricing */}
            <Link
              href="/pages/subscriptions"
              className={`px-3 py-2 rounded-lg hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                pathname.startsWith('/pages/subscription') ? 'text-teal font-semibold' : ''
              }`}
              onClick={() => setActiveDropdown(null)}
            >
              Products &amp; Pricing
            </Link>

            {/* More Dropdown */}
            <div className="relative">
              <button
                type="button"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
                  activeDropdown === 'more' ? 'text-teal font-semibold' : ''
                }`}
                onClick={() => toggleDropdown('more')}
                onMouseEnter={() => setActiveDropdown('more')}
              >
                <span>More</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${activeDropdown === 'more' ? 'rotate-180' : ''}`} />
              </button>

              {activeDropdown === 'more' && (
                <div
                  className="absolute left-0 top-full pt-2 z-50 w-64"
                  onMouseEnter={() => setActiveDropdown('more')}
                  onMouseLeave={() => setActiveDropdown(null)}
                >
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 shadow-xl space-y-1">
                    <Link
                      href="/pages/reviews"
                      className="flex items-center gap-2.5 p-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800"
                      onClick={() => setActiveDropdown(null)}
                    >
                      <MessageCircle className="h-4 w-4 text-teal" />
                      <span>Candidate Testimonials</span>
                    </Link>
                    <Link
                      href="/pages/blogs"
                      className="flex items-center gap-2.5 p-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800"
                      onClick={() => setActiveDropdown(null)}
                    >
                      <BookOpen className="h-4 w-4 text-teal" />
                      <span>Learning Hub &amp; Blog</span>
                    </Link>
                    <Link
                      href="/pages/faqs"
                      className="flex items-center gap-2.5 p-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800"
                      onClick={() => setActiveDropdown(null)}
                    >
                      <HelpCircle className="h-4 w-4 text-teal" />
                      <span>Help &amp; FAQs</span>
                    </Link>
                    <Link
                      href="/pages/about-us"
                      className="flex items-center gap-2.5 p-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800"
                      onClick={() => setActiveDropdown(null)}
                    >
                      <Info className="h-4 w-4 text-teal" />
                      <span>About PrepFord NCLEX</span>
                    </Link>
                    <Link
                      href="/pages/contact-us"
                      className="flex items-center gap-2.5 p-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal hover:bg-slate-50 dark:hover:bg-slate-800"
                      onClick={() => setActiveDropdown(null)}
                    >
                      <Mail className="h-4 w-4 text-teal" />
                      <span>Contact Us</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <ThemeToggleButton />

            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setSeekOpen(true)}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>

            {isAuthed ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboards/nclex-rn"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#0F766E] text-white hover:bg-[#115E59] shadow-xs transition-colors"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  href="/auth/logout"
                  className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/register"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#142B4A]/90 rounded-xl shadow-xs transition-colors"
                >
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              ref={mobileMenuButtonRef}
              type="button"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-navigation-menu"
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-5 space-y-4"
          >
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-1">
                NCLEX Pathways
              </p>
              <Link
                href="/nclex-rn"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <GraduationCap className="h-4 w-4 text-teal" />
                <span>NCLEX-RN Exam Preparation</span>
              </Link>
              <Link
                href="/nclex-pn"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Stethoscope className="h-4 w-4 text-blue-600" />
                <span>NCLEX-PN Exam Preparation</span>
              </Link>
            </div>

            <div className="space-y-1 border-t border-slate-100 dark:border-slate-800 pt-3">
              <Link
                href="/study-guide"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Library className="h-4 w-4 text-teal" />
                <span>Study Guide &amp; Clinical Notes</span>
              </Link>
              <Link
                href="/pages/subscriptions"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <CreditCard className="h-4 w-4 text-teal" />
                <span>Products &amp; Pricing</span>
              </Link>
              <Link
                href="/pages/reviews"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <MessageCircle className="h-4 w-4 text-teal" />
                <span>Testimonials</span>
              </Link>
              <Link
                href="/pages/faqs"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <HelpCircle className="h-4 w-4 text-teal" />
                <span>Help &amp; FAQs</span>
              </Link>
              <Link
                href="/pages/about-us"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Info className="h-4 w-4 text-teal" />
                <span>About PrepFord NCLEX</span>
              </Link>
              <Link
                href="/pages/contact-us"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Mail className="h-4 w-4 text-teal" />
                <span>Contact Us</span>
              </Link>
            </div>

            {/* Mobile Theme Row */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between px-3">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Theme</span>
              <ThemeToggleButton />
            </div>

            {/* Mobile Auth Actions */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-col gap-2">
              {isAuthed ? (
                <Link
                  href="/dashboards/nclex-rn"
                  className="w-full text-center py-2.5 text-sm font-semibold rounded-xl bg-[#0F766E] text-white"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth/register"
                    className="w-full text-center py-2.5 text-sm font-semibold rounded-xl bg-[#142B4A] text-white"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started Free
                  </Link>
                  <Link
                    href="/auth/login"
                    className="w-full text-center py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign In to Portal
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <SeekModal open={seekOpen} onClose={() => setSeekOpen(false)} />
    </>
  );
}

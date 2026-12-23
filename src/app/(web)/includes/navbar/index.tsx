'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { BRAND } from '@/lib/brand';
import SeekModal from '@/components/common/modals/seek/SeekModal';
import ThemeToggleButton from '@/components/common/ThemeToggleButton';
import { useCurrentSystemUser } from '@/lib/hooks/users/account/current/useCurrentSystemUser';
import { getFrontendDataService } from '@/lib/frontend-data/service';
import {
  Menu,
  X,
  ChevronDown,
  UserRound,
  BookOpen,
  CreditCard,
  LogOut,
  Newspaper,
  GraduationCap,
  Mail,
  Layers,
  HelpCircle,
  Stethoscope,
  Library,
  HeartPulse,
  Brain,
  ShieldCheck,
  FileCheck,
  ClipboardCheck,
  ChartNoAxesCombined,
  Info,
  LogIn,
  UserRoundPlus,
  MessageCircle,
  Headset,
  Search,
  LayoutDashboard,
  type LucideIcon,
} from 'lucide-react';

type NavLink = {
  label: string;
  href: string;
  description?: string;
  badge?: string;
  icon?: LucideIcon;
};

type DesktopNavItem = {
  id: string;
  label: string;
  href?: string;
  icon?: LucideIcon;
  activePrefixes: string[];
  items?: NavLink[];
};

const desktopNav: DesktopNavItem[] = [
  {
    id: 'nursing',
    label: 'Nursing',
    icon: GraduationCap,
    activePrefixes: ['/nclex-rn', '/nclex-pn', '/pages/exams/nclex-rn', '/pages/exams/nclex-pn'],
    items: [
      {
        label: 'NCLEX-RN',
        href: '/nclex-rn',
        badge: 'RN Pathway',
        description: 'Registered Nurse exam preparation, NGN case studies, and adaptive practice.',
        icon: GraduationCap,
      },
      {
        label: 'NCLEX-PN',
        href: '/nclex-pn',
        badge: 'PN Pathway',
        description: 'Practical & Vocational Nurse exam preparation, rationales, and study tools.',
        icon: Stethoscope,
      },
    ],
  },
  {
    id: 'study-guide',
    label: 'Study Guide',
    href: '/study-guide',
    icon: Library,
    activePrefixes: ['/study-guide', '/pages/notes'],
    items: [
      { label: 'All Study Guides', href: '/study-guide', icon: Library },
      { label: 'Medical-Surgical Nursing', href: '/study-guide/medical-surgical', icon: HeartPulse },
      { label: 'Pharmacology & Medication Safety', href: '/study-guide/pharmacology', icon: FileCheck },
      { label: 'Maternal & Newborn Nursing', href: '/study-guide/maternal-newborn', icon: HeartPulse },
      { label: 'Pediatric Nursing', href: '/study-guide/pediatrics', icon: UserRound },
      { label: 'Mental Health Nursing', href: '/study-guide/mental-health', icon: Brain },
      { label: 'Fundamentals of Nursing', href: '/study-guide/fundamentals', icon: BookOpen },
      { label: 'Leadership & Delegation', href: '/study-guide/leadership-delegation', icon: ShieldCheck },
    ],
  },
  {
    id: 'products',
    label: 'Products & Pricing',
    href: '/subscriptions',
    icon: CreditCard,
    activePrefixes: ['/subscriptions', '/pages/subscriptions', '/courses', '/features'],
    items: [
      { label: 'Compare Subscription Plans', href: '/subscriptions', icon: CreditCard },
      { label: 'All Courses & Question Banks', href: '/courses', icon: BookOpen },
      { label: 'Free Sample Questions', href: '/courses?type=practice', icon: ClipboardCheck },
      { label: 'Platform Features', href: '/features', icon: ChartNoAxesCombined },
    ],
  },
  {
    id: 'more',
    label: 'More',
    icon: Layers,
    activePrefixes: [
      '/testimonials',
      '/pages/reviews',
      '/blog',
      '/pages/blogs',
      '/about',
      '/pages/about-us',
      '/contact',
      '/pages/contact-us',
      '/faq',
      '/pages/faqs',
    ],
    items: [
      {
        label: 'Testimonials',
        href: '/testimonials',
        description: 'Student experiences, feedback, and success stories.',
        icon: MessageCircle,
      },
      {
        label: 'Blog',
        href: '/blog',
        description: 'NCLEX preparation articles, study strategies, and educational resources.',
        icon: Newspaper,
      },
      {
        label: 'Study Guides',
        href: '/study-guide',
        description: 'Explore 7 core nursing domains, clinical cheat sheets, and high-yield notes.',
        icon: BookOpen,
      },
      {
        label: 'Help & FAQ',
        href: '/faq',
        description: 'Clear answers to exam prep, subscription, and platform questions.',
        icon: HelpCircle,
      },
      {
        label: 'About PrepFord',
        href: '/about',
        description: 'Our nurse educator team, clinical pedagogy, and platform mission.',
        icon: Info,
      },
      {
        label: 'Contact',
        href: '/contact',
        description: 'Get in touch with our team for questions, guidance, or support.',
        icon: Mail,
      },
    ],
  },
];

const mobileNursingLinks: NavLink[] = [
  {
    label: 'NCLEX-RN',
    href: '/nclex-rn',
    description: 'Registered Nurse Exam Preparation',
    icon: GraduationCap,
  },
  {
    label: 'NCLEX-PN',
    href: '/nclex-pn',
    description: 'Practical / Vocational Nurse Preparation',
    icon: Stethoscope,
  },
];

const mobileNavLinks: NavLink[] = [
  { label: 'Study Guide & Notes', href: '/study-guide', icon: Library },
  { label: 'Products & Pricing', href: '/subscriptions', icon: CreditCard },
  { label: 'All Courses', href: '/courses', icon: BookOpen },
  { label: 'Testimonials', href: '/testimonials', icon: MessageCircle },
  { label: 'Blog', href: '/blog', icon: Newspaper },
  { label: 'Platform Features', href: '/features', icon: ChartNoAxesCombined },
  { label: 'About PrepFord', href: '/about', icon: Info },
  { label: 'FAQ', href: '/faq', icon: HelpCircle },
  { label: 'Contact Us', href: '/contact', icon: Mail },
];

export default function Navbar() {
  const { user } = useCurrentSystemUser();
  const pathname = usePathname() ?? '';
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string>('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [seekOpen, setSeekOpen] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const hoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAuthed = Boolean(user);

  const closeDesktopMenu = () => setOpenMenu('');
  const closeMobileMenu = () => setMobileMenuOpen(false);

  const clearHoverTimer = () => {
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const openMenuOnHover = (id: string) => {
    clearHoverTimer();
    setOpenMenu(id);
  };

  const scheduleCloseOnLeave = () => {
    clearHoverTimer();
    hoverCloseTimerRef.current = setTimeout(() => {
      setOpenMenu('');
    }, 140);
  };

  useEffect(() => {
    return () => clearHoverTimer();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (openMenu) {
          setOpenMenu('');
        }
        if (profileOpen) {
          setProfileOpen(false);
        }
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          mobileMenuButtonRef.current?.focus();
        }
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenMenu('');
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [openMenu, profileOpen, mobileMenuOpen]);

  const isItemActive = (prefixes: string[]) => {
    if (!pathname) return false;
    return prefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  };

  const displayName =
    user?.userName || user?.email?.split('@')[0] || 'Candidate';
  const initial = displayName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    setProfileOpen(false);
    setMobileMenuOpen(false);
    try {
      await getFrontendDataService().signOut();
    } catch {
      // Fallback to logout route if service signOut is unavailable
    }
    router.push('/auth/logout');
    router.refresh();
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-card border-b border-border/60 shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            onClick={closeDesktopMenu}
            className="flex items-center gap-3 text-xl font-serif font-semibold text-foreground transition-opacity hover:opacity-90"
            aria-label={`${BRAND.fullName} home`}
          >
            <Image
              src={BRAND.logo.assetPath}
              alt={BRAND.logo.alt}
              data-testid="brand-logo-mark"
              className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-contain shrink-0"
              width={48}
              height={48}
              priority
            />
            <span
              data-testid="brand-wordmark-stacked"
              className="flex flex-col font-serif tracking-tight font-bold leading-none text-left -space-y-0.5 sm:-space-y-1 justify-center"
            >
              <span className="text-base sm:text-lg leading-none text-teal">Prep</span>
              <span className="text-base sm:text-lg leading-none text-foreground">Ford</span>
            </span>
          </Link>

          <nav
            ref={navRef}
            className="hidden lg:flex items-center gap-1"
            aria-label="Main Navigation"
          >
            <ul className="flex list-none items-center gap-1 m-0 p-0">
              {desktopNav.map((item) => {
                const active = isItemActive(item.activePrefixes);
                const isOpen = openMenu === item.id;
                const ItemIcon = item.icon;

                return (
                  <li
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => openMenuOnHover(item.id)}
                    onMouseLeave={scheduleCloseOnLeave}
                  >
                    {item.href ? (
                      <div className="flex items-center">
                        <Link
                          href={item.href}
                          onClick={closeDesktopMenu}
                          data-active={active ? 'true' : undefined}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-l-lg text-sm font-medium transition-colors hover:bg-muted/60 hover:text-secondary dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
                            active ? 'bg-secondary/10 text-secondary dark:text-teal-300 font-semibold' : 'text-foreground'
                          }`}
                        >
                          {ItemIcon && <ItemIcon className="h-4 w-4 shrink-0 text-secondary dark:text-teal-300" aria-hidden="true" />}
                          <span>{item.label}</span>
                        </Link>
                        <button
                          type="button"
                          data-testid={`nav-dropdown-${item.id}`}
                          aria-label={`Open ${item.label} menu`}
                          aria-expanded={isOpen}
                          aria-haspopup="true"
                          data-state={isOpen ? 'open' : 'closed'}
                          data-active={active ? 'true' : undefined}
                          onClick={() => setOpenMenu(isOpen ? '' : item.id)}
                          className={`group inline-flex items-center justify-center rounded-r-lg px-1.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 hover:text-secondary dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card cursor-pointer ${
                            active ? 'bg-secondary/10 text-secondary dark:text-teal-300 font-semibold' : ''
                          } ${isOpen ? 'text-secondary dark:text-teal-300' : ''}`}
                        >
                          <ChevronDown
                            className={`h-3.5 w-3.5 opacity-70 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-testid={`nav-dropdown-${item.id}`}
                        aria-expanded={isOpen}
                        aria-haspopup="true"
                        data-state={isOpen ? 'open' : 'closed'}
                        data-active={active ? 'true' : undefined}
                        onClick={() => setOpenMenu(isOpen ? '' : item.id)}
                        className={`group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors hover:text-secondary dark:hover:text-teal-300 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card cursor-pointer ${
                          active ? 'text-secondary dark:text-teal-300 font-semibold bg-secondary/10' : 'text-foreground'
                        } ${isOpen ? 'text-secondary dark:text-teal-300' : ''}`}
                      >
                        {ItemIcon && <ItemIcon className="h-4 w-4 shrink-0 text-secondary dark:text-teal-300" aria-hidden="true" />}
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 opacity-70 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    )}

                    {isOpen && item.items && (
                      <div
                        data-testid={`nav-menu-${item.id}`}
                        className={`absolute top-full z-50 pt-2 ${
                          item.id === 'more' ? 'right-0 left-auto' : 'left-0'
                        }`}
                      >
                        <div
                          className={`rounded-2xl bg-popover/98 backdrop-blur-md text-popover-foreground shadow-xl ring-1 ring-black/5 dark:ring-white/10 ${
                            item.id === 'nursing' || item.id === 'more'
                              ? 'w-80 min-w-[20rem] p-2.5'
                              : 'w-72 min-w-[18rem] p-2'
                          }`}
                        >
                          <div className="space-y-1">
                            {item.items.map((subItem) => {
                              const subActive = pathname === subItem.href;
                              const SubIcon = subItem.icon;
                              return (
                                <Link
                                  key={`${item.id}-${subItem.href}-${subItem.label}`}
                                  href={subItem.href}
                                  onClick={closeDesktopMenu}
                                  data-active={subActive ? 'true' : undefined}
                                  className={`block rounded-xl px-3.5 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                    subActive
                                      ? 'bg-secondary/12 text-secondary font-semibold'
                                      : 'text-popover-foreground hover:bg-muted/80 hover:text-foreground'
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    {SubIcon && (
                                      <SubIcon
                                        className="h-4 w-4 shrink-0 text-secondary mt-0.5"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-semibold">{subItem.label}</span>
                                        {subItem.badge && (
                                          <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-secondary">
                                            {subItem.badge}
                                          </span>
                                        )}
                                      </div>
                                      {subItem.description && (
                                        <p className="mt-1 text-xs text-muted-foreground leading-snug font-normal">
                                          {subItem.description}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggleButton />

            <Link
              href="/auth/support"
              aria-label="Message Support"
              title="Message Support"
              data-testid="homepage-navbar-support-link"
              className="p-2 rounded-md text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Headset className="h-4 w-4 text-secondary" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => setSeekOpen(true)}
              className="p-2 rounded-md text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
              aria-label="Search platform"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {isAuthed && user ? (
              <div ref={profileRef} className="hidden lg:block relative ml-1">
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-label="User profile menu"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="flex items-center gap-2 rounded-full bg-muted/60 px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-xs font-bold">
                    {initial}
                  </span>
                  <span className="hidden sm:inline font-medium">{displayName}</span>
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    aria-label="Account menu"
                    className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
                  >
                    <div className="px-2.5 py-2 border-b border-border/60">
                      <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
                      {user.email && (
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      )}
                    </div>
                    <div className="py-1 space-y-0.5">
                      <Link
                        href="/dashboards/nclex-rn"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-popover-foreground hover:bg-muted transition-colors"
                      >
                        <LayoutDashboard className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
                        <span>Dashboard</span>
                      </Link>
                      <Link
                        href="/dashboards/nclex-rn/vista/profile"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-popover-foreground hover:bg-muted transition-colors"
                      >
                        <UserRound className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        href="/courses"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-popover-foreground hover:bg-muted transition-colors"
                      >
                        <BookOpen className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
                        <span>My Courses</span>
                      </Link>
                      <Link
                        href="/subscriptions"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-popover-foreground hover:bg-muted transition-colors"
                      >
                        <CreditCard className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
                        <span>My Subscriptions</span>
                      </Link>
                    </div>
                    <div className="pt-1 border-t border-border/60">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="h-4 w-4 text-destructive shrink-0" aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 hover:text-secondary dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card rounded-lg"
                >
                  <LogIn className="h-4 w-4 text-secondary dark:text-teal-300 shrink-0" aria-hidden="true" />
                  <span>Sign in</span>
                </Link>
                <Link
                  href="/auth/register"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card shadow-sm"
                >
                  <UserRoundPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Create account</span>
                </Link>
              </div>
            )}

            <button
              ref={mobileMenuButtonRef}
              type="button"
              className="p-2 rounded-lg text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden cursor-pointer"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-navigation-menu"
            data-testid="mobile-navigation-drawer"
            aria-label="Mobile navigation"
            className="lg:hidden bg-card border-t border-border/60 px-4 py-5 shadow-lg"
          >
            <div className="mb-4">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-secondary mb-1.5">
                Nursing Exam Prep
              </p>
              <div className="space-y-1">
                {mobileNursingLinks.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMobileMenu}
                      className={`block px-3 py-2.5 rounded-xl text-sm transition-colors ${
                        isActive
                          ? 'bg-secondary/12 text-secondary font-semibold'
                          : 'bg-muted/40 text-foreground hover:bg-muted'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {Icon && (
                          <Icon className="h-4 w-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="flex-1 min-w-0">
                          <span className="block font-semibold">{item.label}</span>
                          {item.description && (
                            <span className="block text-xs text-muted-foreground mt-0.5">
                              {item.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              {mobileNavLinks.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobileMenu}
                    className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-secondary/10 text-secondary font-semibold'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {Icon && <Icon className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />}
                      <span>{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-border/60">
              {isAuthed && user ? (
                <div className="space-y-3">
                  <div className="px-3 py-1 text-sm font-medium text-muted-foreground">
                    Signed in as{' '}
                    <span className="font-semibold text-foreground">{displayName}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/dashboards/nclex-rn"
                      onClick={closeMobileMenu}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-muted/60 px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <LayoutDashboard className="h-4 w-4 text-secondary" aria-hidden="true" />
                      <span>Dashboard</span>
                    </Link>
                    <Link
                      href="/dashboards/nclex-rn/vista/profile"
                      onClick={closeMobileMenu}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-muted/60 px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <UserRound className="h-4 w-4 text-secondary" aria-hidden="true" />
                      <span>My Profile</span>
                    </Link>
                    <Link
                      href="/courses"
                      onClick={closeMobileMenu}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-muted/60 px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <BookOpen className="h-4 w-4 text-secondary" aria-hidden="true" />
                      <span>My Courses</span>
                    </Link>
                    <Link
                      href="/subscriptions"
                      onClick={closeMobileMenu}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-muted/60 px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <CreditCard className="h-4 w-4 text-secondary" aria-hidden="true" />
                      <span>Subscriptions</span>
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/auth/login"
                    onClick={closeMobileMenu}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-muted/70 px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    <LogIn className="h-4 w-4 text-secondary" aria-hidden="true" />
                    <span>Sign in</span>
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={closeMobileMenu}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    <UserRoundPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Create account</span>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      <SeekModal open={seekOpen} onClose={() => setSeekOpen(false)} />
    </>
  );
}

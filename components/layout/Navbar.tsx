"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const navGroups = [
  { label: "Road Survey", href: "/demo" },
  { label: "Research", href: "/research" },
  { label: "Overview", href: "/overview" },
  {
    label: "Architecture",
    items: [
      { name: "Solution", href: "/solution", desc: "Reactive vs continuous workflow" },
      { name: "Road Intelligence", href: "/road-intelligence", desc: "Segment inspection model" },
      { name: "Technology", href: "/technology", desc: "Edge capture, fusion & stack" },
      { name: "Climate Impact", href: "/climate-impact", desc: "Maintenance cycle objective" },
      { name: "Innovation", href: "/innovation", desc: "Engineering methodology" },
    ],
  },
  { label: "About", href: "/about" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setMobileOpen(false);
    setOpenDropdown(null);
  }

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-border/80 backdrop-blur-xl bg-background/90 py-0"
          : "bg-background/70 backdrop-blur-md py-1"
      )}
    >
      <div className="mx-auto max-w-7xl px-4 md:px-8 flex items-center h-16">
        <Link
          href="/demo"
          className="flex items-center gap-2.5 group mr-8 shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        >
          <div className="relative w-8 h-8 flex items-center justify-center">
            <svg viewBox="0 0 32 32" fill="none" className="w-8 h-8" aria-hidden="true">
              <rect width="32" height="32" rx="6" fill="rgba(20,184,166,0.12)" stroke="rgba(20,184,166,0.35)" />
              <path
                d="M7 24 L13 8 M25 24 L19 8"
                stroke="#14b8a6"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M16 23 L16 10"
                stroke="#e8edf5"
                strokeWidth="1.5"
                strokeDasharray="3 3"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-foreground group-hover:text-accent transition-colors duration-200">
            InfraSense<span className="text-accent">.</span>AI
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1 flex-1" aria-label="Primary">
          {navGroups.map((group) =>
            group.href ? (
              <Link
                key={group.label}
                href={group.href}
                className={cn(
                  "px-3.5 py-2 text-sm font-medium rounded-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-accent",
                  pathname === group.href
                    ? "text-accent bg-accent/10 border border-accent/25"
                    : "text-foreground-dim hover:text-foreground hover:bg-muted/60"
                )}
              >
                {group.label}
              </Link>
            ) : (
              <div
                key={group.label}
                className="relative"
                onMouseEnter={() => setOpenDropdown(group.label)}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <button
                  type="button"
                  aria-expanded={openDropdown === group.label}
                  className={cn(
                    "flex items-center gap-1 px-3.5 py-2 text-sm font-medium rounded-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-accent",
                    group.items?.some((i) => pathname === i.href)
                      ? "text-accent"
                      : "text-foreground-dim hover:text-foreground hover:bg-muted/60"
                  )}
                  onClick={() => setOpenDropdown(openDropdown === group.label ? null : group.label)}
                >
                  {group.label}
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      openDropdown === group.label ? "rotate-180" : ""
                    )}
                  />
                </button>

                {openDropdown === group.label && (
                  <div className="absolute top-full left-0 mt-1 w-60 bg-background-2 border border-border rounded-xl shadow-2xl shadow-black/50 py-1.5 overflow-hidden">
                    {group.items?.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className={cn(
                          "block px-4 py-2.5 transition-colors duration-100 group focus-visible:outline-2 focus-visible:outline-accent",
                          pathname === item.href ? "bg-accent/10" : "hover:bg-muted/60"
                        )}
                      >
                        <div
                          className={cn(
                            "text-sm font-medium mb-0.5 transition-colors",
                            pathname === item.href ? "text-accent" : "text-foreground group-hover:text-accent"
                          )}
                        >
                          {item.name}
                        </div>
                        <div className="text-xs text-muted-foreground">{item.desc}</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          )}
        </nav>

        {/* Right side */}
        <div className="hidden lg:flex items-center gap-2.5 ml-auto">
          <a
            href="/"
            className="flex items-center gap-2 px-3.5 py-2 border border-border bg-background-2 text-foreground rounded-lg text-sm font-medium hover:border-border-bright hover:bg-muted/50 transition-colors focus-visible:outline-2 focus-visible:outline-accent"
          >
            Operations Portal
          </a>
          <Link
            href="/demo"
            className="flex items-center gap-2 px-4 py-2 bg-accent text-accent-foreground rounded-lg text-sm font-semibold hover:bg-accent/90 transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-foreground"
          >
            Explore Survey
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          className="lg:hidden ml-auto p-2 text-foreground rounded-lg hover:bg-muted/60 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus-visible:outline-2 focus-visible:outline-accent"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-xl">
          <div className="px-4 py-4 flex flex-col gap-1">
            {navGroups.map((group) =>
              group.href ? (
                <Link
                  key={group.label}
                  href={group.href}
                  className={cn(
                    "px-4 py-3 text-sm font-medium rounded-lg transition-colors",
                    pathname === group.href
                      ? "bg-accent/15 text-accent"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  {group.label}
                </Link>
              ) : (
                <div key={group.label}>
                  <div className="px-4 pt-3 pb-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    {group.label}
                  </div>
                  {group.items?.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-foreground-dim hover:text-foreground rounded-lg hover:bg-muted/60 transition-colors ml-2"
                    >
                      <span className="w-1 h-1 rounded-full bg-border-bright" />
                      {item.name}
                    </Link>
                  ))}
                </div>
              )
            )}
            <div className="border-t border-border mt-3 pt-3 flex flex-col gap-2">
              <a
                href="/"
                className="block w-full text-center px-4 py-3 border border-border bg-background-2 text-foreground rounded-lg text-sm font-semibold"
              >
                Open Operations Portal
              </a>
              <Link
                href="/demo"
                className="block w-full text-center px-4 py-3 bg-accent text-accent-foreground rounded-lg text-sm font-semibold"
              >
                Explore Road Survey
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

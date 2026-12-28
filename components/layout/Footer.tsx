import Link from "next/link";
import { Award, Building2, ExternalLink, Mail, Phone, ShieldCheck } from "lucide-react";
import { companyData } from "@/content/company";

const LinkedinIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const NAV = [
  {
    title: "Workbench & Platform",
    links: [
      { label: "Road Survey (/demo)", href: "/demo" },
      { label: "Operations Portal (/)", href: "/" },
      { label: "Benchmark Evidence", href: "/research" },
      { label: "Platform Overview", href: "/overview" },
      { label: "Technology", href: "/technology" },
    ],
  },
  {
    title: "Engineering",
    links: [
      { label: "Solution", href: "/solution" },
      { label: "Road Intelligence", href: "/road-intelligence" },
      { label: "Innovation", href: "/innovation" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Governance",
    links: [
      { label: "Climate Impact", href: "/climate-impact" },
      { label: "Privacy Policy", href: "/legal/privacy" },
      { label: "Terms of Use", href: "/legal/terms" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-background-2">
      <div className="relative z-10 mx-auto max-w-7xl px-4 md:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12">
          {/* Founder Profile Card */}
          <div className="lg:col-span-6 rounded-2xl border border-border bg-background/80 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative shrink-0 self-start sm:self-auto">
                <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-accent/40">
                  <img
                    src="/brand/founder/saqib-ahmad-bhat.jpg"
                    alt="Saqib Ahmad Bhat — Founder & Lead Architect, InfraSense AI"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <span
                  title="Verified Founder"
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md"
                >
                  <ShieldCheck className="w-3 h-3" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-accent">
                    {companyData.designation}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/10 border border-accent/25 text-[10px] font-mono text-accent">
                    UDYAM REGISTERED
                  </span>
                </div>

                <h3 className="text-lg font-bold text-foreground tracking-tight">
                  {companyData.founder}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                  InfraSense AI · Smartphone-Based AI Road Survey &amp; Inspection Workbench
                </p>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`tel:${companyData.contact.phoneRaw}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background-3 border border-border text-xs text-foreground-dim hover:border-accent/40 hover:text-accent transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-accent" />
                    <span>7006557535</span>
                  </a>
                  <a
                    href={`mailto:${companyData.contact.email}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background-3 border border-border text-xs text-foreground-dim hover:border-accent/40 hover:text-accent transition-colors max-w-full truncate"
                  >
                    <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span className="truncate">{companyData.contact.email}</span>
                  </a>
                  <a
                    href={companyData.contact.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 border border-accent/30 text-xs font-medium text-accent hover:bg-accent/20 transition-colors"
                  >
                    <LinkedinIcon className="w-3.5 h-3.5" />
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Enterprise Registration & Origin Card */}
          <div className="lg:col-span-6 rounded-2xl border border-border bg-background/80 p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-accent">
                <Building2 className="w-3.5 h-3.5" />
                Registration &amp; Institutional Origin
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-background-3 border border-border text-[10px] font-mono text-foreground-dim">
                {companyData.classification}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/80 bg-background-3/70 p-3">
                <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1.5">
                  <Award className="w-3 h-3 text-accent" />
                  MSME Udyam Registration
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-foreground">
                  {companyData.udyamRegistration}
                </div>
              </div>

              <div className="rounded-xl border border-border/80 bg-background-3/70 p-3">
                <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-accent" />
                  Incubation Reg. (CIN)
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-accent break-all">
                  {companyData.institution.incubationNumber}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-border/80 bg-background-3/50 px-3.5 py-2.5 text-xs text-foreground-dim leading-relaxed">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block mb-0.5">
                Incubation Forum
              </span>
              <span className="font-semibold text-foreground">{companyData.institution.incubation}</span>
            </div>
          </div>
        </div>

        {/* Navigation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <Link href="/demo" className="inline-flex items-center gap-2.5 group mb-4">
              <span className="font-semibold text-base text-foreground tracking-tight">
                InfraSense<span className="text-accent">.</span>AI
              </span>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xs mb-5">
              Low-cost road survey and inspection prioritization combining smartphone vision, optional wheel-path acceleration filtering, and standard GIS exports.
            </p>
            <div className="status-pill status-pill-prototype text-[10px] w-fit">
              WORKING PROTOTYPE · PUBLIC &amp; SIMULATED EVIDENCE SEPARATED
            </div>
          </div>

          {NAV.map((col) => (
            <div key={col.title}>
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-4">
                {col.title}
              </h4>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href === "/" ? (
                      <a href="/" className="text-sm text-muted-foreground hover:text-accent transition-colors">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="text-sm text-muted-foreground hover:text-accent transition-colors">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Legal & Attribution Bar */}
        <div className="mt-12 pt-6 border-t border-border flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-foreground-dim">
              © {new Date().getFullYear()} {companyData.name} ·{" "}
              <span className="font-semibold text-foreground">{companyData.founder}</span> ({companyData.designation}) · UDYAM:{" "}
              <span className="font-mono text-accent">{companyData.udyamRegistration}</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              {companyData.institution.incubation} · {companyData.institution.incubationNumber}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-muted-foreground">
            <a href={companyData.orcidUrl} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
              ORCID: {companyData.orcid}
            </a>
            <span className="text-border-bright">·</span>
            <a href={companyData.zenodoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
              DOI: {companyData.zenodoDoi}
            </a>
            <span className="text-border-bright">·</span>
            <a href={companyData.contact.github} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
              GitHub Repository
            </a>
            <span className="text-border-bright">·</span>
            <a href={companyData.contact.website} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
              https://infrasenseai.online/
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

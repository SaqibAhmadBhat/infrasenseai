import Link from "next/link";
import { companyData } from "@/content/company";

export default function TeamPreview() {
  return (
    <section className="relative py-28 bg-background overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 md:px-8">
        <div className="section-label mb-6">Leadership &amp; Origin</div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight leading-[1.1] mb-6 text-balance">
              Building something{" "}
              <span className="text-gradient-teal">infrastructure-grade.</span>
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed max-w-md mb-8">
              InfraSense AI is built around physical road-survey constraints rather than black-box assumptions — combining visual detection, chassis-motion rules, and transparent geospatial reporting.
            </p>

            {/* Institution */}
            <div className="p-5 rounded-2xl border border-border bg-background-2">
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Institutional Incubation</div>
              <div className="text-sm font-semibold text-foreground mb-1">
                {companyData.institution.name}
              </div>
              <div className="text-xs text-muted-foreground mb-3">
                Incubated by <span className="text-foreground-dim font-medium">{companyData.institution.incubationShort}</span> · {companyData.institution.incubationNumber}
              </div>
              <div className="status-pill status-pill-prototype text-[9px] w-fit">
                Working Prototype · Academic Incubation
              </div>
            </div>
          </div>

          {/* Sole Founder Card */}
          <div className="flex flex-col gap-4">
            <div className="group p-6 rounded-2xl border border-border bg-background-2 hover:border-border-bright transition-all">
              <div className="flex items-start gap-5">
                <div className="w-16 h-16 rounded-xl overflow-hidden border border-accent/40 shrink-0 group-hover:border-accent transition-colors">
                  <img
                    src="/brand/founder/saqib-ahmad-bhat.jpg"
                    alt="Saqib Ahmad Bhat — Founder & Lead Architect, InfraSense AI"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-lg text-foreground">{companyData.founder}</div>
                  <div className="text-xs text-accent font-semibold mb-2">{companyData.designation}</div>
                  <div className="text-xs text-muted-foreground leading-relaxed mb-3">
                    System architecture, wheel-path fusion algorithms, computer vision evaluation, ESP32 sensor integration, and full-stack platform engineering for InfraSense AI.
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                    <a
                      href={companyData.contact.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-md border border-border bg-background-3 text-foreground-dim hover:border-accent hover:text-accent transition-colors"
                    >
                      infrasenseai.online/
                    </a>
                    <a
                      href={companyData.contact.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-md border border-border bg-background-3 text-foreground-dim hover:border-accent hover:text-accent transition-colors"
                    >
                      GitHub
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Udyam */}
            <div className="p-4 rounded-xl border border-border bg-background-3/60">
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Legal Entity</div>
              <div className="text-xs text-foreground-dim font-mono">{companyData.udyamRegistration}</div>
              <div className="text-[10px] text-muted-foreground">{companyData.classification} · Registered</div>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/about"
            className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:text-accent/80 transition-colors"
          >
            About InfraSense AI &amp; Founder
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}

import { Award, Building2, ExternalLink, Globe, Linkedin, Mail, Phone, ShieldCheck, Sparkles } from 'lucide-react';

export default function EnterpriseFooter({ compact = false }) {
  return (
    <footer className={`relative w-full overflow-hidden border-t border-white/10 bg-dark-950/95 backdrop-blur-xl ${compact ? 'mt-8 rounded-2xl border' : 'mt-12'}`}>
      {/* Ambient animated glow */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full opacity-20 blur-3xl animate-pulse-soft"
        style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.45), transparent 70%)' }}
      />

      <div className={`relative z-10 mx-auto max-w-6xl ${compact ? 'px-4 py-6 sm:px-6' : 'px-4 py-10 sm:px-6 lg:px-8'}`}>
        {/* Enterprise Two-Card Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Founder Profile Card */}
          <div className="lg:col-span-6 group rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-500/40 hover:shadow-[0_0_35px_rgba(20,184,166,0.12)]">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative shrink-0 self-start sm:self-auto">
                <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-teal-400/50 shadow-[0_0_20px_rgba(20,184,166,0.2)] transition-transform duration-300 group-hover:scale-105">
                  <img
                    src="/app/founder.jpg"
                    alt="Saqib Ahmad Bhat — Founder & Lead Architect, InfraSense AI"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <span
                  title="Verified Founder"
                  className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-teal-500 text-slate-950 shadow-lg ring-2 ring-dark-950"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-widest text-teal-400">
                    <Sparkles className="w-3 h-3" />
                    Founder &amp; Lead Architect
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/25 text-[10px] font-mono text-teal-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                    MSME REGISTERED
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white tracking-tight">Saqib Ahmad Bhat</h3>
                <p className="text-xs text-gray-400 mt-0.5 mb-3">
                  InfraSense AI · AIoT Road Infrastructure Intelligence
                </p>

                <div className="flex flex-wrap gap-2">
                  <a
                    href="tel:+917006557535"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-200 hover:border-teal-400/40 hover:text-teal-300 transition-all"
                  >
                    <Phone className="w-3.5 h-3.5 text-teal-400" />
                    <span>7006557535</span>
                  </a>
                  <a
                    href="mailto:saqibahmadbhat885@gmail.com"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-200 hover:border-teal-400/40 hover:text-teal-300 transition-all max-w-full"
                  >
                    <Mail className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span className="truncate">saqibahmadbhat885@gmail.com</span>
                  </a>
                  <a
                    href="https://www.linkedin.com/in/saqibahmadbhat/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/15 border border-teal-500/35 text-xs font-semibold text-teal-300 hover:bg-teal-500/25 transition-all"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3 opacity-75" />
                  </a>
                  <a
                    href="https://infrasenseai.online/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-200 hover:border-teal-400/40 hover:text-teal-300 transition-all"
                  >
                    <Globe className="w-3.5 h-3.5 text-teal-400" />
                    <span>infrasenseai.online</span>
                  </a>
                  <a
                    href="https://github.com/SaqibAhmadBhat/infrasenseai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-200 hover:border-teal-400/40 hover:text-teal-300 transition-all"
                  >
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3 opacity-75" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Incubation & Registration Card */}
          <div className="lg:col-span-6 group rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-[0_0_35px_rgba(59,130,246,0.12)]">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-blue-400">
                <Building2 className="w-3.5 h-3.5" />
                Enterprise &amp; Incubation Credentials
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-gray-300">
                2026–27
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                <div className="text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1 flex items-center gap-1.5">
                  <Award className="w-3 h-3 text-teal-400" />
                  Udyam Registration ID
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-white">
                  UDYAM-JK-04-0054839
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                <div className="text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-blue-400" />
                  Incubation Reg. No.
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-teal-300 break-all">
                  CIN:U88900TN2026NPL195679
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs text-gray-300 leading-relaxed">
              <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block mb-0.5">
                Incubated By
              </span>
              <span className="font-semibold text-white">
                GCE TIRUNELVELI Incubation Forum
              </span>
              , Government College of Engineering, Tirunelveli – 627007
            </div>
          </div>
        </div>

        {/* Bottom Enterprise Legal Strip */}
        <div className="mt-6 pt-5 border-t border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-gray-400">
          <div className="space-y-0.5">
            <p className="text-gray-300">
              © {new Date().getFullYear()} <span className="font-semibold text-white">InfraSense AI</span> · Saqib Ahmad Bhat (Founder &amp; Lead Architect) ·{' '}
              <span className="font-mono text-teal-400">UDYAM-JK-04-0054839</span>
            </p>
            <p className="text-[11px] text-gray-500">
              Incubated by GCE TIRUNELVELI Incubation Forum, Government College of Engineering, Tirunelveli – 627007 · CIN:U88900TN2026NPL195679
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            <a href="https://orcid.org/0009-0003-9248-6174" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-teal-300 transition-colors">
              ORCID: 0009-0003-9248-6174
            </a>
            <span className="text-white/20">·</span>
            <a href="https://doi.org/10.5281/zenodo.25728255" target="_blank" rel="noopener noreferrer" className="text-teal-400 hover:text-teal-300 transition-colors">
              DOI: 10.5281/zenodo.25728255
            </a>
            <span className="text-white/20">·</span>
            <a href="/demo" className="text-teal-400 hover:text-teal-300 transition-colors">
              Interactive Demo
            </a>
            <span className="text-white/20">·</span>
            <a href="/overview" className="text-gray-400 hover:text-white transition-colors">
              Overview
            </a>
            <span className="text-white/20">·</span>
            <a href="/about" className="text-gray-400 hover:text-white transition-colors">
              About
            </a>
            <span className="text-white/20">·</span>
            <a href="/contact" className="text-gray-400 hover:text-white transition-colors">
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

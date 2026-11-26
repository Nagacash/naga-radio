import { ShelfSection } from '../data/mixes';

interface FooterProps {
  onSelectShelf: (shelf: ShelfSection) => void;
  onOpenPolicy: () => void;
  onOpenSubmit: () => void;
}

export function Footer({ onSelectShelf, onOpenPolicy, onOpenSubmit }: FooterProps) {
  return (
    <footer className="mt-12 border-t-[3px] border-[#121316] bg-[#F4C430] text-[#121316] pb-40 lg:pb-28">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-7 flex items-start gap-4">
          <img
            src="/assets/aistudio/naga-logo_5bd12d3d.png"
            alt="Naga Radio Emblem"
            className="w-14 h-14 object-contain object-top shrink-0 hidden sm:block"
          />
          <div className="space-y-2.5">
            <p className="font-display text-base font-extrabold uppercase tracking-[0.04em] text-[#121316]">
              NAGA RADIO HUB · COPYRIGHT &amp; DJ RESPONSIBILITY NOTICE
            </p>
            <p className="text-xs sm:text-sm text-[#121316]/90 leading-relaxed max-w-2xl font-medium">
              Naga Radio Hub does <strong className="text-[#121316]">not</strong> own copyrights, host, or store any music or artwork. Every set streams via official <span className="font-bold">Mixcloud</span> and <span className="font-bold">SoundCloud</span> creator widgets. All DJs and uploaders are solely responsible for their sets, clearances, and content.
            </p>
          </div>
        </div>

        <div className="md:col-span-5 flex flex-col sm:flex-row md:justify-end gap-6 sm:gap-10 text-xs font-mono font-bold uppercase tracking-[0.06em]">
          <div className="space-y-2">
            <p className="text-[#121316]/70">SHELVES</p>
            <ul className="space-y-1.5 text-[#121316]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectShelf('ALL SETS')}
                  className="hover:text-[#2E6BFF] transition-colors cursor-pointer"
                >
                  All Curated Sets
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectShelf('ROTATION')}
                  className="hover:text-[#2E6BFF] transition-colors cursor-pointer"
                >
                  Active Rotation
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectShelf('GUEST PICKS')}
                  className="hover:text-[#2E6BFF] transition-colors cursor-pointer"
                >
                  Guest Picks
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectShelf('ARCHIVES')}
                  className="hover:text-[#2E6BFF] transition-colors cursor-pointer"
                >
                  Archives
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-[#121316]/70">RIGHTS &amp; SUBMISSIONS</p>
            <ul className="space-y-2 text-[#121316]">
              <li>
                <button
                  type="button"
                  onClick={onOpenPolicy}
                  className="hover:text-[#2E6BFF] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Copyright &amp; DJ Policy
                </button>
              </li>
              <li>
                <a
                  href="mailto:maurice@nagacodex.cloud?subject=Naga%20Radio%20Hub%20Contact"
                  className="hover:text-[#2E6BFF] underline underline-offset-4 transition-colors normal-case"
                >
                  maurice@nagacodex.cloud
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSubmit}
                  className="px-3 py-1.5 bg-[#121316] text-[#F4C430] hover:bg-[#2E6BFF] hover:text-white transition-colors cursor-pointer"
                >
                  Submit a Mix ↗
                </button>
              </li>
              <li className="text-[#121316]/75 pt-1">Naga Audio Zine · 2026</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Powered By & Design Credit Bar */}
      <div className="border-t-2 border-[#121316]/20 bg-[#121316] text-[#FAF5E8]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono font-bold uppercase tracking-[0.06em]">
          <p>
            POWERED BY{' '}
            <a
              href="https://nagaclub.de"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#F4C430] underline underline-offset-4 hover:text-[#FF5A36] transition-colors"
            >
              NAGACLUB.DE (NAGA APPAREL)
            </a>
          </p>
          <p>
            DESIGNED BY{' '}
            <a
              href="https://nagacodex.cloud"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#22C58B] underline underline-offset-4 hover:text-[#F4C430] transition-colors"
            >
              NAGACODEX.CLOUD
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

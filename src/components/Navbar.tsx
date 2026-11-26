import { useState } from 'react';
import { LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { SHELF_SECTIONS, ShelfSection } from '../data/mixes';

interface NavbarProps {
  activeView: 'landing' | 'hub' | 'policy';
  activeShelf: ShelfSection;
  onSelectLanding: () => void;
  onSelectShelf: (shelf: ShelfSection) => void;
  onSelectPolicy: () => void;
  onOpenSubmit: () => void;
  onOpenApprovalQueue: () => void;
  onAdminLogin: () => void;
  onSignOut: () => void;
  userEmail: string | null;
  isAdmin: boolean;
  pendingCount: number;
  isPlaying: boolean;
  activeMixEpisode?: string;
}

export function Navbar({
  activeView,
  activeShelf,
  onSelectLanding,
  onSelectShelf,
  onSelectPolicy,
  onOpenSubmit,
  onOpenApprovalQueue,
  onAdminLogin,
  onSignOut,
  userEmail,
  isAdmin,
  pendingCount,
  isPlaying,
  activeMixEpisode,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleShelfClick = (shelf: ShelfSection) => {
    onSelectShelf(shelf);
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      const gridEl = document.getElementById('mixes-grid');
      if (gridEl) {
        gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 30);
  };

  const handlePolicyClick = () => {
    onSelectPolicy();
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-30 border-b-[3px] border-[#121316] bg-[#FAF5E8]/95 backdrop-blur-sm">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: User's Naga Cobra Logo + Bold Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectLanding();
            setMobileMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2 sm:gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-none"
        >
          <img
            src="/assets/aistudio/naga-logo_5bd12d3d.png"
            alt="Naga Radio Cobra Emblem"
            className="w-8 h-8 sm:w-10 sm:h-10 object-contain object-top shrink-0 transition-transform duration-150 group-hover:scale-105"
          />
          <span className="font-display text-sm sm:text-xl font-extrabold uppercase tracking-[-0.02em] text-[#121316] group-hover:text-[#2E6BFF] transition-colors">
            NAGA RADIO
          </span>
        </a>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav aria-label="Curated Shelves and Policy" className="hidden lg:flex items-center gap-6">
          {SHELF_SECTIONS.map((shelf) => {
            const isActive = activeView === 'hub' && activeShelf === shelf;
            return (
              <button
                key={shelf}
                type="button"
                onClick={() => handleShelfClick(shelf)}
                className={`relative py-1.5 text-xs font-mono font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#121316]' : 'text-[#4B525C] hover:text-[#121316]'
                }`}
              >
                {shelf}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[5px] bg-[#F4C430] border-t-2 border-x-2 border-[#121316]"
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handlePolicyClick}
            className={`relative py-1.5 text-xs font-mono font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'policy' ? 'text-[#121316]' : 'text-[#4B525C] hover:text-[#121316]'
            }`}
          >
            POLICY
            {activeView === 'policy' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[17px] h-[5px] bg-[#2E6BFF] border-t-2 border-x-2 border-[#121316]"
              />
            )}
          </button>
        </nav>

        {/* Zone 3: Live Status + Admin Auth + Comic CTA Button */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden xl:flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.06em] text-[#121316] whitespace-nowrap shrink-0">
            <span
              aria-hidden="true"
              className={`inline-block w-2.5 h-2.5 border-2 border-[#121316] ${
                isPlaying ? 'bg-[#FF5A36]' : 'bg-[#F4C430]'
              }`}
            />
            <span>
              {isPlaying && activeMixEpisode ? `ON AIR · ${activeMixEpisode}` : 'CURATED ROTATION'}
            </span>
          </div>

          {userEmail ? (
            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              {isAdmin ? (
                <button
                  type="button"
                  onClick={onOpenApprovalQueue}
                  title={`Signed in as Admin (${userEmail})`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-mono font-bold uppercase tracking-[0.05em] bg-[#22C58B] text-[#121316] border-2 border-[#121316] shadow-[2px_2px_0px_#121316] hover:bg-[#F4C430] whitespace-nowrap cursor-pointer min-h-[40px] tabular-nums"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  ADMIN ({pendingCount})
                </button>
              ) : (
                <span
                  title={`Signed in as ${userEmail}`}
                  className="px-2.5 py-2 text-[11px] font-mono font-bold uppercase bg-white text-[#4B525C] border-2 border-[#121316] max-w-[140px] truncate min-h-[40px] flex items-center"
                >
                  {userEmail.split('@')[0]}
                </span>
              )}
              <button
                type="button"
                onClick={onSignOut}
                title={`Sign out (${userEmail})`}
                aria-label={`Sign out (${userEmail})`}
                className="p-2 bg-white text-[#121316] border-2 border-[#121316] hover:bg-[#FF5A36] shadow-[2px_2px_0px_#121316] cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAdminLogin}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-mono font-bold uppercase tracking-[0.05em] bg-white text-[#121316] border-2 border-[#121316] shadow-[2px_2px_0px_#121316] hover:bg-[#F4C430] whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              ADMIN LOGIN
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSubmit}
            className="px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-display font-extrabold uppercase tracking-[0.04em] bg-[#FF5A36] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] hover:bg-[#F4C430] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            SUBMIT A MIX
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 text-[#121316] border-2 border-[#121316] bg-[#F4C430] shadow-[2px_2px_0px_#121316] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Shelf Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t-2 border-[#121316] bg-[#FFFDF7] px-4 py-3">
          <div className="flex items-center justify-between pb-3 mb-2 border-b-2 border-[#121316] text-[11px] font-mono font-bold uppercase tracking-[0.06em] text-[#121316]">
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block w-2.5 h-2.5 border-2 border-[#121316] ${
                  isPlaying ? 'bg-[#FF5A36]' : 'bg-[#F4C430]'
                }`}
              />
              {isPlaying && activeMixEpisode ? `ON AIR · ${activeMixEpisode}` : 'CURATED ROTATION'}
            </span>
          </div>
          <nav className="grid grid-cols-2 gap-2.5">
            {SHELF_SECTIONS.map((shelf) => {
              const isActive = activeView === 'hub' && activeShelf === shelf;
              return (
                <button
                  key={shelf}
                  type="button"
                  onClick={() => handleShelfClick(shelf)}
                  className={`px-3 py-2.5 text-left text-xs font-mono font-bold uppercase tracking-[0.06em] border-2 border-[#121316] whitespace-nowrap ${
                    isActive
                      ? 'bg-[#F4C430] text-[#121316] shadow-[2px_2px_0px_#121316]'
                      : 'bg-white text-[#121316] hover:bg-[#FAF5E8]'
                  }`}
                >
                  {shelf}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handlePolicyClick}
              className={`col-span-2 px-3 py-2.5 text-left text-xs font-mono font-bold uppercase tracking-[0.06em] border-2 border-[#121316] whitespace-nowrap ${
                activeView === 'policy'
                  ? 'bg-[#2E6BFF] text-white shadow-[2px_2px_0px_#121316]'
                  : 'bg-white text-[#121316] hover:bg-[#FAF5E8]'
              }`}
            >
              POLICY &amp; COPYRIGHT DISCLAIMER
            </button>
            {userEmail ? (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenApprovalQueue();
                    }}
                    className="col-span-2 px-3 py-2.5 text-left text-xs font-mono font-bold uppercase tracking-[0.06em] border-2 border-[#121316] bg-[#22C58B] text-[#121316] whitespace-nowrap flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    ADMIN QUEUE ({pendingCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignOut();
                  }}
                  className="col-span-2 px-3 py-2.5 text-left text-xs font-mono font-bold uppercase tracking-[0.06em] border-2 border-[#121316] bg-white text-[#121316] whitespace-nowrap flex items-center justify-between"
                >
                  <span className="truncate">SIGNED IN: {userEmail}</span>
                  <span className="text-[#FF5A36]">SIGN OUT</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onAdminLogin();
                }}
                className="col-span-2 px-3 py-2.5 text-left text-xs font-mono font-bold uppercase tracking-[0.06em] border-2 border-[#121316] bg-[#F4C430] text-[#121316] whitespace-nowrap flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                ADMIN LOGIN (GOOGLE)
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

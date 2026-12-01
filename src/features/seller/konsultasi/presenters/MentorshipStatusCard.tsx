import React from 'react';
import { Award, ChevronDown, ChevronUp } from 'lucide-react';

interface MentorshipStatusCardProps {
  isActive: boolean;
  isSettingsOpen: boolean;
  onToggleActive: (nextActive: boolean) => void;
  onToggleSettings: () => void;
}

export const MentorshipStatusCard: React.FC<MentorshipStatusCardProps> = ({
  isActive,
  isSettingsOpen,
  onToggleActive,
  onToggleSettings,
}) => {
  return (
    <section className="rounded-2xl border border-[#e3eae3] bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eaf5ed] text-[#1F5130]">
            <Award className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold text-[#111827] sm:text-lg">
                Status Pendaftaran Mentorship
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                  isActive
                    ? 'bg-[#eaf5ed] text-[#1F5130] border border-[#cde6d4]'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                }`}
              >
                {isActive ? 'Terbuka' : 'Tertutup'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-gray-600 sm:text-sm">
              {isActive
                ? 'Layanan Anda aktif. Calon pembeli dapat melihat atau memesan sesi Anda saat ini.'
                : 'Layanan Anda nonaktif. Calon pembeli tidak dapat memesan sesi baru hingga Anda mengaktifkannya.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 md:justify-end md:border-t-0 md:pt-0">
          <button
            type="button"
            onClick={onToggleSettings}
            aria-expanded={isSettingsOpen}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#d1dbd1] bg-white px-4 py-2 text-xs font-semibold text-[#1F5130] transition-colors hover:bg-[#f4f7f4] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/35"
          >
            <span>Pengaturan</span>
            {isSettingsOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label={isActive ? 'Nonaktifkan layanan mentorship' : 'Aktifkan layanan mentorship'}
            onClick={() => onToggleActive(!isActive)}
            className="inline-flex min-h-[40px] items-center gap-2.5 rounded-full px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[#1F5130]/35"
          >
            <span className="text-xs font-semibold text-gray-700">
              {isActive ? 'Aktif' : 'Nonaktif'}
            </span>
            <span
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                isActive ? 'bg-[#1F5130]' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  isActive ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};

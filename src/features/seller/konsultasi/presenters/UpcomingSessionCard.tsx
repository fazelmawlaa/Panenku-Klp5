import React from 'react';
import { CalendarClock, Video } from 'lucide-react';
import type { UpcomingSession } from '@/types/mentorship';

interface UpcomingSessionCardProps {
  sessions: UpcomingSession[];
  onEnterRoom: (sessionId: string) => void;
}

export const UpcomingSessionCard: React.FC<UpcomingSessionCardProps> = ({
  sessions,
  onEnterRoom,
}) => {
  return (
    <section className="rounded-2xl border border-[#e3eae3] bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#111827] sm:text-lg">Sesi Mendatang</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Jadwal sesi aktif yang siap Anda masuki bersama calon petani.
          </p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-[#fafcfa] px-4 py-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eaf5ed] text-[#1F5130]">
            <CalendarClock className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-[#111827]">
            Belum ada sesi mendatang saat ini
          </p>
          <p className="mt-1 max-w-md text-xs text-gray-500">
            Verifikasi permintaan pembayaran di atas untuk menjadwalkan sesi konsultasi aktif
            berikutnya.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="flex flex-col gap-4 rounded-xl border border-[#cde6d4] bg-emerald-50/70 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1F5130] font-bold text-white">
                <Video className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1F5130]">
                  SESI MENDATANG • {session.id}
                </span>
                <h3 className="mt-1 text-sm font-bold text-[#111827]">{session.topic}</h3>
                <p className="mt-0.5 text-xs text-gray-600">
                  Bersama: {session.partnerName} • Jadwal: {session.scheduleLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEnterRoom(session.id)}
                className="min-h-[40px] shrink-0 rounded-full bg-[#1F5130] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173f25] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/40"
              >
                Masuk Ruang
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

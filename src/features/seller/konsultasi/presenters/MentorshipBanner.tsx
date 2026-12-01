import React from 'react';
import consultationBg from '@/assets/consultation_bg.jpg';

export const MentorshipBanner: React.FC = () => {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#1F5130]/20 shadow-sm">
      <img
        src={consultationBg}
        alt="Hamparan sawah pertanian Indonesia"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#133820]/95 via-[#1F5130]/88 to-[#1F5130]/75"
        aria-hidden="true"
      />
      <div className="relative z-10 px-6 py-7 sm:px-8 sm:py-9">
        <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-200/90">
          LAYANAN KONSULTASI
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Kelola Mentorship &amp;{' '}
          <span className="font-serif italic font-normal text-[#86efac]">
            Sesi Tanya Jawab
          </span>
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-emerald-50/85 sm:text-sm">
          Atur tarif, jadwal ketersediaan, verifikasi pembayaran masuk, serta dampingi calon
          petani secara langsung melalui ruang konsultasi.
        </p>
      </div>
    </section>
  );
};

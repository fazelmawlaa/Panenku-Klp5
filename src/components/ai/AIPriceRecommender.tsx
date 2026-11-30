import React, { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  CheckCircle,
  Lightbulb,
  ArrowRight,
  Loader2,
  HelpCircle,
} from 'lucide-react';
import { aiService } from '@/services/AIService';
import type { AIPricingAdvice } from '@/types';

interface AIPriceRecommenderProps {
  productName: string;
  category: string;
  type: string;
  origin?: string;
  cultivation?: 'Organik' | 'Konvensional';
  unit?: string;
  currentPrice: number;
  onApplyPrice: (price: number) => void;
}

export const AIPriceRecommender: React.FC<AIPriceRecommenderProps> = ({
  productName,
  category,
  type,
  origin,
  cultivation,
  unit = 'kg',
  currentPrice,
  onApplyPrice,
}) => {
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<AIPricingAdvice | null>(null);
  const [applied, setApplied] = useState(false);

  const handleGetRecommendation = async () => {
    if (!productName.trim()) {
      alert('Silakan isi nama produk terlebih dahulu agar AI dapat menganalisis harga pasar.');
      return;
    }

    setLoading(true);
    setApplied(false);

    try {
      const result = await aiService.getPricingRecommendation({
        productName,
        category,
        type,
        origin,
        cultivation,
        unit,
      });
      setAdvice(result);
    } catch (e) {
      console.error('Failed to get pricing advice:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = (price: number) => {
    onApplyPrice(price);
    setApplied(true);
    setTimeout(() => setApplied(false), 3000);
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="bg-gradient-to-br from-emerald-50 via-teal-50/40 to-green-50 border border-emerald-200/80 rounded-2xl p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              Panenku AI Smart Price Advisor
              <span className="text-[10px] bg-emerald-600 text-white font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                AI Powered
              </span>
            </h4>
            <p className="text-xs text-gray-600">
              Rekomendasi harga jual kompetitif & menguntungkan berbasis kecerdasan buatan
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGetRecommendation}
          disabled={loading || !productName.trim()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-all shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Menganalisis Pasar...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              {advice ? 'Analisis Ulang' : 'Minta Saran Harga AI'}
            </>
          )}
        </button>
      </div>

      {/* Belum ada analisis */}
      {!advice && !loading && (
        <div className="bg-white/70 backdrop-blur-xs rounded-xl p-3 border border-emerald-100 flex items-center justify-between text-xs text-gray-600">
          <span className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            Masukkan nama komoditas di form, lalu klik tombol di kanan atas untuk melihat rekomendasi harga wajar.
          </span>
          <span className="text-gray-400 font-mono text-[11px]">
            Harga input Anda: {currentPrice ? formatRupiah(currentPrice) : 'Rp 0'}
          </span>
        </div>
      )}

      {/* Hasil Analisis AI */}
      {advice && (
        <div className="mt-4 space-y-3.5">
          {/* Main Price Card */}
          <div className="bg-white rounded-xl p-4 border border-emerald-200/90 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-gray-100">
              {/* Rekomendasi Utama */}
              <div className="sm:col-span-1 bg-emerald-50/70 p-3 rounded-lg border border-emerald-200/60">
                <p className="text-[11px] font-medium text-emerald-800">Saran Harga Optimal</p>
                <p className="text-xl font-extrabold text-emerald-700 mt-0.5">
                  {formatRupiah(advice.recommendedPrice)}
                  <span className="text-xs font-normal text-gray-600"> /{unit}</span>
                </p>
                <p className="text-[10px] text-emerald-700 font-medium mt-1">
                  Margin maksimal & bersaing
                </p>
              </div>

              {/* Rentang Pasar */}
              <div className="bg-gray-50/80 p-3 rounded-lg border border-gray-200/60">
                <p className="text-[11px] font-medium text-gray-600">Rentang Pasar (Min - Max)</p>
                <p className="text-sm font-bold text-gray-800 mt-1">
                  {formatRupiah(advice.minPrice)} - {formatRupiah(advice.maxPrice)}
                </p>
                <p className="text-[10px] text-gray-500 mt-1">Berdasarkan pasar grosir & eceran</p>
              </div>

              {/* Permintaan Pasar */}
              <div className="bg-gray-50/80 p-3 rounded-lg border border-gray-200/60">
                <p className="text-[11px] font-medium text-gray-600">Tingkat Permintaan</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      advice.demandLevel === 'Tinggi'
                        ? 'bg-green-500'
                        : advice.demandLevel === 'Sedang'
                        ? 'bg-amber-500'
                        : 'bg-blue-500'
                    }`}
                  />
                  <span className="text-sm font-bold text-gray-800">{advice.demandLevel}</span>
                </div>
                <p className="text-[10px] text-gray-500 mt-1">Tren serapan pasar saat ini</p>
              </div>
            </div>

            {/* Analisis Pasar & Keunggulan */}
            <div className="pt-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-gray-700">
                <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-gray-900">Analisis Pasar: </strong>
                  {advice.marketAnalysis}
                </p>
              </div>

              {advice.competitiveEdge && (
                <div className="flex items-start gap-2 text-xs text-gray-700">
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-gray-900">Keunggulan Strategis: </strong>
                    {advice.competitiveEdge}
                  </p>
                </div>
              )}
            </div>

            {/* Tips Jual Cepat */}
            {advice.sellingTips && advice.sellingTips.length > 0 && (
              <div className="mt-3 bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100">
                <p className="text-[11px] font-bold text-emerald-900 mb-1 flex items-center gap-1">
                  <span>💡 Tips Penjualan Sukses dari AI:</span>
                </p>
                <ul className="text-xs text-gray-700 space-y-1 list-disc list-inside">
                  {advice.sellingTips.map((tip, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action Bar */}
            <div className="mt-3.5 pt-3 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs text-gray-500">
                Harga saat ini di form: <strong>{formatRupiah(currentPrice || 0)}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApply(advice.minPrice)}
                  className="px-2.5 py-1 text-[11px] font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                  title="Gunakan harga batas bawah untuk penjualan cepat"
                >
                  Terapkan Min ({formatRupiah(advice.minPrice)})
                </button>

                <button
                  type="button"
                  onClick={() => handleApply(advice.recommendedPrice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs transition"
                >
                  {applied ? (
                    <>
                      <CheckCircle className="w-3.5 h-3.5" />
                      Harga Diterapkan!
                    </>
                  ) : (
                    <>
                      <span>Terapkan Saran ({formatRupiah(advice.recommendedPrice)})</span>
                      <ArrowRight className="w-3 h-3" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

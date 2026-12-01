import React, { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  CheckCircle,
  ArrowRight,
  Loader2,
  Zap,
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
    setTimeout(() => setApplied(false), 2000);
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="relative bg-gradient-to-br from-emerald-500 via-teal-600 to-green-600 rounded-2xl p-6 shadow-lg overflow-hidden">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-32 h-32 bg-white rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-0 w-40 h-40 bg-white rounded-full blur-3xl animate-pulse delay-700"></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                AI Smart Price Advisor
                <span className="text-[9px] bg-amber-400 text-amber-900 font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                  AI Powered
                </span>
              </h4>
              <p className="text-xs text-emerald-50/90">Saran harga berbasis pasar real-time</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGetRecommendation}
            disabled={loading || !productName.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-emerald-700 bg-white hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-md hover:shadow-lg transition-all shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menganalisis...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                Analisis Harga
              </>
            )}
          </button>
        </div>

        {/* Hasil Analisis - Simple & Clean */}
        {advice ? (
          <div className="bg-white/95 backdrop-blur-sm rounded-xl p-5 shadow-xl">
            {/* Price Range Cards */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              {/* Min Price */}
              <div className="text-center">
                <div className="text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Minimum
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-xl p-3 hover:shadow-md transition-shadow">
                  <div className="text-xl font-black text-blue-700">
                    {formatRupiah(advice.minPrice)}
                  </div>
                  <div className="text-[10px] text-blue-600 mt-1 font-medium">/{unit}</div>
                </div>
              </div>

              {/* Recommended Price - Highlighted */}
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1.5">
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
                    Rekomendasi
                  </span>
                </div>
                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 border-2 border-emerald-400 rounded-xl p-3 shadow-lg hover:shadow-xl transition-shadow relative overflow-hidden">
                  {/* Sparkle effect */}
                  <div className="absolute top-0 right-0 w-16 h-16 bg-white/20 rounded-full blur-2xl"></div>
                  <div className="relative text-2xl font-black text-white">
                    {formatRupiah(advice.recommendedPrice)}
                  </div>
                  <div className="text-[10px] text-emerald-100 mt-1 font-bold">/{unit}</div>
                  <div className="absolute bottom-1 right-2">
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                  </div>
                </div>
              </div>

              {/* Max Price */}
              <div className="text-center">
                <div className="text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Maximum
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-200 rounded-xl p-3 hover:shadow-md transition-shadow">
                  <div className="text-xl font-black text-purple-700">
                    {formatRupiah(advice.maxPrice)}
                  </div>
                  <div className="text-[10px] text-purple-600 mt-1 font-medium">/{unit}</div>
                </div>
              </div>
            </div>

            {/* Demand Level Badge */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <span className="text-xs text-gray-500 font-medium">Permintaan Pasar:</span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  advice.demandLevel === 'Tinggi'
                    ? 'bg-green-100 text-green-700 border border-green-300'
                    : advice.demandLevel === 'Sedang'
                    ? 'bg-amber-100 text-amber-700 border border-amber-300'
                    : 'bg-blue-100 text-blue-700 border border-blue-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    advice.demandLevel === 'Tinggi'
                      ? 'bg-green-500 animate-pulse'
                      : advice.demandLevel === 'Sedang'
                      ? 'bg-amber-500'
                      : 'bg-blue-500'
                  }`}
                />
                {advice.demandLevel}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleApply(advice.recommendedPrice)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-md hover:shadow-lg transition-all"
              >
                {applied ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Diterapkan!
                  </>
                ) : (
                  <>
                    <span>Terapkan Harga Optimal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {/* Current Price Info */}
            {currentPrice > 0 && (
              <div className="mt-3 text-center">
                <span className="text-xs text-gray-500">
                  Harga saat ini: <strong className="text-gray-700">{formatRupiah(currentPrice)}</strong>
                  {currentPrice < advice.minPrice && (
                    <span className="ml-2 text-red-600 font-semibold">▼ Terlalu rendah</span>
                  )}
                  {currentPrice > advice.maxPrice && (
                    <span className="ml-2 text-amber-600 font-semibold">▲ Terlalu tinggi</span>
                  )}
                  {currentPrice >= advice.minPrice && currentPrice <= advice.maxPrice && (
                    <span className="ml-2 text-green-600 font-semibold">✓ Dalam rentang wajar</span>
                  )}
                </span>
              </div>
            )}
          </div>
        ) : !loading ? (
          <div className="bg-white/90 backdrop-blur-sm rounded-xl p-4 text-center border-2 border-dashed border-white/40">
            <Sparkles className="w-10 h-10 text-emerald-600 mx-auto mb-2 opacity-50" />
            <p className="text-sm text-gray-600 font-medium">
              Klik tombol <strong>"Analisis Harga"</strong> untuk mendapat saran harga AI
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

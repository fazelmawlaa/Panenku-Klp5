import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Loader2,
  X,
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
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close tooltip when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        showTooltip &&
        tooltipRef.current &&
        buttonRef.current &&
        !tooltipRef.current.contains(event.target as Node) &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setShowTooltip(false);
      }
    };

    // Close tooltip when pressing ESC
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showTooltip) {
        setShowTooltip(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showTooltip]);

  const handleGetRecommendation = async () => {
    if (!productName.trim()) {
      alert('Silakan isi nama produk terlebih dahulu agar AI dapat menganalisis harga pasar.');
      return;
    }

    setLoading(true);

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
      setShowTooltip(true);
    } catch (e) {
      console.error('Failed to get pricing advice:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = (price: number) => {
    onApplyPrice(price);
    setShowTooltip(false);
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="relative inline-block shrink-0">
      {/* AI Button - Small icon next to price input */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleGetRecommendation}
        disabled={loading || !productName.trim()}
        className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap h-full"
        title="Minta saran harga AI"
      >
        {loading ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Menganalisis...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-3.5 h-3.5" />
            <span>Saran AI</span>
          </>
        )}
      </button>

      {/* Tooltip Popup - Shows price recommendation on the right */}
      {advice && showTooltip && (
        <div 
          ref={tooltipRef}
          className="fixed sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 sm:translate-x-0 sm:translate-y-0 z-50 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-gray-200 p-4"
        >
          {/* Arrow pointer for desktop - pointing up to button */}
          <div className="hidden sm:block absolute -top-2 right-4 w-4 h-4 bg-white border-t border-l border-gray-200 rotate-45"></div>
          
          {/* Close button - Bigger and easier to click */}
          <button
            onClick={() => setShowTooltip(false)}
            className="absolute top-3 right-3 w-6 h-6 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors z-10"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100 pr-6">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-800">Rekomendasi Harga AI</h4>
              <p className="text-[10px] text-gray-500">Berdasarkan analisis pasar</p>
            </div>
          </div>

          {/* Price Range */}
          <div className="space-y-2 mb-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Rentang Pasar:</span>
              <span className="font-medium text-gray-700">
                Rp{formatRupiah(advice.minPrice)} - Rp{formatRupiah(advice.maxPrice)}
              </span>
            </div>
            
            {/* Recommended Price - Highlighted */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-700">Harga Rekomendasi:</span>
                <span className="text-lg font-bold text-emerald-700">
                  Rp{formatRupiah(advice.recommendedPrice)}
                  <span className="text-xs font-normal text-gray-600 ml-0.5">/{unit}</span>
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Permintaan:</span>
              <span className={`font-medium ${
                advice.demandLevel === 'Tinggi' ? 'text-green-600' :
                advice.demandLevel === 'Sedang' ? 'text-amber-600' : 'text-blue-600'
              }`}>
                {advice.demandLevel}
              </span>
            </div>
          </div>

          {/* Apply Button */}
          <button
            type="button"
            onClick={() => handleApply(advice.recommendedPrice)}
            className="w-full py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
          >
            Terapkan Harga (Rp{formatRupiah(advice.recommendedPrice)})
          </button>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import type { Weekday } from '@/types/mentorship';

const WEEKDAYS: Weekday[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

interface WeekdayPickerProps {
  selectedDays: Weekday[];
  onChange: (days: Weekday[]) => void;
  error?: string;
}

export const WeekdayPicker: React.FC<WeekdayPickerProps> = ({
  selectedDays,
  onChange,
  error,
}) => {
  const toggleDay = (day: Weekday) => {
    const exists = selectedDays.includes(day);
    const next = exists
      ? selectedDays.filter((item) => item !== day)
      : [...selectedDays, day];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <span className="block text-xs font-semibold text-gray-700">
        Hari Tersedia <span className="text-red-600">*</span>
      </span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih hari tersedia">
        {WEEKDAYS.map((day) => {
          const isSelected = selectedDays.includes(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(day)}
              aria-pressed={isSelected}
              className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#1F5130]/35 ${
                isSelected
                  ? 'bg-[#1F5130] text-white shadow-xs hover:bg-[#173f25]'
                  : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
};

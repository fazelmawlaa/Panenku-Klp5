import React, { useEffect } from 'react';
import { useForm, useWatch, type FieldErrors, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { Banknote, Clock } from 'lucide-react';
import type {
  MentorshipSettings,
  PaymentAccountDetail,
  PaymentMethod,
  Weekday,
} from '@/types/mentorship';
import { WeekdayPicker } from './WeekdayPicker';
import { PaymentMethodGrid } from './PaymentMethodGrid';
import { PaymentDetailFields } from './PaymentDetailFields';

const weekdaySchema = z.enum([
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
]);

const paymentMethodSchema = z.enum([
  'BCA',
  'BSI',
  'BNI',
  'Mandiri',
  'DANA',
  'OVO',
  'ShopeePay',
]);

const paymentDetailSchema = z.object({
  accountNumber: z.string(),
  accountHolder: z.string(),
});

const settingsSchema = z
  .object({
    hourlyRate: z
      .number({ message: 'Tarif per jam wajib berupa angka' })
      .min(10000, 'Tarif minimal Rp10.000 per jam')
      .max(1000000, 'Tarif maksimal Rp1.000.000 per jam'),
    expertise: z
      .string()
      .trim()
      .min(1, 'Keahlian & topik utama wajib diisi'),
    experienceYears: z
      .number({ message: 'Pengalaman wajib berupa angka' })
      .min(0, 'Pengalaman minimal 0 tahun')
      .max(80, 'Pengalaman maksimal 80 tahun'),
    availableDays: z
      .array(weekdaySchema)
      .min(1, 'Pilih minimal satu hari tersedia'),
    startTime: z.string().min(1, 'Jam mulai wajib diisi'),
    endTime: z.string().min(1, 'Jam selesai wajib diisi'),
    paymentMethods: z
      .array(paymentMethodSchema)
      .min(1, 'Pilih minimal satu metode pembayaran'),
    paymentDetails: z.record(z.string(), paymentDetailSchema),
  })
  .superRefine((data, ctx) => {
    if (data.startTime && data.endTime && data.endTime <= data.startTime) {
      ctx.addIssue({
        code: 'custom',
        path: ['endTime'],
        message: 'Jam selesai harus lebih akhir dari jam mulai',
      });
    }

    for (const method of data.paymentMethods) {
      const detail = data.paymentDetails[method];
      const numberVal = detail?.accountNumber?.trim() ?? '';
      const holderVal = detail?.accountHolder?.trim() ?? '';

      if (!numberVal) {
        ctx.addIssue({
          code: 'custom',
          path: ['paymentDetails', method, 'accountNumber'],
          message: 'Nomor wajib diisi',
        });
      } else if (!/^\d+$/.test(numberVal)) {
        ctx.addIssue({
          code: 'custom',
          path: ['paymentDetails', method, 'accountNumber'],
          message: 'Nomor hanya boleh berisi angka',
        });
      }

      if (!holderVal) {
        ctx.addIssue({
          code: 'custom',
          path: ['paymentDetails', method, 'accountHolder'],
          message: 'Nama pemilik wajib diisi',
        });
      }
    }
  });

type SettingsFormValues = z.infer<typeof settingsSchema>;

const zodSettingsResolver: Resolver<SettingsFormValues> = async (values) => {
  const result = settingsSchema.safeParse(values);
  if (result.success) {
    return { values: result.data, errors: {} };
  }

  const errors: FieldErrors<SettingsFormValues> = {};
  for (const issue of result.error.issues) {
    const [root, second, third] = issue.path;
    if (root === 'paymentDetails' && typeof second === 'string' && typeof third === 'string') {
      const currentDetails = (errors.paymentDetails ?? {}) as Record<
        string,
        Record<string, { type: string; message: string }>
      >;
      if (!currentDetails[second]) {
        currentDetails[second] = {};
      }
      if (!currentDetails[second][third]) {
        currentDetails[second][third] = {
          type: 'validation',
          message: issue.message,
        };
      }
      errors.paymentDetails = currentDetails as FieldErrors<SettingsFormValues>['paymentDetails'];
    } else if (typeof root === 'string') {
      const key = root as keyof SettingsFormValues;
      if (!errors[key]) {
        (errors as Record<string, { type: string; message: string }>)[key] = {
          type: 'validation',
          message: issue.message,
        };
      }
    }
  }

  return { values: {}, errors };
};

interface MentorshipSettingsFormProps {
  isOpen: boolean;
  initialSettings: MentorshipSettings;
  onSave: (values: Omit<MentorshipSettings, 'isActive'>) => void;
  onCancel: () => void;
}

function toFormValues(settings: MentorshipSettings): SettingsFormValues {
  const normalizedDetails: Record<string, PaymentAccountDetail> = {};
  for (const method of settings.paymentMethods) {
    normalizedDetails[method] = settings.paymentDetails[method] ?? {
      accountNumber: '',
      accountHolder: '',
    };
  }
  return {
    hourlyRate: settings.hourlyRate,
    expertise: settings.expertise,
    experienceYears: settings.experienceYears,
    availableDays: settings.availableDays,
    startTime: settings.startTime,
    endTime: settings.endTime,
    paymentMethods: settings.paymentMethods,
    paymentDetails: normalizedDetails,
  };
}

export const MentorshipSettingsForm: React.FC<MentorshipSettingsFormProps> = ({
  isOpen,
  initialSettings,
  onSave,
  onCancel,
}) => {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SettingsFormValues>({
    resolver: zodSettingsResolver,
    defaultValues: toFormValues(initialSettings),
  });

  const availableDays = useWatch({ control, name: 'availableDays' });
  const paymentMethods = useWatch({ control, name: 'paymentMethods' });
  const paymentDetails = useWatch({ control, name: 'paymentDetails' });

  useEffect(() => {
    if (isOpen) {
      reset(toFormValues(initialSettings));
    }
  }, [isOpen, initialSettings, reset]);

  if (!isOpen) {
    return null;
  }

  const handleDaysChange = (days: Weekday[]) => {
    setValue('availableDays', days, { shouldValidate: true });
  };

  const handleMethodsChange = (methods: PaymentMethod[]) => {
    const nextDetails = { ...paymentDetails };
    for (const method of methods) {
      if (!nextDetails[method]) {
        nextDetails[method] = { accountNumber: '', accountHolder: '' };
      }
    }
    setValue('paymentMethods', methods, { shouldValidate: true });
    setValue('paymentDetails', nextDetails, { shouldValidate: true });
  };

  const handleUpdateDetail = (
    method: PaymentMethod,
    field: keyof PaymentAccountDetail,
    value: string
  ) => {
    const current = paymentDetails[method] ?? { accountNumber: '', accountHolder: '' };
    setValue(
      'paymentDetails',
      {
        ...paymentDetails,
        [method]: {
          ...current,
          [field]: value,
        },
      },
      { shouldValidate: true }
    );
  };

  const onSubmit = (data: SettingsFormValues) => {
    const filteredDetails: Partial<Record<PaymentMethod, PaymentAccountDetail>> = {};
    for (const method of data.paymentMethods) {
      const detail = data.paymentDetails[method];
      if (detail) {
        filteredDetails[method] = {
          accountNumber: detail.accountNumber.trim(),
          accountHolder: detail.accountHolder.trim(),
        };
      }
    }

    onSave({
      hourlyRate: data.hourlyRate,
      expertise: data.expertise.trim(),
      experienceYears: data.experienceYears,
      availableDays: data.availableDays,
      startTime: data.startTime,
      endTime: data.endTime,
      paymentMethods: data.paymentMethods,
      paymentDetails: filteredDetails,
    });
  };

  const paymentDetailErrors: Partial<
    Record<PaymentMethod, { accountNumber?: string; accountHolder?: string }>
  > = {};
  if (errors.paymentDetails) {
    const detailErrMap = errors.paymentDetails as Record<
      string,
      { accountNumber?: { message?: string }; accountHolder?: { message?: string } }
    >;
    for (const method of paymentMethods) {
      const entry = detailErrMap[method];
      if (entry) {
        paymentDetailErrors[method] = {
          accountNumber: entry.accountNumber?.message,
          accountHolder: entry.accountHolder?.message,
        };
      }
    }
  }

  return (
    <section
      aria-label="Pengaturan Konsultasi"
      className="rounded-2xl border border-[#e3eae3] bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-5 border-b border-gray-100 pb-4">
        <h2 className="text-base font-bold text-[#111827] sm:text-lg">
          Pengaturan Konsultasi
        </h2>
        <p className="mt-0.5 text-xs text-gray-500">
          Sesuaikan tarif, jadwal layanan, dan metode pembayaran yang diterima dari calon petani.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* Tarif per Jam */}
        <div className="space-y-1.5">
          <label htmlFor="hourlyRate" className="block text-xs font-semibold text-gray-700">
            Tarif per Jam (Rp) <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-1.5 pl-3.5 text-gray-500">
              <Banknote className="h-4 w-4 text-[#1F5130]" />
              <span className="text-xs font-bold text-gray-600">Rp</span>
            </span>
            <input
              id="hourlyRate"
              type="number"
              min={10000}
              max={1000000}
              step={5000}
              {...register('hourlyRate', { valueAsNumber: true })}
              className="min-h-[42px] w-full rounded-xl border border-gray-300 bg-white pl-16 pr-4 py-2 text-sm text-[#111827] focus:border-[#1F5130] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
            />
          </div>
          <p className="text-xs text-gray-500">Saran: Rp50.000 - Rp150.000 per jam</p>
          {errors.hourlyRate && (
            <p className="text-xs font-medium text-red-600">{errors.hourlyRate.message}</p>
          )}
        </div>

        {/* Keahlian & Pengalaman (2 kolom) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="expertise" className="block text-xs font-semibold text-gray-700">
              Keahlian &amp; Topik Utama <span className="text-red-600">*</span>
            </label>
            <input
              id="expertise"
              type="text"
              placeholder="Contoh: Budidaya Padi Organik & Pengendalian Hama"
              {...register('expertise')}
              className="min-h-[42px] w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#1F5130] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
            />
            {errors.expertise && (
              <p className="text-xs font-medium text-red-600">{errors.expertise.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="experienceYears"
              className="block text-xs font-semibold text-gray-700"
            >
              Pengalaman (Tahun) <span className="text-red-600">*</span>
            </label>
            <input
              id="experienceYears"
              type="number"
              min={0}
              max={80}
              {...register('experienceYears', { valueAsNumber: true })}
              className="min-h-[42px] w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-[#111827] focus:border-[#1F5130] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
            />
            {errors.experienceYears && (
              <p className="text-xs font-medium text-red-600">
                {errors.experienceYears.message}
              </p>
            )}
          </div>
        </div>

        {/* Hari Tersedia */}
        <WeekdayPicker
          selectedDays={availableDays}
          onChange={handleDaysChange}
          error={errors.availableDays?.message}
        />

        {/* Jam Mulai & Jam Selesai (2 kolom) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="startTime" className="block text-xs font-semibold text-gray-700">
              Jam Mulai <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="startTime"
                type="time"
                {...register('startTime')}
                className="min-h-[42px] w-full rounded-xl border border-gray-300 bg-white pl-10 pr-3.5 py-2 text-sm text-[#111827] focus:border-[#1F5130] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
              />
            </div>
            {errors.startTime && (
              <p className="text-xs font-medium text-red-600">{errors.startTime.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="endTime" className="block text-xs font-semibold text-gray-700">
              Jam Selesai <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="endTime"
                type="time"
                {...register('endTime')}
                className="min-h-[42px] w-full rounded-xl border border-gray-300 bg-white pl-10 pr-3.5 py-2 text-sm text-[#111827] focus:border-[#1F5130] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
              />
            </div>
            {errors.endTime && (
              <p className="text-xs font-medium text-red-600">{errors.endTime.message}</p>
            )}
          </div>
        </div>

        {/* Metode Pembayaran */}
        <PaymentMethodGrid
          selectedMethods={paymentMethods}
          onChange={handleMethodsChange}
          error={errors.paymentMethods?.message}
        />

        {/* Rincian Rekening / E-Wallet Dinamis */}
        <PaymentDetailFields
          selectedMethods={paymentMethods}
          paymentDetails={paymentDetails}
          onUpdateDetail={handleUpdateDetail}
          errors={paymentDetailErrors}
        />

        {/* Tombol Aksi */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] rounded-full px-5 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-300"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[40px] rounded-full bg-[#1F5130] px-6 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#173f25] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/40"
          >
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </section>
  );
};

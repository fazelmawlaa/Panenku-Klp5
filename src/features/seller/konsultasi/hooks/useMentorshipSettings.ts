import { useState, useEffect, useCallback } from 'react';
import { mentorshipService } from '@/services';
import type { MentorshipSettings } from '@/types/mentorship';

const INITIAL_SETTINGS: MentorshipSettings = {
  isActive: false,
  hourlyRate: 75000,
  expertise: '',
  experienceYears: 0,
  availableDays: [],
  startTime: '09:00',
  endTime: '17:00',
  paymentMethods: [],
  paymentDetails: {},
};

export function useMentorshipSettings() {
  const [settings, setSettings] = useState<MentorshipSettings>(INITIAL_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    mentorshipService
      .getSettings()
      .then((loaded) => {
        if (mounted) {
          setSettings(loaded);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const toggleActive = useCallback(
    async (nextActive: boolean) => {
      const previous = settings;
      const updated: MentorshipSettings = {
        ...settings,
        isActive: nextActive,
      };
      setSettings(updated);
      setErrorMessage(null);

      try {
        setIsSaving(true);
        const saved = await mentorshipService.saveSettings(updated);
        setSettings(saved);
        showToast(
          nextActive
            ? 'Layanan mentorship aktif dan langsung tampil di halaman konsultasi pembeli.'
            : 'Layanan mentorship dinonaktifkan dari daftar konsultasi pembeli.'
        );
      } catch (err) {
        setSettings(previous);
        const msg =
          err instanceof Error ? err.message : 'Gagal memperbarui status mentorship.';
        setErrorMessage(msg);
      } finally {
        setIsSaving(false);
      }
    },
    [settings, showToast]
  );

  const saveSettings = useCallback(
    async (nextValues: Omit<MentorshipSettings, 'isActive'>) => {
      const updated: MentorshipSettings = {
        ...nextValues,
        isActive: settings.isActive,
      };
      setErrorMessage(null);

      try {
        setIsSaving(true);
        const saved = await mentorshipService.saveSettings(updated);
        setSettings(saved);
        setIsSettingsOpen(false);
        showToast('Pengaturan konsultasi berhasil disimpan ke database.');
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal menyimpan pengaturan konsultasi.';
        setErrorMessage(msg);
      } finally {
        setIsSaving(false);
      }
    },
    [settings.isActive, showToast]
  );

  const toggleSettingsPanel = useCallback(() => {
    setIsSettingsOpen((prev) => !prev);
  }, []);

  const closeSettingsPanel = useCallback(() => {
    setIsSettingsOpen(false);
  }, []);

  return {
    settings,
    isLoading,
    isSaving,
    isSettingsOpen,
    toastMessage,
    errorMessage,
    dismissToast,
    toggleActive,
    saveSettings,
    toggleSettingsPanel,
    closeSettingsPanel,
  };
}

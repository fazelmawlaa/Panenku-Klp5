import { useState, useCallback } from 'react';
import { mentorshipService } from '@/services';
import type { MentorshipSettings } from '@/types/mentorship';

export function useMentorshipSettings() {
  const [settings, setSettings] = useState<MentorshipSettings>(() =>
    mentorshipService.getSettings()
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const toggleActive = useCallback(
    (nextActive: boolean) => {
      const updated: MentorshipSettings = {
        ...settings,
        isActive: nextActive,
      };
      const saved = mentorshipService.saveSettings(updated);
      setSettings(saved);
      showToast(
        nextActive
          ? 'Layanan mentorship diaktifkan.'
          : 'Layanan mentorship dinonaktifkan sementara.'
      );
    },
    [settings, showToast]
  );

  const saveSettings = useCallback(
    (nextValues: Omit<MentorshipSettings, 'isActive'>) => {
      const updated: MentorshipSettings = {
        ...nextValues,
        isActive: settings.isActive,
      };
      const saved = mentorshipService.saveSettings(updated);
      setSettings(saved);
      setIsSettingsOpen(false);
      showToast('Pengaturan konsultasi berhasil disimpan.');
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
    isSettingsOpen,
    toastMessage,
    dismissToast,
    toggleActive,
    saveSettings,
    toggleSettingsPanel,
    closeSettingsPanel,
  };
}

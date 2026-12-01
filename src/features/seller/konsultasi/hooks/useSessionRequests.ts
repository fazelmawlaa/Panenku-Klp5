import { useState, useMemo, useCallback } from 'react';
import { mentorshipService } from '@/services';
import type { SessionRequest, UpcomingSession } from '@/types/mentorship';

export function useSessionRequests() {
  const [requests, setRequests] = useState<SessionRequest[]>(() =>
    mentorshipService.getRequests()
  );

  const verifyRequest = useCallback((id: string) => {
    const updated = mentorshipService.verify(id);
    setRequests(updated);
  }, []);

  const rejectRequest = useCallback((id: string) => {
    const updated = mentorshipService.reject(id);
    setRequests(updated);
  }, []);

  const endSessionRequest = useCallback((id: string) => {
    const updated = mentorshipService.endSession(id);
    setRequests(updated);
  }, []);

  const upcomingSessions: UpcomingSession[] = useMemo(() => {
    return requests
      .filter((req) => req.status === 'Terverifikasi (Aktif)')
      .map((req) => ({
        id: req.id,
        topic: req.topic,
        partnerName: req.buyerName,
        scheduleLabel: req.scheduleLabel,
      }));
  }, [requests]);

  return {
    requests,
    upcomingSessions,
    verifyRequest,
    rejectRequest,
    endSessionRequest,
  };
}

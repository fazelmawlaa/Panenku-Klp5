import { useState, useMemo, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { mentorshipService } from '@/services';
import type { SessionRequest, UpcomingSession } from '@/types/mentorship';

export function useSessionRequests() {
  const [requests, setRequests] = useState<SessionRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadRequests = useCallback(async () => {
    try {
      const data = await mentorshipService.getRequests();
      setRequests(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();

    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel('seller-chat-sessions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_sessions' },
        () => {
          loadRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadRequests]);

  const verifyRequest = useCallback(async (id: string) => {
    const updated = await mentorshipService.verify(id);
    setRequests(updated);
  }, []);

  const rejectRequest = useCallback(async (id: string) => {
    const updated = await mentorshipService.reject(id);
    setRequests(updated);
  }, []);

  const endSessionRequest = useCallback(async (id: string) => {
    const updated = await mentorshipService.endSession(id);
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
    isLoading,
    upcomingSessions,
    verifyRequest,
    rejectRequest,
    endSessionRequest,
  };
}

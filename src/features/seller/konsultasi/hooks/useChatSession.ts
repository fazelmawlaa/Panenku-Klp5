import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { mentorshipService } from '@/services';
import type { MentorshipChatMessage, SessionRequest } from '@/types/mentorship';

export function useChatSession(onEndSession: (id: string) => Promise<void>) {
  const [activeSession, setActiveSession] = useState<SessionRequest | null>(null);
  const [messages, setMessages] = useState<MentorshipChatMessage[]>([]);
  const [isConfirmingEnd, setIsConfirmingEnd] = useState<boolean>(false);

  const fetchMessages = useCallback(async (sessionId: string) => {
    const loaded = await mentorshipService.getMessages(sessionId);
    setMessages(loaded);
  }, []);

  useEffect(() => {
    if (!activeSession || !isSupabaseConfigured) return;

    const channel = supabase
      .channel(`seller-chat-messages-${activeSession.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `session_id=eq.${activeSession.id}`,
        },
        () => {
          fetchMessages(activeSession.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeSession, fetchMessages]);

  const openChat = useCallback(
    async (session: SessionRequest) => {
      setActiveSession(session);
      setIsConfirmingEnd(false);
      await fetchMessages(session.id);
    },
    [fetchMessages]
  );

  const closeChat = useCallback(() => {
    setActiveSession(null);
    setMessages([]);
    setIsConfirmingEnd(false);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !activeSession) return;

      const sent = await mentorshipService.sendMessage(
        activeSession.id,
        'penjual',
        'Anda (Mentor)',
        trimmed
      );
      setMessages((prev) => {
        if (prev.some((item) => item.id === sent.id)) return prev;
        return [...prev, sent];
      });
    },
    [activeSession]
  );

  const requestEndConfirmation = useCallback(() => {
    setIsConfirmingEnd(true);
  }, []);

  const cancelEndConfirmation = useCallback(() => {
    setIsConfirmingEnd(false);
  }, []);

  const confirmEndSession = useCallback(async () => {
    if (!activeSession) return;
    await onEndSession(activeSession.id);
    setActiveSession(null);
    setMessages([]);
    setIsConfirmingEnd(false);
  }, [activeSession, onEndSession]);

  return {
    activeSession,
    messages,
    isConfirmingEnd,
    openChat,
    closeChat,
    sendMessage,
    requestEndConfirmation,
    cancelEndConfirmation,
    confirmEndSession,
  };
}

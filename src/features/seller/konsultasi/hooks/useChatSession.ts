import { useState, useRef, useEffect, useCallback } from 'react';
import { mentorshipService } from '@/services';
import type { MentorshipChatMessage, SessionRequest } from '@/types/mentorship';

const AUTO_REPLIES = [
  'Baik Pak Mentor, terima kasih arahannya! Untuk dosis pupuk kandang per lubangnya kira-kira berapa gram ya?',
  'Siap, saya catat dulu ya Pak. Apakah penyemprotan sebaiknya dilakukan pagi atau sore hari?',
  'Mengerti Pak, nanti akan saya coba terapkan di lahan minggu ini. Terima kasih banyak!',
];

export function useChatSession(onEndSession: (id: string) => void) {
  const [activeSession, setActiveSession] = useState<SessionRequest | null>(null);
  const [messages, setMessages] = useState<MentorshipChatMessage[]>([]);
  const [isConfirmingEnd, setIsConfirmingEnd] = useState<boolean>(false);
  const replyTimerRef = useRef<number | null>(null);
  const replyIndexRef = useRef<number>(0);

  const clearReplyTimer = useCallback(() => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearReplyTimer();
    };
  }, [clearReplyTimer]);

  const openChat = useCallback(
    (session: SessionRequest) => {
      clearReplyTimer();
      setActiveSession(session);
      setMessages(mentorshipService.getMessages(session.id));
      setIsConfirmingEnd(false);
    },
    [clearReplyTimer]
  );

  const closeChat = useCallback(() => {
    clearReplyTimer();
    setActiveSession(null);
    setIsConfirmingEnd(false);
  }, [clearReplyTimer]);

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !activeSession) return;

      const sent = mentorshipService.sendMessage(
        activeSession.id,
        'penjual',
        'Anda (Mentor)',
        trimmed
      );
      setMessages((prev) => [...prev, sent]);

      clearReplyTimer();
      const currentSession = activeSession;
      replyTimerRef.current = window.setTimeout(() => {
        const replyText = AUTO_REPLIES[replyIndexRef.current % AUTO_REPLIES.length];
        replyIndexRef.current += 1;
        const reply = mentorshipService.sendMessage(
          currentSession.id,
          'pembeli',
          currentSession.buyerName,
          replyText
        );
        setMessages((prev) => [...prev, reply]);
      }, 1100);
    },
    [activeSession, clearReplyTimer]
  );

  const requestEndConfirmation = useCallback(() => {
    setIsConfirmingEnd(true);
  }, []);

  const cancelEndConfirmation = useCallback(() => {
    setIsConfirmingEnd(false);
  }, []);

  const confirmEndSession = useCallback(() => {
    if (!activeSession) return;
    clearReplyTimer();
    onEndSession(activeSession.id);
    setActiveSession(null);
    setIsConfirmingEnd(false);
  }, [activeSession, clearReplyTimer, onEndSession]);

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

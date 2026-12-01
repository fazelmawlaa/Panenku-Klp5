import React, { useState, useEffect, useRef } from 'react';
import { Send, XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { MentorshipChatMessage, SessionRequest } from '@/types/mentorship';
import { ChatBubble } from './ChatBubble';

interface ChatModalProps {
  session: SessionRequest | null;
  messages: MentorshipChatMessage[];
  isConfirmingEnd: boolean;
  onClose: () => void;
  onSendMessage: (content: string) => void;
  onRequestEnd: () => void;
  onCancelEnd: () => void;
  onConfirmEnd: () => void;
}

export const ChatModal: React.FC<ChatModalProps> = ({
  session,
  messages,
  isConfirmingEnd,
  onClose,
  onSendMessage,
  onRequestEnd,
  onCancelEnd,
  onConfirmEnd,
}) => {
  const [draft, setDraft] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, session]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage(draft);
    setDraft('');
  };

  return (
    <Dialog open={Boolean(session)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[88vh] max-w-2xl flex-col" onClose={onClose}>
        {session && (
          <>
            <DialogHeader className="bg-[#f8faf8] pr-14">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <DialogTitle>{session.buyerName}</DialogTitle>
                  <DialogDescription>
                    {session.id} • {session.topic}
                  </DialogDescription>
                </div>

                {!isConfirmingEnd && (
                  <button
                    type="button"
                    onClick={onRequestEnd}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-300 bg-white px-4 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Akhiri Sesi</span>
                  </button>
                )}
              </div>

              {isConfirmingEnd && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
                  <p className="text-xs font-semibold text-red-800">
                    Akhiri sesi konsultasi dengan {session.buyerName} sekarang?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onCancelEnd}
                      className="min-h-[36px] rounded-full border border-gray-300 bg-white px-3.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={onConfirmEnd}
                      className="min-h-[36px] rounded-full bg-red-600 px-3.5 py-1 text-xs font-semibold text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400"
                    >
                      Ya, Akhiri Sesi
                    </button>
                  </div>
                </div>
              )}
            </DialogHeader>

            {/* Daftar Pesan */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#f4f7f4] p-4 sm:p-5">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-xs text-gray-500">
                  Belum ada pesan. Mulai percakapan dengan mengirim pesan pertama Anda.
                </p>
              ) : (
                messages.map((msg) => <ChatBubble key={msg.id} message={msg} />)
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Chat */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#e8ece8] bg-white p-3.5 sm:p-4"
            >
              <label htmlFor="seller-chat-input" className="sr-only">
                Tulis pesan konsultasi
              </label>
              <input
                id="seller-chat-input"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Tulis arahan atau balasan untuk calon petani..."
                className="min-h-[42px] flex-1 rounded-full border border-gray-300 bg-[#fafcfa] px-4 py-2 text-sm text-[#111827] placeholder:text-gray-400 focus:border-[#1F5130] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1F5130]/25"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#1F5130] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173f25] focus:outline-none focus:ring-2 focus:ring-[#1F5130]/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Kirim</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

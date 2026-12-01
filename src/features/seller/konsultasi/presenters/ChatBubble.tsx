import React from 'react';
import type { MentorshipChatMessage } from '@/types/mentorship';

interface ChatBubbleProps {
  message: MentorshipChatMessage;
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({ message }) => {
  const isSeller = message.senderRole === 'penjual';

  return (
    <div className={`flex flex-col ${isSeller ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed sm:text-sm ${
          isSeller
            ? 'rounded-br-xs bg-[#1F5130] text-white shadow-xs'
            : 'rounded-bl-xs border border-gray-200 bg-white text-[#111827]'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
      </div>
      <span className="mt-1 px-1 text-[10px] text-gray-400">
        {isSeller ? 'Anda' : message.senderName} • {formatMessageTime(message.timestamp)}
      </span>
    </div>
  );
};

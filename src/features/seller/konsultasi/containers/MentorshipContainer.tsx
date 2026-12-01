import React, { useCallback } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useMentorshipSettings } from '../hooks/useMentorshipSettings';
import { useSessionRequests } from '../hooks/useSessionRequests';
import { useChatSession } from '../hooks/useChatSession';
import { MentorshipBanner } from '../presenters/MentorshipBanner';
import { MentorshipStatusCard } from '../presenters/MentorshipStatusCard';
import { MentorshipSettingsForm } from '../presenters/MentorshipSettingsForm';
import { PaymentVerificationList } from '../presenters/PaymentVerificationList';
import { UpcomingSessionCard } from '../presenters/UpcomingSessionCard';
import { ChatModal } from '../presenters/ChatModal';

export const MentorshipContainer: React.FC = () => {
  const {
    settings,
    isSettingsOpen,
    toastMessage,
    errorMessage,
    dismissToast,
    toggleActive,
    saveSettings,
    toggleSettingsPanel,
    closeSettingsPanel,
  } = useMentorshipSettings();

  const {
    requests,
    upcomingSessions,
    verifyRequest,
    rejectRequest,
    endSessionRequest,
  } = useSessionRequests();

  const {
    activeSession,
    messages,
    isConfirmingEnd,
    openChat,
    closeChat,
    sendMessage,
    requestEndConfirmation,
    cancelEndConfirmation,
    confirmEndSession,
  } = useChatSession(endSessionRequest);

  const handleEnterRoom = useCallback(
    (sessionId: string) => {
      const target = requests.find((req) => req.id === sessionId);
      if (target) {
        openChat(target);
      }
    },
    [requests, openChat]
  );

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-40 flex max-w-sm items-center gap-3 rounded-2xl border border-[#cde6d4] bg-[#1F5130] px-4 py-3 text-xs font-semibold text-white shadow-lg sm:right-6 sm:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86efac]" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Tutup notifikasi"
            className="rounded-full p-1 text-emerald-100 hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <MentorshipBanner />

      <MentorshipStatusCard
        isActive={settings.isActive}
        isSettingsOpen={isSettingsOpen}
        onToggleActive={toggleActive}
        onToggleSettings={toggleSettingsPanel}
      />

      <MentorshipSettingsForm
        isOpen={isSettingsOpen}
        initialSettings={settings}
        onSave={saveSettings}
        onCancel={closeSettingsPanel}
      />

      <PaymentVerificationList
        requests={requests}
        onVerify={verifyRequest}
        onReject={rejectRequest}
        onEndSession={endSessionRequest}
        onOpenChat={openChat}
      />

      <UpcomingSessionCard
        sessions={upcomingSessions}
        onEnterRoom={handleEnterRoom}
      />

      <ChatModal
        session={activeSession}
        messages={messages}
        isConfirmingEnd={isConfirmingEnd}
        onClose={closeChat}
        onSendMessage={sendMessage}
        onRequestEnd={requestEndConfirmation}
        onCancelEnd={cancelEndConfirmation}
        onConfirmEnd={confirmEndSession}
      />
    </div>
  );
};

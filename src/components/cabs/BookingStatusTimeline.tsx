import React from 'react';
import { Check, Clock, AlertTriangle, XCircle } from 'lucide-react';
import { BookingStatus } from '../../features/cabs/types';

export const STATUS_COLORS: Record<BookingStatus, string> = {
  'Request Received': 'bg-surface text-text border-line',
  'Under Verification': 'bg-notice-bg text-text border-notice-line',
  'Awaiting Customer Approval': 'bg-notice-bg text-danger border-notice-line',
  Confirmed: 'bg-accent-soft text-accent border-accent/25',
  'Driver Assigned': 'bg-accent text-white border-accent',
  Completed: 'bg-text text-white border-text',
  Cancelled: 'bg-surface text-text-2 border-line',
  Rejected: 'bg-notice-bg text-danger border-notice-line',
};

const HAPPY_PATH_STEPS: BookingStatus[] = [
  'Request Received',
  'Under Verification',
  'Awaiting Customer Approval',
  'Confirmed',
  'Driver Assigned',
  'Completed',
];

export const BookingStatusBadge: React.FC<{ status: BookingStatus }> = ({ status }) => {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-pill border text-xs font-semibold ${
        STATUS_COLORS[status] || STATUS_COLORS['Request Received']
      }`}
    >
      {status}
    </span>
  );
};

export const BookingStatusTimeline: React.FC<{
  currentStatus: BookingStatus;
  history: { status: BookingStatus; timestamp: string; note: string }[];
  cancellationReason?: string | null;
}> = ({ currentStatus, history, cancellationReason }) => {
  const isTerminalNegative = currentStatus === 'Cancelled' || currentStatus === 'Rejected';
  const currentStepIndex = HAPPY_PATH_STEPS.indexOf(currentStatus);

  // Skip showing 'Awaiting Customer Approval' step unless current status is it OR it exists in history
  const approvalUsed =
    currentStatus === 'Awaiting Customer Approval' ||
    history.some(h => h.status === 'Awaiting Customer Approval');

  const stepsToRender = HAPPY_PATH_STEPS.filter(
    s => s !== 'Awaiting Customer Approval' || approvalUsed
  );

  const visibleStepIdx = stepsToRender.indexOf(currentStatus);

  return (
    <div className="space-y-6">
      {isTerminalNegative && (
        <div className="p-4 rounded-card bg-notice-bg border border-notice-line flex items-start gap-3">
          <XCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          <div className="text-sm">
            <strong className="font-semibold text-danger block">
              Booking {currentStatus}
            </strong>
            <p className="text-text mt-0.5">
              {cancellationReason || 'This request was closed.'}
            </p>
          </div>
        </div>
      )}

      {/* Horizontal Step Indicator on Desktop / Vertical on Mobile */}
      {!isTerminalNegative && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {stepsToRender.map((step, idx) => {
            const isCompleted = visibleStepIdx >= idx && currentStepIndex !== -1;
            const isActive = step === currentStatus;
            const isApprovalAlert = step === 'Awaiting Customer Approval' && isActive;

            return (
              <div
                key={step}
                className={`p-3.5 rounded-input border flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 ${
                  isApprovalAlert
                    ? 'border-danger bg-notice-bg'
                    : isActive
                    ? 'border-accent bg-accent-soft/50'
                    : isCompleted
                    ? 'border-accent/25 bg-white'
                    : 'border-line-soft bg-surface/50 opacity-75'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    isApprovalAlert
                      ? 'bg-danger text-white'
                      : isCompleted
                      ? 'bg-accent text-white'
                      : 'bg-white border border-line text-text-3'
                  }`}
                >
                  {isApprovalAlert ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                </div>
                <span className="text-xs font-semibold text-text leading-snug">
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Audit Timeline */}
      <div className="space-y-3 border-l-2 border-line-soft pl-4 ml-2">
        {[...history].reverse().map((item, idx) => (
          <div key={idx} className="relative pb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent absolute -left-[21px] top-1.5 ring-4 ring-white" />
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <strong className="text-sm font-semibold text-text">{item.status}</strong>
              <span className="text-xs text-text-3">
                {new Date(item.timestamp).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            {item.note && (
              <p className="text-sm text-text-2 mt-0.5 leading-relaxed">{item.note}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

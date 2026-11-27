'use client';

import { useEffect, useRef, useState } from 'react';
import { Fire } from '@phosphor-icons/react';

export interface CountdownState {
  expired: boolean;
  formatted: string;
  urgent: boolean;
}

/**
 * Formats remaining time until `expiresAt` into HH:MM:SS and flags <60m urgency.
 */
export function formatRemainingTime(
  expiresAt: string,
  nowMs: number = Date.now()
): CountdownState {
  const expiryMs = Date.parse(expiresAt);
  if (Number.isNaN(expiryMs)) {
    return { expired: true, formatted: '00:00:00', urgent: false };
  }

  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) {
    return { expired: true, formatted: '00:00:00', urgent: false };
  }

  const totalSeconds = Math.ceil(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formatted = [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');

  return {
    expired: false,
    formatted,
    urgent: totalSeconds < 3600,
  };
}

interface BurnCountdownProps {
  expiresAt: string;
  onExpire?: () => void;
}

/**
 * Live 1-second countdown badge for Burn After Reading confess posts.
 */
export function BurnCountdown({ expiresAt, onExpire }: BurnCountdownProps) {
  const [state, setState] = useState<CountdownState>(() =>
    formatRemainingTime(expiresAt)
  );
  const hasNotifiedRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    hasNotifiedRef.current = false;

    const tick = () => {
      const next = formatRemainingTime(expiresAt);
      setState(next);
      if (next.expired && !hasNotifiedRef.current) {
        hasNotifiedRef.current = true;
        onExpireRef.current?.();
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [expiresAt]);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium ${
        state.expired
          ? 'border-hairline bg-subtle text-ink-muted'
          : state.urgent
            ? 'border-accent/50 bg-accent/10 text-accent'
            : 'border-accent/30 bg-surface text-accent'
      }`}
      aria-live="polite"
    >
      <Fire size={14} weight="regular" aria-hidden="true" />
      <span className="font-mono tabular-nums" suppressHydrationWarning>
        {state.formatted}
      </span>
    </span>
  );
}

'use client';

import { useState } from 'react';
import type { PublicConfess, Reply } from '@/types/database';
import { isConfessExpired } from '@/lib/security/burn-logic';
import { ConfessCard } from './ConfessCard';
import { ReplySection } from './ReplySection';

interface ConfessDetailClientProps {
  confess: PublicConfess;
  initialReplies: Reply[];
  isConfessOpen: boolean;
}

/**
 * Coordinates Burn expiration state between the detail ConfessCard and ReplySection.
 */
export function ConfessDetailClient({
  confess,
  initialReplies,
  isConfessOpen,
}: ConfessDetailClientProps) {
  const [replies, setReplies] = useState<Reply[]>(initialReplies);
  const [isExpired, setIsExpired] = useState<boolean>(() =>
    confess.is_burn && confess.expires_at
      ? isConfessExpired(confess.expires_at)
      : false
  );

  return (
    <div>
      <ConfessCard
        confess={{ ...confess, reply_count: replies.length }}
        replies={replies}
        showReplyLink={false}
        onExpire={() => setIsExpired(true)}
      />

      <ReplySection
        confessId={confess.id}
        initialReplies={initialReplies}
        isConfessOpen={isConfessOpen}
        isExpired={isExpired}
        onReplyAdded={(newReply) => setReplies((prev) => [...prev, newReply])}
        onExpiredFromServer={() => setIsExpired(true)}
      />
    </div>
  );
}

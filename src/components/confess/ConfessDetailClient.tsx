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
  const [replyCount, setReplyCount] = useState(
    confess.reply_count ?? initialReplies.length
  );
  const [isExpired, setIsExpired] = useState<boolean>(() =>
    confess.is_burn && confess.expires_at
      ? isConfessExpired(confess.expires_at)
      : false
  );

  return (
    <div>
      <ConfessCard
        confess={{ ...confess, reply_count: replyCount }}
        showReplyLink={false}
        onExpire={() => setIsExpired(true)}
      />

      <ReplySection
        confessId={confess.id}
        initialReplies={initialReplies}
        isConfessOpen={isConfessOpen}
        isExpired={isExpired}
        onReplyAdded={() => setReplyCount((count) => count + 1)}
        onExpiredFromServer={() => setIsExpired(true)}
      />
    </div>
  );
}

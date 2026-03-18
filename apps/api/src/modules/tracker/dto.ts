export interface CreateTrackerDto {
  content?: string;
  /**
   * Client-generated idempotency key to prevent duplicate submissions
   * from double-clicks / retries.
   */
  clientSubmissionId?: string;
  answers?: { questionId: string; answer: string }[];
  /**
   * Optional ISO datetime. If provided, stored as the tracker timestamp.
   * Prefer sending a full datetime (date + time).
   */
  date?: string;
  /**
   * Visibility of this tracker.
   * - PRIVATE: only the author can see it
   * - MANAGER: shared automatically with the author's manager
   * - CUSTOM: shared with explicit users via TrackerShare
   */
  visibility?: 'PRIVATE' | 'MANAGER' | 'CUSTOM';
  /**
   * Only used when visibility === 'CUSTOM'.
   * List of user IDs this tracker should be shared with.
   */
  sharedWithUserIds?: string[];
}

export interface CommentTrackerDto {
  comment: string;
}

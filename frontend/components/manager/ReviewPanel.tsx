"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import {
  getSubmission,
  approveSubmission,
  rejectSubmission,
} from "@services/managerService";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";

export function ReviewPanel() {
  const searchParams = useSearchParams();
  const trackerId = searchParams.get("tracker");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["manager", "submission", trackerId],
    queryFn: () => getSubmission(trackerId!),
    enabled: !!trackerId,
  });

  const approve = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment?: string }) =>
      approveSubmission(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manager"] });
    },
  });

  const reject = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment: string }) =>
      rejectSubmission(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manager"] });
    },
  });

  if (!trackerId) {
    return (
      <Card className="px-4 py-8 text-center text-muted">
        Select a tracker from the list to review.
      </Card>
    );
  }

  if (isLoading || !data) {
    return (
      <Card className="px-4 py-8">
        <div className="h-32 animate-pulse rounded-lg bg-card" />
      </Card>
    );
  }

  const submission = data.submission;
  const reviews = data.reviews ?? [];

  return (
    <Card className="px-4 py-4">
      <h3 className="text-lg font-semibold text-text">Review tracker</h3>
      <div className="mt-3 space-y-2 text-sm text-muted">
        <p><span className="text-muted">Author:</span> {submission.author?.name ?? submission.author?.email ?? submission.authorId}</p>
        <p><span className="text-muted">Date:</span> {new Date(submission.date).toLocaleDateString()}</p>
        <p className="mt-2 whitespace-pre-wrap text-text">{submission.content}</p>
      </div>
      {reviews.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Reviews</p>
          <ul className="mt-2 space-y-2">
            {reviews.map((r) => (
              <li key={r.id} className="text-sm text-muted">
                <Badge tone={r.status === "APPROVED" ? "success" : r.status === "REJECTED" ? "danger" : "pending"}>
                  {r.status}
                </Badge>{" "}
                {r.comment ? <span className="text-text">— {r.comment}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="primary"
          onClick={() => approve.mutate({ id: trackerId })}
          disabled={approve.isPending}
        >
          Approve
        </Button>
        <Button
          type="button"
          variant="danger"
          onClick={() => {
            const comment = window.prompt("Rejection reason (required):");
            if (comment?.trim()) reject.mutate({ id: trackerId, comment: comment.trim() });
          }}
          disabled={reject.isPending}
        >
          Reject
        </Button>
      </div>
    </Card>
  );
}

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { approveSubmission, rejectSubmission } from "@services/managerService";
import { useUIStore } from "@store/uiStore";
import { Button } from "@components/ui/Button";

type ApprovalButtonsProps = {
  trackerId: string;
};

export function ApprovalButtons({ trackerId }: ApprovalButtonsProps) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const approve = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment?: string }) =>
      approveSubmission(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manager"] });
      addToast("Tracker approved", "success");
    },
    onError: (err: Error) => addToast(err.message, "error"),
  });

  const reject = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment: string }) =>
      rejectSubmission(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manager"] });
      addToast("Tracker rejected", "info");
    },
    onError: (err: Error) => addToast(err.message, "error"),
  });

  const handleReject = () => {
    const comment = window.prompt("Rejection reason (required):");
    if (comment?.trim()) reject.mutate({ id: trackerId, comment: comment.trim() });
  };

  return (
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
        onClick={handleReject}
        disabled={reject.isPending}
      >
        Reject
      </Button>
    </div>
  );
}

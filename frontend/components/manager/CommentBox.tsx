"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { commentOnSubmission } from "@services/managerService";
import { useUIStore } from "@store/uiStore";
import { Button } from "@components/ui/Button";

type CommentBoxProps = {
  trackerId: string;
};

export function CommentBox({ trackerId }: CommentBoxProps) {
  const [comment, setComment] = useState("");
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const postComment = useMutation({
    mutationFn: (text: string) => commentOnSubmission(trackerId, text),
    onSuccess: () => {
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["manager"] });
      addToast("Comment added", "success");
    },
    onError: (err: Error) => addToast(err.message, "error"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = comment.trim();
    if (!text || postComment.isPending) return;
    postComment.mutate(text);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-border pt-4">
      <label className="block text-xs font-medium uppercase text-muted">
        Add comment
      </label>
      <div className="mt-2 flex gap-2">
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write a comment…"
          rows={2}
          className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted outline-none focus:border-primary"
          disabled={postComment.isPending}
        />
        <Button type="submit" variant="primary" disabled={!comment.trim() || postComment.isPending}>
          Send
        </Button>
      </div>
    </form>
  );
}

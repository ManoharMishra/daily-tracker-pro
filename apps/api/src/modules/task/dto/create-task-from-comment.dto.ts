export interface CreateTaskFromCommentDto {
  trackerId: string;
  comment: string;
  assignedTo: string;
  dueDate?: string;
}


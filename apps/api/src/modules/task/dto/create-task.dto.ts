export interface CreateTaskDto {
  title: string;
  description?: string;
  assignedToUserId: string;
  trackerId?: string;
  dueDate?: string; // ISO date string
}

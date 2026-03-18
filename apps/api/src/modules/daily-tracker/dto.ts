export interface CreateSubmissionDto {
  text: string;
  voiceTranscription?: string;
  attachments?: any;
  date: string; // ISO date
}
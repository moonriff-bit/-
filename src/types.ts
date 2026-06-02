/**
 * Types and interfaces for the High School Academic Record AI Generation System
 */

export interface Student {
  id: string;
  name: string;
  grade: string;       // e.g., "1", "2", "3"
  classNum: string;    // e.g., "4"
  studentNum: string;  // e.g., "15"
  category: string;    // e.g., "국어세특", "수학세특", "자율활동", "동아리활동", "진로활동"
  activityDescription: string; // The teacher's raw description of activities
  customPrompt: string; // The refined AI prompt for this student
  pdfFileName: string | null;
  pdfBase64: string | null;  // base64 url-encoded PDF file data
  generatedRecord: string | null; // The finalized AI generated record text
  status: "draft" | "prompt_ready" | "done";
  createdAt: string;
  updatedAt: string;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: string;
  promptText: string;
  isCustom: boolean; // true if created by the user
}

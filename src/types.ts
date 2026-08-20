export type LatexTemplate = 'article' | 'exam' | 'beamer' | 'ieee' | 'snippet' | 'thesis' | 'vietnam_exam';

export type ExamFormat = 'ex_test' | 'standard' | 'exam_class';
export type ExamOutputMode = 'both' | 'questions_only' | 'solutions_only';

export interface ExamSettings {
  format: ExamFormat;
  outputMode: ExamOutputMode;
  includeAnswerMatrix: boolean;
  enableTikzGeometry: boolean;
  enableTkzTab: boolean;
  twoColumns: boolean;
  schoolName: string;
  examName: string;
  subject: string;
  duration: string;
}

export interface PdfPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
  selected: boolean;
}

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
  pageNumber: number;
  croppedDataUrl?: string;
}

export interface ConversionHistoryItem {
  id: string;
  title: string;
  timestamp: number;
  templateType: LatexTemplate;
  latex: string;
  thumbnailUrl?: string;
  pageCount: number;
}

export interface ConversionOptions {
  templateType: LatexTemplate;
  fullDocument: boolean;
  language: 'vi' | 'en' | 'auto';
  includeTikz: boolean;
  customInstructions?: string;
  examSettings?: ExamSettings;
}

export interface SampleDocument {
  id: string;
  title: string;
  category: 'Toán học' | 'Đề thi THPT' | 'Bài báo Khoa học' | 'Vật lý & Hóa học' | 'Bảng biểu Thống kê' | 'Hình học & TikZ';
  description: string;
  pageCount: number;
  pages: string[]; // data URLs
  defaultLatex?: string;
  tags: string[];
}

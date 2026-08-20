import React, { useState, useRef } from 'react';
import { 
  X, 
  FileText, 
  ArrowRightLeft, 
  Download, 
  Upload, 
  Sparkles, 
  Copy, 
  Check, 
  RefreshCw, 
  FileCode, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Zap,
  HelpCircle,
  Code2,
  Table as TableIcon
} from 'lucide-react';
import katex from 'katex';
import { exportLatexToDocx, extractDocxContent, formatLatexForWordCopy } from '../services/docxService';

interface WordMathTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLatexCode: string;
  onApplyLatexToEditor: (newCode: string) => void;
  onInsertLatexToEditor: (snippet: string) => void;
}

export const WordMathTypeModal: React.FC<WordMathTypeModalProps> = ({
  isOpen,
  onClose,
  currentLatexCode,
  onApplyLatexToEditor,
  onInsertLatexToEditor,
}) => {
  const [activeTab, setActiveTab] = useState<'word_to_latex' | 'latex_to_word'>('word_to_latex');

  // ----------------------------------------------------
  // TAB 1: WORD -> LATEX STATE
  // ----------------------------------------------------
  const [wordFile, setWordFile] = useState<File | null>(null);
  const [wordTextContent, setWordTextContent] = useState<string>('');
  const [extractedXmlPreview, setExtractedXmlPreview] = useState<string>('');
  const [isParsingDocx, setIsParsingDocx] = useState<boolean>(false);
  const [docxStats, setDocxStats] = useState<{ ommlCount: number; tablesCount: number; hasMathType: boolean } | null>(null);

  const [selectedTemplate, setSelectedTemplate] = useState<string>('vietnam_exam');
  const [isConvertingToLatex, setIsConvertingToLatex] = useState<boolean>(false);
  const [convertedLatexResult, setConvertedLatexResult] = useState<string>('');
  const [conversionSummary, setConversionSummary] = useState<string>('');
  const [errorWordToLatex, setErrorWordToLatex] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ----------------------------------------------------
  // TAB 2: LATEX -> WORD STATE
  // ----------------------------------------------------
  const [latexForWord, setLatexForWord] = useState<string>(currentLatexCode);
  const [docTitle, setDocTitle] = useState<string>('Đề thi & Tài liệu Toán học');
  const [docAuthor, setDocAuthor] = useState<string>('Giáo viên / Ban Chuyên Môn');
  const [mathFormat, setMathFormat] = useState<'mathtype_toggle' | 'unicode_math' | 'latex_delimiters'>('mathtype_toggle');
  const [isGeneratingDocx, setIsGeneratingDocx] = useState<boolean>(false);
  const [copiedForWord, setCopiedForWord] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);

  // Sync latex on open
  React.useEffect(() => {
    if (isOpen && currentLatexCode) {
      setLatexForWord(currentLatexCode);
    }
  }, [isOpen, currentLatexCode]);

  // Handle Word File Upload & Extraction
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setWordFile(file);
    setIsParsingDocx(true);
    setErrorWordToLatex(null);

    try {
      const extracted = await extractDocxContent(file);
      setWordTextContent(extracted.text);
      setExtractedXmlPreview(extracted.rawXmlPreview || '');
      setDocxStats({
        ommlCount: extracted.ommlCount,
        tablesCount: extracted.tablesCount,
        hasMathType: extracted.hasMathType,
      });
    } catch (err: any) {
      console.error('Lỗi phân tích file Word:', err);
      setErrorWordToLatex('Không thể phân tích định dạng file Word. Bạn có thể dán nội dung text trực tiếp vào ô bên dưới.');
    } finally {
      setIsParsingDocx(false);
    }
  };

  // Preset Sample Word Content with MathType
  const handleLoadSampleWord = (type: 'exam' | 'algebra' | 'geometry') => {
    if (type === 'exam') {
      setWordTextContent(`SỞ GD&ĐT HÀ NỘI - ĐỀ THI THỬ TỐT NGHIỆP THPT
Môn: TOÁN HỌC - Thời gian: 90 phút

Câu 1: Cho hàm số y = f(x) có bảng biến thiên và đồ thị liên tục trên R. Tìm tập nghiệm của phương trình f'(x) = 0 biết f(x) = x^3 - 3x^2 + 2.
A. S = {0; 2}
B. S = {-1; 1}
C. S = {0; -2}
D. S = {1; 2}
Lời giải: Ta có đạo hàm f'(x) = 3x^2 - 6x = 3x(x - 2). Cho f'(x) = 0 <=> x = 0 hoặc x = 2. Vậy S = {0; 2}. Chọn đáp án A.

Câu 2: Tính tích phân I = ∫[0 đến 1] (2x + 1) / (x^2 + x + 1) dx.
A. I = ln 3
B. I = ln 2
C. I = 2 ln 3
D. I = 1/2 ln 3
Lời giải: Đặt t = x^2 + x + 1 => dt = (2x + 1)dx. Đổi cận: x=0 => t=1; x=1 => t=3. Khi đó I = ∫[1 đến 3] dt/t = ln|t| từ 1 đến 3 = ln 3. Chọn A.

Câu 3: Trong không gian Oxyz, cho mặt phẳng (P): 2x - y + 2z - 5 = 0 và điểm M(1; 2; -3). Khoảng cách từ M đến mặt phẳng (P) bằng:
A. d = 11/3
B. d = 3
C. d = 5/3
D. d = 7/3
Lời giải: Áp dụng công thức khoảng cách: d(M, (P)) = |2(1) - 2 + 2(-3) - 5| / √(2^2 + (-1)^2 + 2^2) = |-11| / 3 = 11/3. Chọn A.`);
      setDocxStats({ ommlCount: 6, tablesCount: 0, hasMathType: true });
    } else if (type === 'algebra') {
      setWordTextContent(`CHỦ ĐỀ: HỆ PHƯƠNG TRÌNH VÀ MA TRẬN ĐẠI SỐ TUYẾN TÍNH

1. Giải hệ phương trình đại số:
{ 2x + 3y - z = 7
{ x - y + 2z = -1
{ 3x + 2y + z = 6

2. Cho ma trận vuông cấp 2: A = [ 1  2 ; 3  4 ] và B = [ 2  0 ; 1  3 ].
Tính định thức det(A * B) và ma trận nghịch đảo A^(-1).

3. Giới hạn vô định:
L = lim (x -> 0) (√(1 + 2x) - 1) / (sin 3x) = 1/3.`);
      setDocxStats({ ommlCount: 4, tablesCount: 1, hasMathType: true });
    } else {
      setWordTextContent(`HÌNH HỌC KHÔNG GIAN: KHỐI CHÓP VÀ THỂ TÍCH

Cho hình chóp S.ABC có đáy ABC là tam giác vuông tại B, AB = a, BC = a√3. Cạnh bên SA vuông góc với mặt phẳng đáy (ABC) và SA = 2a.

a) Tính thể tích khối chóp S.ABC theo a:
V = (1/3) * S_ABC * SA = (1/3) * (1/2 * a * a√3) * 2a = (a^3 * √3) / 3.

b) Tính cosin góc giữa đường thẳng SC và mặt phẳng (ABC):
Hình chiếu vuông góc của SC lên (ABC) là AC. Ta có AC = √(AB^2 + BC^2) = 2a.
Tam giác SAC vuông tại A có SA = 2a, AC = 2a => SC = 2a√2.
Do đó cos(SC, (ABC)) = AC / SC = 2a / (2a√2) = √2 / 2.`);
      setDocxStats({ ommlCount: 5, tablesCount: 0, hasMathType: true });
    }
  };

  // Convert Word Text to LaTeX API
  const handleConvertWordToLatex = async () => {
    if (!wordTextContent.trim()) {
      setErrorWordToLatex('Vui lòng tải lên file Word hoặc nhập nội dung chứa công thức MathType.');
      return;
    }

    setIsConvertingToLatex(true);
    setErrorWordToLatex(null);

    try {
      const response = await fetch('/api/convert-word-to-latex', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          textContent: wordTextContent,
          xmlPreview: extractedXmlPreview,
          template: selectedTemplate,
          isExamFormat: selectedTemplate === 'vietnam_exam',
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Lỗi khi chuyển đổi Word sang LaTeX.');
      }

      setConvertedLatexResult(data.latexCode);
      setConversionSummary(data.summary || `Đã chuyển đổi thành công sang mã LaTeX chuẩn.`);
    } catch (err: any) {
      console.error('Lỗi chuyển đổi:', err);
      setErrorWordToLatex(err.message || 'Đã xảy ra lỗi khi gọi AI chuyển đổi.');
    } finally {
      setIsConvertingToLatex(false);
    }
  };

  // Export LaTeX to real DOCX File
  const handleExportDocxDownload = async () => {
    if (!latexForWord.trim()) return;
    setIsGeneratingDocx(true);

    try {
      const blob = await exportLatexToDocx(latexForWord, {
        title: docTitle,
        author: docAuthor,
        mathFormat: mathFormat,
      });

      const fileName = `${docTitle.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'tai_lieu_chuyen_doi'}.docx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error('Lỗi tạo file Word docx:', err);
    } finally {
      setIsGeneratingDocx(false);
    }
  };

  // Copy for MathType in Word
  const handleCopyForWord = async () => {
    const formatted = formatLatexForWordCopy(latexForWord, 'mathtype_toggle');
    await navigator.clipboard.writeText(formatted);
    setCopiedForWord(true);
    setTimeout(() => setCopiedForWord(false), 3000);
  };

  // KaTeX rendering helper
  const renderKaTeX = (mathString: string) => {
    if (!mathString) return { __html: '<span class="text-slate-500 italic">Chưa có công thức</span>' };
    try {
      return {
        __html: katex.renderToString(mathString, {
          displayMode: false,
          throwOnError: false,
        }),
      };
    } catch {
      return { __html: mathString };
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/85">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 font-bold">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                Chuyển Đổi Word 2 Chiều (DOCX ↔ LaTeX / MathType)
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-normal">
                  MathType & OMML
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Hỗ trợ trích xuất công thức MathType từ Word sang LaTeX và xuất mã LaTeX thành file Word .docx chuyên nghiệp
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="px-5 py-2 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('word_to_latex')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'word_to_latex'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>1. Word (.docx / MathType) ➔ LaTeX</span>
            </button>

            <button
              onClick={() => setActiveTab('latex_to_word')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'latex_to_word'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>2. LaTeX ➔ Word (.docx / MathType)</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 hidden sm:flex items-center gap-1.5">
            <Zap className="w-3 h-3 text-amber-400" />
            <span>Tương thích 100% Microsoft Word 365, 2021, 2019 và MathType 7+</span>
          </div>
        </div>

        {/* Tab 1 Content: Word (DOCX / MathType) -> LaTeX */}
        {activeTab === 'word_to_latex' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col lg:flex-row gap-5">
            
            {/* Left: Word Input & Document Extraction */}
            <div className="flex-1 flex flex-col gap-3">
              
              {/* File Upload Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-blue-500/70 bg-slate-950/60 hover:bg-blue-950/10 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all text-center group"
              >
                <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-xs font-medium text-slate-200">
                  {wordFile ? (
                    <span className="text-blue-400 font-semibold">{wordFile.name} ({(wordFile.size / 1024).toFixed(1)} KB)</span>
                  ) : (
                    'Kéo thả hoặc nhấn để chọn file Word (.docx, .doc)'
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Tự động giải mã MathType OLE, Equation 365 (OMML), phân số, căn thức & bảng biểu
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx,.doc,.rtf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Extraction Stats Banner if available */}
              {docxStats && (
                <div className="px-3 py-2 bg-blue-950/30 border border-blue-800/40 rounded-lg flex items-center justify-between text-xs text-blue-300">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                      <span>{docxStats.ommlCount} công thức MathType/OMML</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <TableIcon className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{docxStats.tablesCount} Bảng biểu</span>
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 bg-blue-500/20 rounded font-mono">Đã sẵn sàng</span>
                </div>
              )}

              {/* Sample Presets */}
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" /> Văn bản mẫu có MathType:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleLoadSampleWord('exam')}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors"
                  >
                    Đề thi Toán THPT
                  </button>
                  <button
                    onClick={() => handleLoadSampleWord('algebra')}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors"
                  >
                    Hệ pt & Ma trận
                  </button>
                  <button
                    onClick={() => handleLoadSampleWord('geometry')}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors"
                  >
                    Khối chóp không gian
                  </button>
                </div>
              </div>

              {/* Word Text Area */}
              <div className="flex-1 flex flex-col gap-1 min-h-[160px]">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Nội dung văn bản Word trích xuất:</span>
                  <span>{wordTextContent.length} ký tự</span>
                </div>
                <textarea
                  value={wordTextContent}
                  onChange={(e) => setWordTextContent(e.target.value)}
                  placeholder="Nội dung file Word hoặc văn bản chứa công thức MathType sẽ hiển thị tại đây..."
                  className="flex-1 w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-300 focus:outline-none focus:border-blue-500 resize-none leading-relaxed"
                />
              </div>

              {/* Template & Conversion Controls */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-medium">Khuôn mẫu đích:</span>
                  <select
                    value={selectedTemplate}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                  >
                    <option value="vietnam_exam">Đề thi Việt Nam (ex_test, dethi)</option>
                    <option value="article">Bài báo chuẩn (Standard Article)</option>
                    <option value="report">Báo cáo khoa học (Technical Report)</option>
                    <option value="minimal">Tối giản (Minimal Formula)</option>
                  </select>
                </div>

                <button
                  onClick={handleConvertWordToLatex}
                  disabled={isConvertingToLatex || !wordTextContent.trim()}
                  className={`flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl transition-all ${
                    isConvertingToLatex
                      ? 'bg-blue-600/50 text-blue-200 cursor-wait'
                      : wordTextContent.trim()
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/25'
                      : 'bg-slate-800/40 text-slate-500 border border-slate-800 cursor-not-allowed'
                  }`}
                >
                  {isConvertingToLatex ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang Chuyển Đổi MathType...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Chuyển Sang Mã LaTeX</span>
                    </>
                  )}
                </button>
              </div>

              {errorWordToLatex && (
                <div className="p-3 bg-rose-950/40 border border-rose-800/60 rounded-xl text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorWordToLatex}</span>
                </div>
              )}

            </div>

            {/* Right: LaTeX Output Result */}
            <div className="w-full lg:w-[460px] flex flex-col gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-white">Mã Nguồn LaTeX Thu Được</span>
                </div>
                {convertedLatexResult && (
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-mono">
                    Compile-Ready
                  </span>
                )}
              </div>

              {conversionSummary && (
                <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-lg text-[11px] text-slate-300 leading-relaxed">
                  💡 {conversionSummary}
                </div>
              )}

              {/* LaTeX Result Textarea */}
              <div className="flex-1 flex flex-col gap-1 min-h-[260px]">
                <textarea
                  value={convertedLatexResult}
                  onChange={(e) => setConvertedLatexResult(e.target.value)}
                  placeholder="Mã LaTeX sẽ hiển thị tại đây sau khi chuyển đổi..."
                  className="flex-1 w-full bg-slate-900 border border-slate-800 rounded-xl p-3 font-mono text-xs text-cyan-300 focus:outline-none focus:border-blue-500 resize-none leading-relaxed"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(convertedLatexResult);
                  }}
                  disabled={!convertedLatexResult}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 border border-slate-700 rounded-xl transition-all"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy LaTeX</span>
                </button>

                <button
                  onClick={() => {
                    onApplyLatexToEditor(convertedLatexResult);
                    onClose();
                  }}
                  disabled={!convertedLatexResult}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-md shadow-emerald-600/20 rounded-xl transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mở Vào Editor</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2 Content: LaTeX -> Word (DOCX / MathType) */}
        {activeTab === 'latex_to_word' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col lg:flex-row gap-5">
            
            {/* Left: LaTeX Code Input */}
            <div className="flex-1 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-blue-400" />
                  <span>Mã Nguồn LaTeX Cần Xuất Sang Word</span>
                </span>
                <span className="text-[11px] text-slate-500">Đã đồng bộ với Editor</span>
              </div>

              <textarea
                value={latexForWord}
                onChange={(e) => setLatexForWord(e.target.value)}
                placeholder="Nhập hoặc chỉnh sửa mã LaTeX muốn xuất sang file Word .docx..."
                rows={12}
                className="flex-1 w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-cyan-300 focus:outline-none focus:border-blue-500 resize-none leading-relaxed min-h-[280px]"
              />

              {/* Document Metadata Form */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 mb-1 block">Tiêu đề tài liệu Word:</label>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 mb-1 block">Tác giả / Giáo viên:</label>
                  <input
                    type="text"
                    value={docAuthor}
                    onChange={(e) => setDocAuthor(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Right: Word DOCX Export Options & Download */}
            <div className="w-full lg:w-[420px] flex flex-col gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
              
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-semibold text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-blue-400" />
                  <span>Tùy Chọn Định Dạng Word .DOCX</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded font-mono">
                  MS Word 365
                </span>
              </div>

              {/* Math Format Radio selection */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-slate-300">Định dạng công thức trong Word:</label>
                
                <div
                  onClick={() => setMathFormat('mathtype_toggle')}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    mathFormat === 'mathtype_toggle'
                      ? 'bg-blue-950/40 border-blue-500 text-white'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-blue-300">MathType Phím Tắt (Alt + \)</span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded font-bold">Khuyên dùng</span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    Giữ nguyên cú pháp $...$ chuẩn MathType. Trong Word chỉ cần bôi đen và nhấn <kbd className="px-1 py-0.5 bg-slate-800 text-cyan-300 rounded text-[10px]">Alt + \</kbd> để biến thành công thức MathType ngay!
                  </div>
                </div>

                <div
                  onClick={() => setMathFormat('unicode_math')}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    mathFormat === 'unicode_math'
                      ? 'bg-blue-950/40 border-blue-500 text-white'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-200 mb-1">Word Equation Builder (Alt + =)</div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    Tối ưu cho trình soạn thảo công thức mặc định của Microsoft Word 365 / Office 2021.
                  </div>
                </div>
              </div>

              {/* Guide Box for Word MathType */}
              <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl flex flex-col gap-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-[11px]">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Mẹo sử dụng với MathType trong Word:</span>
                </div>
                <ol className="list-decimal list-inside text-[11px] text-slate-400 space-y-1 pl-1">
                  <li>Tải file <strong>.docx</strong> về và mở trong Microsoft Word.</li>
                  <li>Hoặc nhấn nút <strong>Copy Cho Word</strong> bên dưới và dán vào Word (Ctrl + V).</li>
                  <li>Nhấn tổ hợp phím <strong>Alt + \</strong> (hoặc vào menu MathType &gt; Toggle TeX) để tự động dịch tất cả công thức sang MathType!</li>
                </ol>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-800 mt-auto">
                <button
                  onClick={handleExportDocxDownload}
                  disabled={isGeneratingDocx || !latexForWord.trim()}
                  className={`w-full flex items-center justify-center gap-2 py-3 text-xs font-semibold rounded-xl transition-all ${
                    downloadSuccess
                      ? 'bg-emerald-600 text-white'
                      : isGeneratingDocx
                      ? 'bg-blue-600/50 text-blue-200 cursor-wait'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/25'
                  }`}
                >
                  {downloadSuccess ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Đã Tải Xuống File Word (.docx)!</span>
                    </>
                  ) : isGeneratingDocx ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang Tạo File Word...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Tải Xuống File Word (.docx) Ngay</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleCopyForWord}
                  disabled={!latexForWord.trim()}
                  className={`w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl border transition-all ${
                    copiedForWord
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                >
                  {copiedForWord ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Đã Copy! Dán vào Word rồi bấm Alt + \</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      <span>Copy Cho Word (MathType Format)</span>
                    </>
                  )}
                </button>
              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
};

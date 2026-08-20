import React, { useState } from 'react';
import { 
  FileCode, 
  Download, 
  Copy, 
  ExternalLink, 
  Sparkles, 
  BookOpen, 
  Layers, 
  FolderArchive, 
  Check,
  HelpCircle,
  Code,
  GraduationCap,
  PenTool,
  ArrowRightLeft,
  FileText
} from 'lucide-react';
import { LatexTemplate } from '../types';
import { downloadTexFile, downloadLatexZip, openInOverleaf } from '../services/latexService';
import { exportLatexToDocx } from '../services/docxService';

interface NavbarProps {
  template: LatexTemplate;
  onSelectTemplate: (tpl: LatexTemplate) => void;
  latexCode: string;
  documentTitle: string;
  onOpenSamples: () => void;
  onOpenAssistant: () => void;
  onOpenCheatSheet: () => void;
  onOpenVietnamExam: () => void;
  onOpenHandwritingCamera: (mode?: 'draw' | 'camera') => void;
  onOpenWordMathType: () => void;
  isConverting: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  template,
  onSelectTemplate,
  latexCode,
  documentTitle,
  onOpenSamples,
  onOpenAssistant,
  onOpenCheatSheet,
  onOpenVietnamExam,
  onOpenHandwritingCamera,
  onOpenWordMathType,
  isConverting,
}) => {
  const [copied, setCopied] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleCopy = async () => {
    if (!latexCode) return;
    await navigator.clipboard.writeText(latexCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTex = () => {
    if (!latexCode) return;
    downloadTexFile(documentTitle || 'document', latexCode);
    setShowExportMenu(false);
  };

  const handleDownloadZip = () => {
    if (!latexCode) return;
    downloadLatexZip(documentTitle || 'latex_project', latexCode);
    setShowExportMenu(false);
  };

  const handleDownloadDocx = async () => {
    if (!latexCode) return;
    try {
      const blob = await exportLatexToDocx(latexCode, {
        title: documentTitle || 'Tài liệu LaTeX chuyển đổi',
        author: 'PDF to LaTeX Converter',
        mathFormat: 'mathtype_toggle',
      });
      const fileName = `${(documentTitle || 'tai_lieu').toLowerCase().replace(/[^a-z0-9]/g, '_')}.docx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Lỗi xuất file Word docx:', err);
    }
    setShowExportMenu(false);
  };

  const handleOverleaf = () => {
    if (!latexCode) return;
    openInOverleaf(latexCode);
    setShowExportMenu(false);
  };

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-30">
      {/* Brand & Logo */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-1 ring-white/20">
          <FileCode className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
              PDF <span className="text-emerald-400">→</span> LaTeX Chuẩn
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
              AI Studio
            </span>
          </div>
          <p className="text-xs text-slate-400 line-clamp-1 max-w-[200px] sm:max-w-xs">
            {documentTitle || 'Chuyển PDF & hình ảnh sang mã LaTeX'}
          </p>
        </div>
      </div>

      {/* Center: Template Switcher */}
      <div className="hidden lg:flex items-center bg-slate-950/80 p-1 rounded-xl border border-slate-800/80">
        <span className="text-xs text-slate-400 px-2 font-medium flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-slate-400" /> Khuôn mẫu:
        </span>
        {[
          { id: 'vietnam_exam', label: '🎓 Đề thi VN' },
          { id: 'article', label: 'Bài viết (Article)' },
          { id: 'exam', label: 'Đề thi Toán' },
          { id: 'ieee', label: 'Báo cáo IEEE' },
          { id: 'beamer', label: 'Beamer Slide' },
          { id: 'snippet', label: 'Chỉ công thức' },
        ].map((t) => (
          <button
            key={t.id}
            id={`template-btn-${t.id}`}
            onClick={() => onSelectTemplate(t.id as LatexTemplate)}
            className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
              template === t.id
                ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Word 2-Way & MathType Button */}
        <button
          id="btn-word-mathtype-tools"
          onClick={onOpenWordMathType}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-200 bg-gradient-to-r from-blue-600/30 to-indigo-600/30 hover:from-blue-600/50 hover:to-indigo-600/50 border border-blue-500/40 rounded-lg shadow-sm shadow-blue-500/10 transition-all"
          title="Chuyển đổi 2 chiều giữa Word (DOCX / MathType) và mã LaTeX"
        >
          <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden sm:inline">Word ↔ MathType</span>
        </button>

        {/* Handwriting & Camera OCR Button */}
        <button
          id="btn-handwriting-camera"
          onClick={() => onOpenHandwritingCamera('draw')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-200 bg-gradient-to-r from-cyan-600/30 to-blue-600/30 hover:from-cyan-600/50 hover:to-blue-600/50 border border-cyan-500/40 rounded-lg shadow-sm shadow-cyan-500/10 transition-all"
          title="Nhận diện công thức viết tay và chụp ảnh nhanh từ camera / vở ghi"
        >
          <PenTool className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Viết Tay & Cam</span>
        </button>

        {/* Vietnam Exam & TikZ Center Button */}
        <button
          id="btn-vietnam-exam-tools"
          onClick={onOpenVietnamExam}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-200 bg-gradient-to-r from-amber-600/30 to-orange-600/30 hover:from-amber-600/50 hover:to-orange-600/50 border border-amber-500/40 rounded-lg shadow-sm shadow-amber-500/10 transition-all"
          title="Chuyên đề Đề thi Việt Nam, TikZ hình học & Bảng biến thiên"
        >
          <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Đề Thi & TikZ VN</span>
        </button>

        {/* Sample Docs Button */}
        <button
          id="btn-sample-docs"
          onClick={onOpenSamples}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/70 rounded-lg transition-colors"
          title="Xem tài liệu mẫu để thử ngay"
        >
          <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Mẫu thử nghiệm</span>
        </button>

        {/* AI Assistant Button */}
        <button
          id="btn-ai-assistant"
          onClick={onOpenAssistant}
          disabled={!latexCode}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
            latexCode
              ? 'bg-gradient-to-r from-purple-600/80 to-indigo-600/80 hover:from-purple-500 hover:to-indigo-500 text-white border-purple-500/30 shadow-sm shadow-purple-500/20'
              : 'bg-slate-800/40 text-slate-500 border-slate-800 cursor-not-allowed'
          }`}
          title="Tối ưu hóa, sửa lỗi cú pháp & đổi định dạng"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-200" />
          <span className="hidden sm:inline">AI Fixer</span>
        </button>

        {/* LaTeX Cheat Sheet */}
        <button
          id="btn-cheat-sheet"
          onClick={onOpenCheatSheet}
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          title="Bảng tra cứu ký hiệu LaTeX"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <div className="h-5 w-px bg-slate-800 my-auto" />

        {/* Quick Copy Button */}
        <button
          id="btn-copy-latex"
          onClick={handleCopy}
          disabled={!latexCode}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
            copied
              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
              : latexCode
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              : 'bg-slate-800/40 text-slate-500 border-slate-800 cursor-not-allowed'
          }`}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
          <span>{copied ? 'Đã sao chép!' : 'Copy LaTeX'}</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative">
          <button
            id="btn-export-dropdown"
            onClick={() => setShowExportMenu(!showExportMenu)}
            disabled={!latexCode}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              latexCode
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-800/40 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất File</span>
          </button>

          {showExportMenu && latexCode && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowExportMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 p-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
                <button
                  onClick={handleDownloadTex}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg text-left transition-colors"
                >
                  <Code className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="font-semibold">Tải mã nguồn .tex</div>
                    <div className="text-[10px] text-slate-400">File TeX thuần chuẩn</div>
                  </div>
                </button>

                <button
                  onClick={handleDownloadDocx}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg text-left transition-colors"
                >
                  <FileText className="w-4 h-4 text-blue-400" />
                  <div>
                    <div className="font-semibold">Tải tài liệu Word (.docx)</div>
                    <div className="text-[10px] text-slate-400">Hỗ trợ công thức MathType</div>
                  </div>
                </button>

                <button
                  onClick={handleOverleaf}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg text-left transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-green-400" />
                  <div>
                    <div className="font-semibold">Mở trong Overleaf</div>
                    <div className="text-[10px] text-slate-400">Biên dịch trực tiếp trên mây</div>
                  </div>
                </button>

                <button
                  onClick={handleDownloadZip}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg text-left transition-colors"
                >
                  <FolderArchive className="w-4 h-4 text-cyan-400" />
                  <div>
                    <div className="font-semibold">Tải gói ZIP (TeX + README)</div>
                    <div className="text-[10px] text-slate-400">Đầy đủ cho TeXLive/MikTeX</div>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

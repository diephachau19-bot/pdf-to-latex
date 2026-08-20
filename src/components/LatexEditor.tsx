import React, { useState, useRef, useMemo } from 'react';
import { 
  Code, 
  Search, 
  Sparkles, 
  Wand2, 
  Copy, 
  Check, 
  Maximize2, 
  Minimize2,
  Table,
  Plus,
  Hash,
  Binary,
  Divide,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  PenTool,
  Camera,
  ArrowRightLeft,
  FileText
} from 'lucide-react';
import { lintLatexCode } from '../services/latexLinter';
import { LatexLinterPanel } from './LatexLinterPanel';

interface LatexEditorProps {
  latexCode: string;
  onChangeLatex: (newCode: string) => void;
  onOpenAssistant: () => void;
  onOpenHandwritingCamera?: () => void;
  onOpenWordMathType?: () => void;
}

export const LatexEditor: React.FC<LatexEditorProps> = ({
  latexCode,
  onChangeLatex,
  onOpenAssistant,
  onOpenHandwritingCamera,
  onOpenWordMathType,
}) => {
  const [copied, setCopied] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLinter, setShowLinter] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Real-time Linting Analysis
  const lintResult = useMemo(() => lintLatexCode(latexCode), [latexCode]);
  const { errorCount, warningCount, issues } = lintResult;

  const handleCopy = async () => {
    if (!latexCode) return;
    await navigator.clipboard.writeText(latexCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const insertSnippet = (snippet: string, cursorOffset = 0) => {
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;

    const newText = text.substring(0, start) + snippet + text.substring(end);
    onChangeLatex(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + snippet.length + cursorOffset, start + snippet.length + cursorOffset);
    }, 10);
  };

  const handleReplaceAll = () => {
    if (!searchTerm) return;
    const regex = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    onChangeLatex(latexCode.replace(regex, replaceTerm));
  };

  const handleJumpToLine = (lineNum: number) => {
    if (!textareaRef.current) return;
    const lines = latexCode.split('\n');
    let charCount = 0;
    for (let i = 0; i < lineNum - 1 && i < lines.length; i++) {
      charCount += lines[i].length + 1;
    }
    textareaRef.current.focus();
    const lineLength = lines[lineNum - 1]?.length || 0;
    textareaRef.current.setSelectionRange(charCount, charCount + lineLength);
  };

  // Quick Math Snippets
  const mathShortcuts = [
    { label: '\\frac{a}{b}', snippet: '\\frac{a}{b}', desc: 'Phân số' },
    { label: '\\sqrt{x}', snippet: '\\sqrt{x}', desc: 'Căn bậc hai' },
    { label: '\\int_{a}^{b}', snippet: '\\int_{a}^{b} f(x)\\,dx', desc: 'Tích phân' },
    { label: '\\sum_{i=1}^{n}', snippet: '\\sum_{i=1}^{n} x_i', desc: 'Tổng' },
    { label: '\\lim_{x \\to x_0}', snippet: '\\lim_{x \\to x_0}', desc: 'Giới hạn' },
    { label: '\\begin{pmatrix}', snippet: '\\begin{pmatrix}\n  a & b \\\\\n  c & d\n\\end{pmatrix}', desc: 'Ma trận tròn' },
    { label: '\\begin{cases}', snippet: '\\begin{cases}\n  x + y = 1 \\\\\n  2x - y = 3\n\\end{cases}', desc: 'Hệ phương trình' },
    { label: '\\begin{align*}', snippet: '\\begin{align*}\n  f(x) &= 2x + 1 \\\\\n  g(x) &= x^2\n\\end{align*}', desc: 'Căn lề công thức' },
    { label: '\\alpha', snippet: '\\alpha', desc: 'Alpha' },
    { label: '\\beta', snippet: '\\beta', desc: 'Beta' },
    { label: '\\theta', snippet: '\\theta', desc: 'Theta' },
    { label: '\\pi', snippet: '\\pi', desc: 'Pi' },
    { label: '\\infty', snippet: '\\infty', desc: 'Vô cùng' },
    { label: '\\mathbb{R}', snippet: '\\mathbb{R}', desc: 'Tập số thực' },
  ];

  const lineCount = latexCode ? latexCode.split('\n').length : 1;

  return (
    <div className={`flex flex-col h-full bg-slate-950 border-r border-slate-800 ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
      {/* Editor Header */}
      <div className="h-12 border-b border-slate-800 px-3 flex items-center justify-between bg-slate-900/90 shrink-0">
        <div className="flex items-center gap-2">
          <Code className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-semibold text-slate-200">Trình Biên Tập Mã LaTeX</span>
          <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
            {lineCount} dòng
          </span>

          {/* Real-time Linter Trigger Pill */}
          <button
            id="btn-toggle-linter"
            onClick={() => setShowLinter(!showLinter)}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg border transition-all ${
              showLinter
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : errorCount > 0
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30 animate-pulse'
                : warningCount > 0
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
            }`}
            title="Mở bảng rà soát và tự động sửa lỗi cú pháp"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {errorCount > 0
                ? `Rà soát (${errorCount} lỗi)`
                : warningCount > 0
                ? `Rà soát (${warningCount} cảnh báo)`
                : 'Rà soát: 0 lỗi'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-1.5 rounded-lg border text-xs transition-colors ${
              showSearch
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'text-slate-400 hover:text-white border-transparent hover:bg-slate-800'
            }`}
            title="Tìm kiếm & Thay thế"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onOpenAssistant}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-purple-300 bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 rounded-lg transition-colors"
            title="AI Fixer & Tối ưu hóa"
          >
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span className="hidden sm:inline">AI Fixer</span>
          </button>

          <button
            onClick={handleCopy}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            title="Sao chép toàn bộ mã"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Quick Insert Math Snippets Toolbar */}
      <div className="h-10 border-b border-slate-800/80 bg-slate-900/50 px-2 flex items-center gap-1.5 overflow-x-auto shrink-0 scrollbar-thin">
        {onOpenWordMathType && (
          <button
            onClick={onOpenWordMathType}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-200 bg-gradient-to-r from-blue-600/30 to-indigo-600/30 hover:from-blue-600/50 hover:to-indigo-600/50 border border-blue-500/40 rounded transition-colors shrink-0"
            title="Chuyển đổi 2 chiều giữa Word (DOCX / MathType) và mã LaTeX"
          >
            <ArrowRightLeft className="w-3 h-3 text-blue-400" />
            <span>Word ↔ MathType</span>
          </button>
        )}

        {onOpenHandwritingCamera && (
          <button
            onClick={onOpenHandwritingCamera}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-cyan-200 bg-gradient-to-r from-cyan-600/30 to-blue-600/30 hover:from-cyan-600/50 hover:to-blue-600/50 border border-cyan-500/40 rounded transition-colors shrink-0"
            title="Mở Bảng vẽ viết tay & Chụp ảnh Camera OCR"
          >
            <PenTool className="w-3 h-3 text-cyan-400" />
            <span>✍️ Vẽ / Cam OCR</span>
          </button>
        )}

        <span className="text-[10px] uppercase font-bold text-slate-500 px-1 tracking-wider">
          Chèn nhanh:
        </span>
        {mathShortcuts.map((s, idx) => (
          <button
            key={idx}
            onClick={() => insertSnippet(s.snippet)}
            className="px-2 py-1 text-[11px] font-mono text-slate-300 bg-slate-800/90 hover:bg-slate-700 hover:text-white border border-slate-700/60 rounded transition-colors shrink-0"
            title={s.desc}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Search and Replace Bar */}
      {showSearch && (
        <div className="p-2 border-b border-slate-800 bg-slate-900/90 flex flex-wrap items-center gap-2 text-xs shrink-0 animate-in slide-in-from-top-1">
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded border border-slate-700 flex-1 min-w-[150px]">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-white focus:outline-none w-full text-xs font-mono"
            />
          </div>
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded border border-slate-700 flex-1 min-w-[150px]">
            <input
              type="text"
              placeholder="Thay thế bằng..."
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              className="bg-transparent text-white focus:outline-none w-full text-xs font-mono"
            />
          </div>
          <button
            onClick={handleReplaceAll}
            className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded"
          >
            Thay tất cả
          </button>
        </div>
      )}

      {/* Code Textarea with Line Numbers */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Line Numbers Column */}
        <div className="w-12 py-3 bg-slate-950 border-r border-slate-800/80 text-right pr-2 text-[11px] font-mono text-slate-600 select-none overflow-hidden shrink-0">
          {Array.from({ length: Math.max(lineCount, 1) }).map((_, i) => {
            const lineNum = i + 1;
            const hasError = issues.some((iss) => iss.line === lineNum && iss.type === 'error');
            const hasWarning = issues.some((iss) => iss.line === lineNum && iss.type === 'warning');

            return (
              <div 
                key={i} 
                className={`leading-6 ${
                  hasError ? 'text-rose-400 font-bold bg-rose-500/10' : hasWarning ? 'text-amber-400 font-bold bg-amber-500/10' : ''
                }`}
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Text Area */}
        <textarea
          ref={textareaRef}
          value={latexCode}
          onChange={(e) => onChangeLatex(e.target.value)}
          placeholder="% Mã LaTeX chuẩn sẽ xuất hiện tại đây sau khi chuyển đổi...
% Bạn có thể chỉnh sửa trực tiếp, chèn công thức hoặc sử dụng AI Fixer & Bảng Rà Soát Lỗi."
          spellCheck={false}
          className="flex-1 p-3 bg-transparent text-emerald-300 font-mono text-[13px] leading-6 focus:outline-none resize-none overflow-auto selection:bg-emerald-500/30 selection:text-white"
        />
      </div>

      {/* Automatic Linter & Error Diagnosis Drawer */}
      {showLinter && (
        <div className="h-64 shrink-0 shadow-2xl animate-in slide-in-from-bottom-2">
          <LatexLinterPanel
            latexCode={latexCode}
            onChangeLatex={onChangeLatex}
            lintResult={lintResult}
            onJumpToLine={handleJumpToLine}
            onOpenAiAssistant={onOpenAssistant}
            onClose={() => setShowLinter(false)}
          />
        </div>
      )}
    </div>
  );
};


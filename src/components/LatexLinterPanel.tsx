import React, { useState } from 'react';
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  CheckCircle2, 
  Wand2, 
  Sparkles, 
  RefreshCw, 
  ChevronRight, 
  ArrowRight,
  ShieldCheck,
  Zap,
  X
} from 'lucide-react';
import { LatexIssue, LintResult } from '../services/latexLinter';

interface LatexLinterPanelProps {
  latexCode: string;
  onChangeLatex: (newCode: string) => void;
  lintResult: LintResult;
  onJumpToLine?: (line: number) => void;
  onOpenAiAssistant?: () => void;
  onClose?: () => void;
}

export const LatexLinterPanel: React.FC<LatexLinterPanelProps> = ({
  latexCode,
  onChangeLatex,
  lintResult,
  onJumpToLine,
  onOpenAiAssistant,
  onClose,
}) => {
  const [isAiFixing, setIsAiFixing] = useState(false);
  const [aiFixMessage, setAiFixMessage] = useState<string | null>(null);

  const { issues, errorCount, warningCount, suggestionCount, isValid } = lintResult;

  // Apply single local quick-fix
  const handleApplyQuickFix = (issue: LatexIssue) => {
    if (issue.autoFix) {
      const fixedCode = issue.autoFix(latexCode);
      onChangeLatex(fixedCode);
    }
  };

  // Apply all automatic static fixes at once
  const handleApplyAllStaticFixes = () => {
    let current = latexCode;
    for (const issue of issues) {
      if (issue.autoFix) {
        current = issue.autoFix(current);
      }
    }
    onChangeLatex(current);
  };

  // Deep AI Auto-Repair
  const handleDeepAiAutoRepair = async () => {
    if (!latexCode.trim()) return;
    setIsAiFixing(true);
    setAiFixMessage(null);

    try {
      const issueSummary = issues.map((i, idx) => `${idx + 1}. [${i.type.toUpperCase()}] Dòng ${i.line}: ${i.title} - ${i.message}`).join('\n');
      const prompt = `
Hãy kiểm tra và TỰ ĐỘNG SỬA TOÀN BỘ CÁC LỖI trong tài liệu LaTeX sau để đảm bảo 100% biên dịch thành công (qua XeLaTeX/pdfLaTeX/Overleaf):

Các lỗi phát hiện được:
${issueSummary || 'Rà soát cú pháp, môi trường toán, gói tiếng Việt, bảng và dấu ngoặc.'}

Yêu cầu:
1. Sửa tất cả các dấu ngoặc, môi trường mở đóng \\begin{} và \\end{}, công thức toán học.
2. Đảm bảo đầy đủ các gói lệnh cần thiết trong preamble (amsmath, amssymb, babel vietnamese, inputenc utf8, fontenc T5, booktabs, geometry).
3. Giữ nguyên toàn bộ nội dung và ý nghĩa tài liệu.
4. Trả về mã LaTeX chuẩn đã sửa chữa hoàn thiện.
`;

      const response = await fetch('/api/refine-latex', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latex: latexCode,
          instruction: prompt,
        }),
      });

      const text = await response.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Phản hồi từ AI không đúng định dạng');
      }

      if (!response.ok) {
        throw new Error(data.error || 'Lỗi khi AI sửa mã');
      }

      onChangeLatex(data.latex);
      setAiFixMessage('Đã rà soát & tự động sửa toàn bộ lỗi cú pháp thành công với AI!');
      setTimeout(() => setAiFixMessage(null), 5000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Không thể sửa lỗi tự động lúc này.');
    } finally {
      setIsAiFixing(false);
    }
  };

  const autoFixableCount = issues.filter((i) => Boolean(i.autoFix)).length;

  return (
    <div className="flex flex-col h-full bg-slate-900 border-t border-slate-800 text-slate-200">
      {/* Panel Header */}
      <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 shrink-0">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold text-slate-100 uppercase tracking-wide">
            Bảng Rà Soát Lỗi Cú Pháp (Linter)
          </span>
          <div className="flex items-center gap-1.5 ml-2">
            {errorCount > 0 && (
              <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>{errorCount} lỗi</span>
              </span>
            )}
            {warningCount > 0 && (
              <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                <span>{warningCount} cảnh báo</span>
              </span>
            )}
            {suggestionCount > 0 && (
              <span className="px-2 py-0.5 text-[10px] font-medium bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full flex items-center gap-1">
                <Info className="w-3 h-3" />
                <span>{suggestionCount} gợi ý</span>
              </span>
            )}
            {issues.length === 0 && (
              <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Mã chuẩn 100%</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {autoFixableCount > 0 && (
            <button
              onClick={handleApplyAllStaticFixes}
              className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-lg transition-all"
              title="Tự động áp dụng tất cả các bản vá cú pháp nhanh"
            >
              <Zap className="w-3 h-3 text-emerald-400" />
              <span>Sửa nhanh ({autoFixableCount})</span>
            </button>
          )}

          <button
            onClick={handleDeepAiAutoRepair}
            disabled={isAiFixing}
            className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold text-slate-950 bg-gradient-to-r from-purple-400 to-indigo-400 hover:from-purple-300 hover:to-indigo-300 disabled:opacity-50 rounded-lg shadow-sm transition-all"
            title="Sử dụng AI Gemini để quét sâu và tự động biên tập lại toàn bộ mã LaTeX"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAiFixing ? 'animate-spin' : ''}`} />
            <span>{isAiFixing ? 'AI đang sửa...' : '🤖 AI Tự Động Sửa Hết'}</span>
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Success Notification */}
      {aiFixMessage && (
        <div className="p-2.5 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{aiFixMessage}</span>
        </div>
      )}

      {/* Issues List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-64 scrollbar-thin">
        {issues.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <h4 className="text-xs font-bold text-slate-200">Không tìm thấy lỗi cú pháp nào!</h4>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Cấu trúc tài liệu, các thẻ đóng mở môi trường và công thức toán học đều hợp lệ và sẵn sàng biên dịch.
            </p>
          </div>
        ) : (
          issues.map((issue) => (
            <div
              key={issue.id}
              className={`p-2.5 rounded-xl border transition-all text-xs ${
                issue.type === 'error'
                  ? 'bg-rose-950/20 border-rose-500/30 text-rose-200'
                  : issue.type === 'warning'
                  ? 'bg-amber-950/20 border-amber-500/30 text-amber-200'
                  : 'bg-blue-950/20 border-blue-500/30 text-blue-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  {issue.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  ) : issue.type === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{issue.title}</span>
                      <span className="px-1.5 py-0.5 text-[10px] bg-slate-950/80 rounded font-mono text-slate-300">
                        Dòng {issue.line}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      {issue.message}
                    </p>
                    {issue.suggestedFix && (
                      <p className="text-[11px] text-emerald-300 font-mono mt-1 flex items-center gap-1">
                        <ArrowRight className="w-3 h-3" /> {issue.suggestedFix}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {issue.autoFix && (
                    <button
                      onClick={() => handleApplyQuickFix(issue)}
                      className="px-2.5 py-1 text-[11px] font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg shadow-sm transition-all"
                    >
                      Sửa ngay
                    </button>
                  )}
                  {onJumpToLine && (
                    <button
                      onClick={() => onJumpToLine(issue.line)}
                      className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                      title="Xem vị trí dòng này"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

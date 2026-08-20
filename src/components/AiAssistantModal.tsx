import React, { useState } from 'react';
import { 
  Sparkles, 
  Wand2, 
  X, 
  Check, 
  Layers, 
  Table, 
  Languages, 
  HelpCircle, 
  ArrowRight,
  RefreshCw,
  FileCheck
} from 'lucide-react';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  latexCode: string;
  onApplyNewLatex: (newLatex: string) => void;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  latexCode,
  onApplyNewLatex,
}) => {
  const [instruction, setInstruction] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [refinedResult, setRefinedResult] = useState<{ latex: string; explanation: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const quickActions = [
    {
      id: 'ex-test-format',
      label: '🎓 Chuyển Sang Gói ex_test / dethi',
      desc: 'Bọc các câu hỏi thành \\begin{ex} ... \\choice{A}{B}{C}{D} \\loigiai{...} \\end{ex}',
      prompt: 'Chuyển toàn bộ các câu hỏi trắc nghiệm trong tài liệu sang định dạng gói ex_test / dethi chuẩn của giáo viên Việt Nam: bọc trong \\begin{ex} ... \\choice{...}{...}{...}{...} \\loigiai{...} \\end{ex}.',
    },
    {
      id: 'split-exam-questions',
      label: '📄 Tách Riêng Đề Thi (Ẩn Lời Giải)',
      desc: 'Lọc bỏ tất cả lời giải chi tiết, chỉ giữ lại câu hỏi và 4 đáp án để in phát',
      prompt: 'Tách riêng phần Đề thi: lọc bỏ toàn bộ các phần lời giải chi tiết, chỉ giữ lại nội dung câu hỏi và các phương án A, B, C, D để in phát cho học sinh làm bài.',
    },
    {
      id: 'answer-matrix-gen',
      label: '📊 Tạo Bảng Ma Trận Đáp Án 10 Cột',
      desc: 'Trích xuất đáp án đúng và chèn bảng đáp án chuẩn ở cuối tài liệu',
      prompt: 'Trích xuất toàn bộ đáp án đúng của các câu hỏi trong tài liệu và tạo một bảng ma trận đáp án trắc nghiệm 10 cột đẹp mắt (\\begin{center}\\begin{tabular}{|c|c||c|c||...}...\\end{tabular}\\end{center}) ở cuối bài.',
    },
    {
      id: 'vietnamese-package',
      label: '🇻🇳 Thêm Gói Tiếng Việt & TikZ',
      desc: 'Bổ sung utf8, babel vietnamese, T5 fontenc, tikz, tkz-tab, pgfplots',
      prompt: 'Thêm đầy đủ các gói hỗ trợ tiếng Việt chuẩn (inputenc utf8, babel vietnamese, fontenc T5) và các gói đồ họa (tikz, tkz-tab, pgfplots, amsmath, amssymb) vào preamble của tài liệu.',
    },
    {
      id: 'fix-errors',
      label: '🔧 Sửa Lỗi Biên Dịch',
      desc: 'Sửa các dấu ngoặc thiếu, môi trường đóng sai, undefined macros',
      prompt: 'Kiểm tra toàn bộ mã LaTeX, sửa mọi lỗi cú pháp, dấu đóng mở ngoặc, các môi trường math chưa khớp, và đảm bảo biên dịch được 100%.',
    },
    {
      id: 'booktabs-format',
      label: '📊 Chuẩn Hóa Bảng Booktabs',
      desc: 'Chuyển đổi bảng sang chuẩn \\toprule, \\midrule, \\bottomrule',
      prompt: 'Chuyển đổi tất cả các bảng tabular trong tài liệu sang chuẩn booktabs (dùng \\toprule, \\midrule, \\bottomrule, bỏ các đường kẻ dọc thừa).',
    },
    {
      id: 'math-align',
      label: '⚡ Tối Ưu Môi Trường Math',
      desc: 'Đổi $$...$$ sang \\begin{align*} hoặc \\[ ... \\] chuẩn AMS',
      prompt: 'Tối ưu hóa tất cả các công thức toán: thay thế $$...$$ bằng \\begin{align*} hoặc \\[ ... \\], căn chỉnh dấu bằng cho đẹp mắt.',
    },
  ];

  const handleExecute = async (promptToUse?: string) => {
    const activePrompt = promptToUse || instruction;
    if (!activePrompt) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/refine-latex', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latex: latexCode,
          instruction: activePrompt,
        }),
      });

      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Máy chủ trả về kết quả không hợp lệ (${res.status}): ${text.slice(0, 120)}`);
      }

      if (!res.ok) {
        throw new Error(data.error || `Lỗi xử lý (${res.status})`);
      }

      setRefinedResult({
        latex: data.latex,
        explanation: data.explanation,
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Lỗi kết nối');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = () => {
    if (refinedResult?.latex) {
      onApplyNewLatex(refinedResult.latex);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm">AI LaTeX Assistant & Fixer</h3>
              <p className="text-xs text-slate-400">Tối ưu hóa, sửa lỗi biên dịch và đổi định dạng thông minh</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Quick Actions Grid */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">
              Tác vụ nhanh thường dùng:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quickActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleExecute(action.prompt)}
                  disabled={isLoading}
                  className="p-3 text-left bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800 hover:border-purple-500/40 rounded-xl transition-all group"
                >
                  <div className="font-semibold text-xs text-slate-200 group-hover:text-purple-300">
                    {action.label}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                    {action.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Instruction Box */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">
              Yêu cầu tùy chỉnh khác:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ví dụ: Đổi tên tác giả thành 'Nguyễn Văn A', thêm mục lục TOC, làm mờ công thức 2..."
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleExecute()}
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500 font-sans"
              />
              <button
                onClick={() => handleExecute()}
                disabled={isLoading || !instruction}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold rounded-xl transition-colors shrink-0 flex items-center gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Thực hiện</span>
              </button>
            </div>
          </div>

          {/* Loading Indicator */}
          {isLoading && (
            <div className="p-6 text-center space-y-2 bg-slate-950/40 rounded-xl border border-slate-800">
              <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin mx-auto" />
              <p className="text-xs text-purple-300 font-medium">Gemini đang tái cấu trúc và kiểm tra mã LaTeX...</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Result preview */}
          {refinedResult && (
            <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-purple-500/30 animate-in fade-in">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <FileCheck className="w-4 h-4" />
                <span>Đã xử lý xong! Xem mã LaTeX mới:</span>
              </div>
              <textarea
                value={refinedResult.latex}
                readOnly
                rows={7}
                className="w-full p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-emerald-300 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
          >
            Hủy
          </button>

          {refinedResult && (
            <button
              onClick={handleApply}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition-all shadow-md shadow-emerald-500/20"
            >
              <Check className="w-4 h-4" />
              <span>Áp dụng vào tài liệu</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

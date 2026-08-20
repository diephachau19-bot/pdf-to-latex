import React, { useState, useEffect } from 'react';
import { 
  Crop, 
  Sparkles, 
  Copy, 
  Check, 
  X, 
  ArrowRight, 
  CheckCircle2, 
  Code
} from 'lucide-react';
import katex from 'katex';

interface CropFormulaModalProps {
  isOpen: boolean;
  onClose: () => void;
  croppedDataUrl: string | null;
  onInsertToEditor: (latex: string) => void;
}

export const CropFormulaModal: React.FC<CropFormulaModalProps> = ({
  isOpen,
  onClose,
  croppedDataUrl,
  onInsertToEditor,
}) => {
  const [extractedLatex, setExtractedLatex] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && croppedDataUrl) {
      handleExtract(croppedDataUrl);
    } else {
      setExtractedLatex('');
      setError(null);
    }
  }, [isOpen, croppedDataUrl]);

  const handleExtract = async (imageUrl: string) => {
    setIsExtracting(true);
    setError(null);

    try {
      const response = await fetch('/api/extract-formula', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageUrl }),
      });

      const text = await response.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Máy chủ trả về kết quả không hợp lệ (${response.status}): ${text.slice(0, 120)}`);
      }

      if (!response.ok) {
        throw new Error(data.error || `Không thể trích xuất công thức (${response.status})`);
      }

      setExtractedLatex(data.formula);
    } catch (err: any) {
      console.error('Lỗi extract formula:', err);
      setError(err.message || 'Lỗi nhận diện');
    } finally {
      setIsExtracting(false);
    }
  };

  const renderKaTeX = (math: string) => {
    try {
      return {
        __html: katex.renderToString(math, {
          displayMode: true,
          throwOnError: false,
        }),
      };
    } catch {
      return { __html: math };
    }
  };

  const handleCopy = async () => {
    if (!extractedLatex) return;
    await navigator.clipboard.writeText(extractedLatex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen || !croppedDataUrl) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <Crop className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm">Trích Xuất Công Thức Toán / Bảng Biểu</h3>
              <p className="text-xs text-slate-400">Nhận diện vùng ảnh cắt bằng Gemini AI</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Cropped Image Preview */}
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1.5 block">
              Hình ảnh đã cắt từ PDF:
            </label>
            <div className="p-3 bg-white rounded-xl border border-slate-700 flex items-center justify-center max-h-48 overflow-hidden shadow-inner">
              <img
                src={croppedDataUrl}
                alt="Cropped Area"
                className="max-h-40 object-contain"
              />
            </div>
          </div>

          {/* Result Area */}
          {isExtracting ? (
            <div className="p-8 text-center space-y-3 bg-slate-950/50 rounded-xl border border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto animate-spin">
                <Sparkles className="w-5 h-5 text-amber-400" />
              </div>
              <p className="text-xs font-medium text-slate-300">Đang nhận diện công thức LaTeX...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
              {error}
            </div>
          ) : extractedLatex ? (
            <div className="space-y-3 animate-in fade-in">
              {/* KaTeX Live Render */}
              <div>
                <label className="text-xs font-semibold text-slate-300 mb-1.5 block">
                  Hiển thị thực tế (KaTeX):
                </label>
                <div
                  className="p-4 bg-white text-slate-950 rounded-xl border border-slate-300 overflow-x-auto text-center shadow-inner"
                  dangerouslySetInnerHTML={renderKaTeX(extractedLatex)}
                />
              </div>

              {/* Raw TeX Code Box */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Mã LaTeX:
                  </label>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
                  </button>
                </div>
                <textarea
                  value={extractedLatex}
                  onChange={(e) => setExtractedLatex(e.target.value)}
                  rows={3}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-emerald-300 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg"
          >
            Đóng
          </button>

          {extractedLatex && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onInsertToEditor(`\n\\[\n${extractedLatex}\n\\]\n`);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition-all shadow-md shadow-emerald-500/20"
              >
                <span>Chèn vào bài viết</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

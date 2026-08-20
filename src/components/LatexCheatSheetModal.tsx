import React, { useState } from 'react';
import { HelpCircle, X, Copy, Check } from 'lucide-react';

interface LatexCheatSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LatexCheatSheetModal: React.FC<LatexCheatSheetModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const sections = [
    {
      title: 'Ký hiệu Hy Lạp (Greek Letters)',
      items: [
        { label: 'α (alpha)', code: '\\alpha' },
        { label: 'β (beta)', code: '\\beta' },
        { label: 'γ, Γ (gamma)', code: '\\gamma, \\Gamma' },
        { label: 'δ, Δ (delta)', code: '\\delta, \\Delta' },
        { label: 'θ, Θ (theta)', code: '\\theta, \\Theta' },
        { label: 'λ, Λ (lambda)', code: '\\lambda, \\Lambda' },
        { label: 'π, Π (pi)', code: '\\pi, \\Pi' },
        { label: 'σ, Σ (sigma)', code: '\\sigma, \\Sigma' },
        { label: 'ω, Ω (omega)', code: '\\omega, \\Omega' },
      ],
    },
    {
      title: 'Giải tích & Phép toán (Calculus & Ops)',
      items: [
        { label: 'Phân số', code: '\\frac{a}{b}' },
        { label: 'Căn bậc n', code: '\\sqrt[n]{x}' },
        { label: 'Tích phân xác định', code: '\\int_{a}^{b} f(x)\\,dx' },
        { label: 'Tổng sigma', code: '\\sum_{i=1}^{n} x_i' },
        { label: 'Tích Pi', code: '\\prod_{i=1}^{n} x_i' },
        { label: 'Giới hạn lim', code: '\\lim_{x \\to \\infty} f(x)' },
        { label: 'Đạo hàm riêng', code: '\\frac{\\partial f}{\\partial x}' },
      ],
    },
    {
      title: 'Ma trận & Hệ phương trình (Matrices & Systems)',
      items: [
        { label: 'Ma trận tròn ()', code: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
        { label: 'Ma trận vuông []', code: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}' },
        { label: 'Định thức | |', code: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}' },
        { label: 'Hệ phương trình', code: '\\begin{cases} x + y = 1 \\\\ 2x - y = 3 \\end{cases}' },
      ],
    },
    {
      title: 'Môi trường & Cấu trúc (Environments)',
      items: [
        { label: 'Căn dòng có số', code: '\\begin{align} a &= b \\\\ c &= d \\end{align}' },
        { label: 'Căn dòng không số', code: '\\begin{align*} a &= b \\\\ c &= d \\end{align*}' },
        { label: 'Bảng chuẩn Booktabs', code: '\\begin{tabular}{lcc} \\toprule ... \\midrule ... \\bottomrule \\end{tabular}' },
        { label: 'Danh sách đánh số', code: '\\begin{enumerate} \\item ... \\end{enumerate}' },
      ],
    },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm">Bảng Tra Cứu Cú Pháp LaTeX Chuẩn</h3>
              <p className="text-xs text-slate-400">Nhấp vào bất kỳ mã lệnh nào để sao chép nhanh</p>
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
        <div className="p-5 space-y-5 overflow-y-auto">
          {sections.map((sec, sIdx) => (
            <div key={sIdx}>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2.5">
                {sec.title}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sec.items.map((item, iIdx) => {
                  const key = `${sIdx}-${iIdx}`;
                  return (
                    <button
                      key={key}
                      onClick={() => handleCopy(item.code, key)}
                      className="p-2.5 bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 rounded-xl text-left flex items-center justify-between gap-2 transition-all group"
                    >
                      <div>
                        <div className="text-xs text-slate-300 font-medium">{item.label}</div>
                        <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                          {item.code}
                        </div>
                      </div>
                      <div className="p-1 text-slate-500 group-hover:text-slate-200">
                        {copiedKey === key ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/70 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

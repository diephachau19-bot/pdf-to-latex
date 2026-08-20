import React, { useState, useMemo } from 'react';
import katex from 'katex';
import { 
  Eye, 
  FileCheck, 
  ListTree, 
  Copy, 
  Check, 
  AlertCircle, 
  BookOpen, 
  Layers, 
  Maximize2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { parseLatexForPreview, ParsedLatexBlock } from '../services/latexService';

interface LatexPreviewProps {
  latexCode: string;
}

export const LatexPreview: React.FC<LatexPreviewProps> = ({ latexCode }) => {
  const [viewMode, setViewMode] = useState<'document' | 'formulas' | 'source'>('document');
  const [copiedFormulaIndex, setCopiedFormulaIndex] = useState<number | null>(null);
  const [previewZoom, setPreviewZoom] = useState(1);

  const parsedBlocks = useMemo(() => {
    if (!latexCode) return [];
    return parseLatexForPreview(latexCode);
  }, [latexCode]);

  // Extract all math equations for Formula Inspector view
  const mathFormulas = useMemo(() => {
    if (!latexCode) return [];
    const formulas: { raw: string; type: 'inline' | 'display' }[] = [];

    // Match display math: \[ ... \] or $$ ... $$
    const displayMatches = latexCode.matchAll(/\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$/g);
    for (const m of displayMatches) {
      formulas.push({ raw: (m[1] || m[2]).trim(), type: 'display' });
    }

    // Match environments: align*, equation, cases, pmatrix, etc.
    const envMatches = latexCode.matchAll(/\\begin\{(align\*?|equation\*?|cases|pmatrix|bmatrix|matrix)\}([\s\S]*?)\\end\{\1\}/g);
    for (const m of envMatches) {
      formulas.push({ raw: m[0].trim(), type: 'display' });
    }

    // Match inline math: $ ... $
    const inlineMatches = latexCode.matchAll(/(?<!\$)\$(?!\$)([^$\n]+)\$(?!\$)/g);
    for (const m of inlineMatches) {
      if (m[1] && m[1].length > 2) {
        formulas.push({ raw: m[1].trim(), type: 'inline' });
      }
    }

    return formulas;
  }, [latexCode]);

  // Safe KaTeX rendering function
  const renderKaTeX = (mathString: string, displayMode = false) => {
    try {
      // Clean up common unsupported LaTeX commands for KaTeX
      let cleanMath = mathString
        .replace(/\\label\{[^}]+\}/g, '')
        .replace(/\\tag\{[^}]+\}/g, '');

      return {
        __html: katex.renderToString(cleanMath, {
          displayMode,
          throwOnError: false,
          strict: false,
        }),
      };
    } catch (e: any) {
      return {
        __html: `<span class="text-rose-400 font-mono text-xs">[Lỗi hiển thị KaTeX: ${e.message}]</span>`,
      };
    }
  };

  const handleCopyFormula = async (formulaText: string, idx: number) => {
    await navigator.clipboard.writeText(formulaText);
    setCopiedFormulaIndex(idx);
    setTimeout(() => setCopiedFormulaIndex(null), 1500);
  };

  // Helper to render text with inline math $...$
  const renderParagraphWithMath = (text: string) => {
    const parts = text.split(/(\$[^$\n]+\$)/g);
    return parts.map((part, i) => {
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        const mathContent = part.slice(1, -1);
        return (
          <span
            key={i}
            className="inline-block px-0.5"
            dangerouslySetInnerHTML={renderKaTeX(mathContent, false)}
          />
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 overflow-hidden">
      {/* Top Preview Bar */}
      <div className="h-12 border-b border-slate-800 px-3 flex items-center justify-between bg-slate-950/60 shrink-0">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold text-slate-200">Xem Trước Trực Tiếp (KaTeX)</span>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/60">
          <button
            onClick={() => setViewMode('document')}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === 'document'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            <span>Văn bản A4</span>
          </button>

          <button
            onClick={() => setViewMode('formulas')}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === 'formulas'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ListTree className="w-3 h-3" />
            <span>Công thức ({mathFormulas.length})</span>
          </button>
        </div>
      </div>

      {/* Main Preview Container */}
      <div className="flex-1 overflow-auto p-4 md:p-6 bg-slate-950/50 flex justify-center">
        {!latexCode ? (
          <div className="flex flex-col items-center justify-center text-center p-8 text-slate-500 my-auto">
            <Layers className="w-12 h-12 mb-3 text-slate-700 stroke-1" />
            <h4 className="font-semibold text-slate-400 text-sm">Chưa có mã LaTeX</h4>
            <p className="text-xs text-slate-600 max-w-xs mt-1">
              Hãy tải lên tài liệu PDF hoặc chọn tài liệu mẫu để bắt đầu chuyển đổi và xem trước.
            </p>
          </div>
        ) : viewMode === 'document' ? (
          /* A4 Scientific Paper Layout */
          <div
            className="w-full max-w-3xl bg-white text-slate-900 rounded-xl shadow-2xl p-8 sm:p-12 min-h-[600px] border border-slate-200 transition-transform origin-top"
            style={{
              transform: `scale(${previewZoom})`,
              fontFamily: '"Times New Roman", Times, Georgia, serif',
            }}
          >
            {parsedBlocks.map((block, idx) => {
              switch (block.type) {
                case 'title':
                  return (
                    <h1
                      key={idx}
                      className="text-2xl font-bold text-center mb-2 tracking-tight text-slate-900"
                    >
                      {block.content}
                    </h1>
                  );
                case 'author':
                  return (
                    <div
                      key={idx}
                      className="text-sm italic text-center text-slate-600 mb-6"
                    >
                      {block.content}
                    </div>
                  );
                case 'section':
                  return (
                    <h2
                      key={idx}
                      className="text-lg font-bold text-slate-900 mt-6 mb-3 border-b pb-1 border-slate-300"
                    >
                      {block.content}
                    </h2>
                  );
                case 'subsection':
                  return (
                    <h3
                      key={idx}
                      className="text-base font-semibold text-slate-800 mt-4 mb-2"
                    >
                      {block.content}
                    </h3>
                  );
                case 'math_display':
                  return (
                    <div
                      key={idx}
                      className="my-4 py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg overflow-x-auto text-center"
                      dangerouslySetInnerHTML={renderKaTeX(block.content, true)}
                    />
                  );
                case 'table':
                  return (
                    <div
                      key={idx}
                      className="my-4 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono overflow-x-auto whitespace-pre text-slate-800"
                    >
                      {block.content}
                    </div>
                  );
                case 'enumerate':
                  return (
                    <div
                      key={idx}
                      className="my-3 pl-4 space-y-1.5 text-sm leading-relaxed"
                    >
                      {block.content.split('\n').map((line, lIdx) => (
                        <div key={lIdx} className="text-slate-800">
                          {renderParagraphWithMath(line)}
                        </div>
                      ))}
                    </div>
                  );
                default:
                  return (
                    <p
                      key={idx}
                      className="my-2.5 text-[15px] leading-relaxed text-slate-800"
                    >
                      {renderParagraphWithMath(block.content)}
                    </p>
                  );
              }
            })}
          </div>
        ) : (
          /* Formula Inspector / Math List View */
          <div className="w-full max-w-3xl space-y-3">
            <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center justify-between">
              <span>Đã trích xuất {mathFormulas.length} công thức toán học</span>
              <span className="text-[11px] text-slate-500">Nhấn vào biểu tượng Copy để lấy riêng từng công thức</span>
            </div>

            {mathFormulas.map((f, idx) => (
              <div
                key={idx}
                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-xl p-4 transition-all group"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-slate-800 text-emerald-400 rounded">
                    Công thức #{idx + 1} ({f.type})
                  </span>
                  <button
                    onClick={() => handleCopyFormula(f.raw, idx)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors border border-slate-700"
                    title="Sao chép công thức LaTeX này"
                  >
                    {copiedFormulaIndex === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Sao chép</span>
                      </>
                    )}
                  </button>
                </div>

                {/* KaTeX Rendered Output */}
                <div
                  className="p-3 bg-white text-slate-950 rounded-lg overflow-x-auto my-2 text-center shadow-inner"
                  dangerouslySetInnerHTML={renderKaTeX(f.raw, true)}
                />

                {/* Raw TeX Code */}
                <pre className="p-2 bg-slate-950 text-emerald-400 rounded text-xs font-mono overflow-x-auto">
                  {f.raw}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

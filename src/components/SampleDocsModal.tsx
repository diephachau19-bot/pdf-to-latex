import React from 'react';
import { BookOpen, X, Sparkles, ArrowRight, Tag } from 'lucide-react';
import { SAMPLE_DOCUMENTS } from '../data/sampleDocs';
import { SampleDocument, PdfPage } from '../types';

interface SampleDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSample: (sample: SampleDocument) => void;
}

export const SampleDocsModal: React.FC<SampleDocsModalProps> = ({
  isOpen,
  onClose,
  onSelectSample,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm">Tài Liệu Mẫu Thử Nghiệm</h3>
              <p className="text-xs text-slate-400">Chọn đề thi toán hoặc bài báo nghiên cứu để thử nghiệm ngay</p>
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
        <div className="p-5 space-y-3 overflow-y-auto">
          {SAMPLE_DOCUMENTS.map((doc) => (
            <div
              key={doc.id}
              onClick={() => {
                onSelectSample(doc);
                onClose();
              }}
              className="p-4 bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/40 rounded-xl transition-all cursor-pointer group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                    {doc.category}
                  </span>
                  <h4 className="font-semibold text-sm text-slate-100 group-hover:text-emerald-300 transition-colors">
                    {doc.title}
                  </h4>
                </div>
                <p className="text-xs text-slate-400">
                  {doc.description}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {doc.tags.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2 py-0.5 text-[10px] bg-slate-900 text-slate-400 rounded border border-slate-800"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <button className="px-3.5 py-1.5 text-xs font-semibold bg-slate-800 group-hover:bg-emerald-500 group-hover:text-slate-950 text-slate-200 rounded-lg transition-all flex items-center gap-1 shrink-0">
                <span>Thử ngay</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/70 text-center">
          <p className="text-[11px] text-slate-500">
            Bạn cũng có thể kéo & thả bất kỳ file PDF riêng nào của bạn từ máy tính.
          </p>
        </div>
      </div>
    </div>
  );
};

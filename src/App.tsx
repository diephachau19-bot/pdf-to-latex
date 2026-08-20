import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { PdfViewer } from './components/PdfViewer';
import { LatexEditor } from './components/LatexEditor';
import { LatexPreview } from './components/LatexPreview';
import { CropFormulaModal } from './components/CropFormulaModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { SampleDocsModal } from './components/SampleDocsModal';
import { LatexCheatSheetModal } from './components/LatexCheatSheetModal';
import { VietnamExamModal } from './components/VietnamExamModal';
import { HandwritingCameraModal } from './components/HandwritingCameraModal';
import { WordMathTypeModal } from './components/WordMathTypeModal';
import { LatexTemplate, PdfPage, SampleDocument, ExamSettings } from './types';
import { SAMPLE_DOCUMENTS } from './data/sampleDocs';
import { Eye, Code, FileText, AlertTriangle, Sparkles, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Application State
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [documentTitle, setDocumentTitle] = useState<string>('');
  const [template, setTemplate] = useState<LatexTemplate>('vietnam_exam');
  const [latexCode, setLatexCode] = useState<string>('');
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Vietnam Exam Settings
  const [examSettings, setExamSettings] = useState<ExamSettings>({
    format: 'standard',
    outputMode: 'both',
    includeAnswerMatrix: true,
    enableTikzGeometry: true,
    enableTkzTab: true,
    twoColumns: false,
    schoolName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
    examName: 'KỲ THI TỐT NGHIỆP TRUNG HỌC PHỔ THÔNG',
    subject: 'Bài thi: TOÁN HỌC',
    duration: 'Thời gian làm bài: 90 phút',
  });

  // Active view tab on mobile & small screens
  const [activeTab, setActiveTab] = useState<'pdf' | 'editor' | 'preview'>('pdf');

  // Modals state
  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);
  const [isAssistantModalOpen, setIsAssistantModalOpen] = useState(false);
  const [isCheatSheetModalOpen, setIsCheatSheetModalOpen] = useState(false);
  const [isVietnamExamModalOpen, setIsVietnamExamModalOpen] = useState(false);
  const [isHandwritingCameraOpen, setIsHandwritingCameraOpen] = useState(false);
  const [handwritingInitialMode, setHandwritingInitialMode] = useState<'draw' | 'camera'>('draw');
  const [croppedFormulaUrl, setCroppedFormulaUrl] = useState<string | null>(null);

  // Auto-load first sample document on initial launch for immediate delight
  useEffect(() => {
    if (SAMPLE_DOCUMENTS.length > 0 && pages.length === 0 && !latexCode) {
      const defaultSample = SAMPLE_DOCUMENTS[0];
      setDocumentTitle(defaultSample.title);
      setPages(
        defaultSample.pages.map((dataUrl, idx) => ({
          pageNumber: idx + 1,
          dataUrl,
          width: 800,
          height: 1100,
          selected: true,
        }))
      );
      if (defaultSample.defaultLatex) {
        setLatexCode(defaultSample.defaultLatex);
        setTemplate('vietnam_exam');
      }
    }
  }, []);

  const triggerToast = (msg: string, type: 'error' | 'success' | 'info') => {
    if (type === 'error') {
      setErrorToast(msg);
      setTimeout(() => setErrorToast(null), 5000);
    } else {
      setSuccessToast(msg);
      setTimeout(() => setSuccessToast(null), 3500);
    }
  };

  // Main Conversion Pipeline
  const handleConvert = async (customPagesList?: PdfPage[]) => {
    const targetPages = customPagesList || pages.filter((p) => p.selected);
    if (targetPages.length === 0) {
      triggerToast('Vui lòng chọn ít nhất 1 trang để chuyển đổi.', 'error');
      return;
    }

    setIsConverting(true);
    setErrorToast(null);

    const maxAttempts = 3;
    let lastErrorMsg = '';

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        if (attempt > 1) {
          triggerToast(`Đang tự động thử lại lần ${attempt}/${maxAttempts}...`, 'info');
        }

        const response = await fetch('/api/convert-latex', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            images: targetPages.map((p) => p.dataUrl),
            templateType: template,
            language: 'vi',
            fullDocument: template !== 'snippet',
            includeTikz: true,
            documentTitle: documentTitle || 'Tài Liệu LaTeX',
            examSettings: (template === 'vietnam_exam' || template === 'exam') ? examSettings : undefined,
          }),
        });

        const text = await response.text();
        let data: any;

        // If response is HTML (e.g. proxy handover or dev server booting)
        if (text.trim().startsWith('<') || text.includes('<!doctype') || text.includes('<html')) {
          if (attempt < maxAttempts) {
            console.warn(`[Client] Server returned HTML (attempt ${attempt}/${maxAttempts}). Retrying in 1.5s...`);
            await new Promise((r) => setTimeout(r, 1500));
            continue;
          }
          throw new Error('Máy chủ đang khởi động lại hoặc kết nối bị gián đoạn. Vui lòng thử lại sau 2 giây.');
        }

        try {
          data = JSON.parse(text);
        } catch {
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 1500));
            continue;
          }
          throw new Error('Phản hồi từ máy chủ không đúng định dạng JSON.');
        }

        if (!response.ok) {
          const isRateLimit = response.status === 429 || (data.error && (data.error.includes('Rate Limit') || data.error.includes('quota') || data.error.includes('429')));
          if (isRateLimit && attempt < maxAttempts) {
            // Extract seconds if specified in error
            const matchSec = (data.error || '').match(/(\d+)\s*giây/i);
            const waitSeconds = matchSec ? Math.min(parseInt(matchSec[1], 10), 60) : 5 * attempt;
            
            for (let s = waitSeconds; s > 0; s--) {
              triggerToast(`Đang đợi hạn ngạch AI hồi phục: ${s}s... (Tự động thử lại)`, 'info');
              await new Promise((r) => setTimeout(r, 1000));
            }
            continue;
          }
          throw new Error(data.error || `Lỗi chuyển đổi PDF sang LaTeX (${response.status})`);
        }

        setLatexCode(data.latex);
        setActiveTab('preview');
        triggerToast(`Đã chuyển đổi thành công ${targetPages.length} trang sang LaTeX chuẩn!`, 'success');
        setIsConverting(false);
        return;
      } catch (err: any) {
        lastErrorMsg = err.message || 'Không thể kết nối đến AI Server để dịch LaTeX.';
        console.error(`Lỗi conversion (attempt ${attempt}):`, err);
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    }

    triggerToast(lastErrorMsg || 'Không thể kết nối đến AI Server để dịch LaTeX.', 'error');
    setIsConverting(false);
  };

  const handleSelectSample = (sample: SampleDocument) => {
    setDocumentTitle(sample.title);
    setPages(
      sample.pages.map((dataUrl, idx) => ({
        pageNumber: idx + 1,
        dataUrl,
        width: 800,
        height: 1100,
        selected: true,
      }))
    );
    if (sample.defaultLatex) {
      setLatexCode(sample.defaultLatex);
    }
    if (sample.id.includes('exam')) {
      setTemplate('vietnam_exam');
    } else if (sample.id.includes('paper')) {
      setTemplate('ieee');
    } else {
      setTemplate('article');
    }
    triggerToast(`Đã tải tài liệu mẫu: "${sample.title}"`, 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Toast Notifications */}
      {errorToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-rose-500 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorToast}</span>
        </div>
      )}

      {successToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-500 text-slate-950 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        template={template}
        onSelectTemplate={(tpl) => {
          setTemplate(tpl);
          triggerToast(`Đã chuyển khuôn mẫu sang: ${tpl.toUpperCase()}`, 'success');
        }}
        latexCode={latexCode}
        documentTitle={documentTitle}
        onOpenSamples={() => setIsSampleModalOpen(true)}
        onOpenAssistant={() => setIsAssistantModalOpen(true)}
        onOpenCheatSheet={() => setIsCheatSheetModalOpen(true)}
        onOpenVietnamExam={() => setIsVietnamExamModalOpen(true)}
        onOpenHandwritingCamera={(mode) => {
          setHandwritingInitialMode(mode || 'draw');
          setIsHandwritingCameraOpen(true);
        }}
        isConverting={isConverting}
      />

      {/* Mobile Tab Switcher */}
      <div className="md:hidden flex items-center border-b border-slate-800 bg-slate-900/90 px-2 py-1.5 justify-around">
        <button
          onClick={() => setActiveTab('pdf')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'pdf' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>PDF Gốc</span>
        </button>

        <button
          onClick={() => setActiveTab('editor')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'editor' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
          }`}
        >
          <Code className="w-3.5 h-3.5" />
          <span>Mã LaTeX</span>
        </button>

        <button
          onClick={() => setActiveTab('preview')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'preview' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Xem Trước</span>
        </button>
      </div>

      {/* Main Workspace: 3-column / 2-column Split View */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Column: PDF Viewer & Crop Snip Tool */}
        <div
          className={`w-full md:w-[35%] xl:w-[30%] shrink-0 h-full flex flex-col ${
            activeTab === 'pdf' ? 'flex' : 'hidden md:flex'
          }`}
        >
          <PdfViewer
            pages={pages}
            setPages={setPages}
            documentTitle={documentTitle}
            setDocumentTitle={setDocumentTitle}
            onConvert={handleConvert}
            isConverting={isConverting}
            onCropFormula={(url) => setCroppedFormulaUrl(url)}
          />
        </div>

        {/* Middle Column: LaTeX Code Editor */}
        <div
          className={`w-full md:w-[35%] xl:w-[35%] shrink-0 h-full flex flex-col ${
            activeTab === 'editor' ? 'flex' : 'hidden md:flex'
          }`}
        >
          <LatexEditor
            latexCode={latexCode}
            onChangeLatex={setLatexCode}
            onOpenAssistant={() => setIsAssistantModalOpen(true)}
            onOpenHandwritingCamera={() => {
              setHandwritingInitialMode('draw');
              setIsHandwritingCameraOpen(true);
            }}
          />
        </div>

        {/* Right Column: KaTeX Live Preview & Math Formula Inspector */}
        <div
          className={`flex-1 h-full flex flex-col overflow-hidden ${
            activeTab === 'preview' ? 'flex' : 'hidden md:flex'
          }`}
        >
          <LatexPreview latexCode={latexCode} />
        </div>
      </main>

      {/* Modals & Drawers */}
      <HandwritingCameraModal
        isOpen={isHandwritingCameraOpen}
        onClose={() => setIsHandwritingCameraOpen(false)}
        initialMode={handwritingInitialMode}
        onInsertToEditor={(snippet) => {
          setLatexCode((prev) => prev + '\n' + snippet);
          triggerToast('Đã chèn công thức nhận diện vào mã LaTeX!', 'success');
        }}
      />

      <CropFormulaModal
        isOpen={Boolean(croppedFormulaUrl)}
        onClose={() => setCroppedFormulaUrl(null)}
        croppedDataUrl={croppedFormulaUrl}
        onInsertToEditor={(snippet) => {
          setLatexCode((prev) => prev + snippet);
          triggerToast('Đã chèn công thức vào mã LaTeX!', 'success');
        }}
      />

      <AiAssistantModal
        isOpen={isAssistantModalOpen}
        onClose={() => setIsAssistantModalOpen(false)}
        latexCode={latexCode}
        onApplyNewLatex={(newLatex) => {
          setLatexCode(newLatex);
          triggerToast('Đã áp dụng các thay đổi từ AI Assistant!', 'success');
        }}
      />

      <VietnamExamModal
        isOpen={isVietnamExamModalOpen}
        onClose={() => setIsVietnamExamModalOpen(false)}
        latexCode={latexCode}
        onApplyNewLatex={(newLatex) => {
          setLatexCode(newLatex);
          triggerToast('Đã cập nhật mã đề thi thành công!', 'success');
        }}
        examSettings={examSettings}
        onChangeExamSettings={setExamSettings}
      />

      <SampleDocsModal
        isOpen={isSampleModalOpen}
        onClose={() => setIsSampleModalOpen(false)}
        onSelectSample={handleSelectSample}
      />

      <LatexCheatSheetModal
        isOpen={isCheatSheetModalOpen}
        onClose={() => setIsCheatSheetModalOpen(false)}
      />
    </div>
  );
}

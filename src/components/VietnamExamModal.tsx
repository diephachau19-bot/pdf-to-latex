import React, { useState } from 'react';
import {
  GraduationCap,
  X,
  Sparkles,
  Split,
  TableProperties,
  Shapes,
  FileText,
  Copy,
  Check,
  Plus,
  ArrowRight,
  RefreshCw,
  Eye,
  Settings,
  Layers,
  HelpCircle,
  Scissors
} from 'lucide-react';
import { ExamSettings, ExamFormat, ExamOutputMode } from '../types';

interface VietnamExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  latexCode: string;
  onApplyNewLatex: (newLatex: string) => void;
  examSettings: ExamSettings;
  onChangeExamSettings: (settings: ExamSettings) => void;
  onOpenCropTikz?: () => void;
}

export const VietnamExamModal: React.FC<VietnamExamModalProps> = ({
  isOpen,
  onClose,
  latexCode,
  onApplyNewLatex,
  examSettings,
  onChangeExamSettings,
  onOpenCropTikz,
}) => {
  const [activeTab, setActiveTab] = useState<'splitter' | 'tikz' | 'matrix' | 'settings'>('splitter');
  const [loading, setLoading] = useState(false);
  const [resultLatex, setResultLatex] = useState<string>('');
  const [answerKeys, setAnswerKeys] = useState<{ question: number; answer: string }[]>([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // TikZ generation prompt state
  const [tikzPrompt, setTikzPrompt] = useState('');
  const [tikzType, setTikzType] = useState<'3d_pyramid' | 'prism' | 'tkz_tab' | 'graph_cubic' | 'graph_fraction' | 'custom'>('3d_pyramid');

  if (!isOpen) return null;

  const handleCopyResult = async () => {
    if (!resultLatex) return;
    await navigator.clipboard.writeText(resultLatex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsertIntoDocument = () => {
    if (!resultLatex) return;
    if (activeTab === 'splitter') {
      onApplyNewLatex(resultLatex);
      onClose();
    } else {
      // Append or replace
      if (latexCode.includes('\\end{document}')) {
        const updated = latexCode.replace('\\end{document}', `\n% --- ĐƯỢC CHÈN BỞI CÔNG CỤ ĐỀ THI ---\n${resultLatex}\n\n\\end{document}`);
        onApplyNewLatex(updated);
      } else {
        onApplyNewLatex(`${latexCode}\n\n${resultLatex}`);
      }
      onClose();
    }
  };

  // Action: Split Exam & Solutions
  const handleSplitExam = async (mode: ExamOutputMode | 'ex_test') => {
    if (!latexCode.trim()) {
      setError('Vui lòng tạo hoặc dán mã LaTeX đề thi trước khi phân tách.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (mode === 'ex_test') {
        const res = await fetch('/api/exam-tools', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'convert_to_ex_test',
            latex: latexCode,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Lỗi chuyển đổi sang gói ex_test');
        setResultLatex(data.latex);
      } else {
        const res = await fetch('/api/exam-tools', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'split_exam_solutions',
            latex: latexCode,
            options: { mode },
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Lỗi tách đề thi');
        setResultLatex(data.latex);
      }
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  // Action: Extract Answer Matrix
  const handleExtractMatrix = async () => {
    if (!latexCode.trim()) {
      setError('Vui lòng tạo hoặc dán mã LaTeX đề thi trước khi trích xuất bảng đáp án.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/exam-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'extract_answer_matrix',
          latex: latexCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi trích xuất ma trận đáp án');
      setResultLatex(data.matrixLatex || '');
      if (data.keys && Array.isArray(data.keys)) {
        setAnswerKeys(data.keys);
      }
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  // Action: Generate TikZ / tkz-tab Code
  const handleGenerateTikz = async (presetPrompt?: string) => {
    setLoading(true);
    setError(null);

    const promptToUse = presetPrompt || tikzPrompt || 'Vẽ hình chóp S.ABCD đáy hình vuông, SA vuông góc đáy';

    try {
      const res = await fetch('/api/exam-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'convert_to_tikz',
          latex: latexCode,
          options: { description: promptToUse },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi sinh mã TikZ');
      setResultLatex(data.tikz);
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  const tikzPresets = [
    {
      id: '3d_pyramid',
      label: '📐 Hình chóp S.ABCD',
      desc: 'Đáy hình vuông/hình chữ nhật, đường cao SA vuông góc đáy, nét đứt chuẩn',
      prompt: 'Vẽ hình học không gian TikZ: Hình chóp S.ABCD đáy ABCD là hình chữ nhật, cạnh bên SA vuông góc với mặt phẳng đáy (ABCD). Điểm H là hình chiếu của A lên SC. Sử dụng nét đứt (dashed) cho các cạnh khuất AD, AB, SA, AH và nét liền cho các cạnh nhìn thấy.',
    },
    {
      id: 'prism',
      label: '🏛️ Hình lăng trụ đứng ABC.A\'B\'C\'',
      desc: 'Đáy là tam giác vuông tại A, các cạnh bên song song',
      prompt: 'Vẽ hình học không gian TikZ: Hình lăng trụ đứng tam giác ABC.A\'B\'C\' có đáy ABC là tam giác vuông tại A. Thể hiện các cạnh khuất AB, AC, BC bằng nét đứt phù hợp góc nhìn 3D.',
    },
    {
      id: 'tkz_tab_cubic',
      label: '📊 Bảng biến thiên hàm bậc 3 (tkz-tab)',
      desc: 'Bảng xét dấu đạo hàm y\' và chiều biến thiên y với tkz-tab',
      prompt: 'Tạo bảng biến thiên bằng gói \\usepackage{tkz-tab} cho hàm số bậc ba y = x^3 - 3x^2 + 2 có 2 điểm cực trị x = 0 và x = 2, dấu đạo hàm + - +, mũi tên cực đại tại y = 2 và cực tiểu tại y = -2.',
    },
    {
      id: 'tkz_tab_frac',
      label: '📉 Bảng biến thiên hàm phân thức (tkz-tab)',
      desc: 'Hàm nhất biến y = (2x-1)/(x+1) có tiệm cận đứng 2 gạch ||',
      prompt: 'Tạo bảng biến thiên bằng gói \\usepackage{tkz-tab} cho hàm số nhất biến y = (2x - 1)/(x + 1) xác định trên R \\ {-1}, đạo hàm luôn dương (dấu + cả 2 khoảng), có tiệm cận đứng x = -1 (dùng 2 gạch song song || trong tkz-tab) và tiệm cận ngang y = 2.',
    },
    {
      id: 'graph_cubic',
      label: '📈 Đồ thị hàm bậc 3 (pgfplots)',
      desc: 'Hệ trục tọa độ Oxy, đường cong uốn lượn và các điểm cực trị',
      prompt: 'Vẽ đồ thị hàm số y = x^3 - 3x + 1 trên mặt phẳng tọa độ Oxy bằng \\begin{tikzpicture} và \\begin{axis}. Có đầy đủ trục Ox, Oy, mũi tên, lưới nhẹ, điểm uốn và 2 điểm cực trị A(1,-1), B(-1,3).',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Chuyên Đề Giáo Dục & Đề Thi Việt Nam
                <span className="px-2 py-0.5 text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">
                  TikZ & ex_test
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Tự động hóa TikZ hình học, bảng biến thiên, tách đề thi/lời giải và trích xuất ma trận đáp án
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-900/50 px-6 gap-2">
          <button
            onClick={() => { setActiveTab('splitter'); setResultLatex(''); }}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'splitter'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Split className="w-4 h-4" />
            Tách Đề & Lời Giải
          </button>

          <button
            onClick={() => { setActiveTab('tikz'); setResultLatex(''); }}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'tikz'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shapes className="w-4 h-4" />
            TikZ & Bảng Biến Thiên
          </button>

          <button
            onClick={() => { setActiveTab('matrix'); setResultLatex(''); }}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'matrix'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <TableProperties className="w-4 h-4" />
            Bảng Ma Trận Đáp Án
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'settings'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Settings className="w-4 h-4" />
            Cấu Hình Đề Thi
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl flex items-center gap-2">
              <span className="font-bold">Lỗi:</span> {error}
            </div>
          )}

          {/* TAB 1: SPLITTER */}
          {activeTab === 'splitter' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div
                  onClick={() => handleSplitExam('questions_only')}
                  className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 hover:border-amber-500/50 hover:bg-slate-800 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-sm">
                      1
                    </div>
                    <h3 className="text-sm font-semibold text-white group-hover:text-amber-400">
                      Chỉ Xuất Đề Thi
                    </h3>
                    <p className="text-xs text-slate-400">
                      Lọc bỏ hoàn toàn các lời giải chi tiết, giữ nguyên câu hỏi và 4 lựa chọn A, B, C, D để in phát cho học sinh làm bài.
                    </p>
                  </div>
                  <div className="mt-4 flex items-center text-xs font-semibold text-emerald-400 gap-1">
                    Xuất file Đề thi <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div
                  onClick={() => handleSplitExam('solutions_only')}
                  className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 hover:border-amber-500/50 hover:bg-slate-800 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-sm">
                      2
                    </div>
                    <h3 className="text-sm font-semibold text-white group-hover:text-amber-400">
                      Chỉ Xuất Lời Giải Chi Tiết
                    </h3>
                    <p className="text-xs text-slate-400">
                      Tổng hợp hướng dẫn giải từng bước, các công thức giải nhanh và đáp án chuẩn để giáo viên chấm thi.
                    </p>
                  </div>
                  <div className="mt-4 flex items-center text-xs font-semibold text-blue-400 gap-1">
                    Xuất file Lời giải <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div
                  onClick={() => handleSplitExam('ex_test')}
                  className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 hover:border-amber-500/50 hover:bg-slate-800 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-2">
                    <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold text-sm">
                      3
                    </div>
                    <h3 className="text-sm font-semibold text-white group-hover:text-amber-400">
                      Gói ex_test / dethi Chuẩn
                    </h3>
                    <p className="text-xs text-slate-400">
                      Chuyển sang cấu trúc <code className="text-amber-300">\begin{'{'}ex{'}'}...\choice{'{...}'}\loigiai{'{...}'}\end{'{'}ex{'}'}</code> tương thích 100% ngân hàng đề VN.
                    </p>
                  </div>
                  <div className="mt-4 flex items-center text-xs font-semibold text-purple-400 gap-1">
                    Định dạng ex_test <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              {loading && (
                <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-3">
                  <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
                  <p className="text-sm font-medium">Đang tự động phân tách cấu trúc câu hỏi và lời giải...</p>
                </div>
              )}

              {resultLatex && !loading && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Kết quả xử lý:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyResult}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg flex items-center gap-1.5 transition-colors"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                      <button
                        onClick={handleInsertIntoDocument}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-md shadow-amber-600/20 transition-all"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Áp Dụng Vào Trình Soạn Thảo
                      </button>
                    </div>
                  </div>
                  <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 font-mono overflow-x-auto max-h-64 whitespace-pre-wrap">
                    {resultLatex}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: TIKZ STUDIO */}
          {activeTab === 'tikz' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={tikzPrompt}
                    onChange={(e) => setTikzPrompt(e.target.value)}
                    placeholder="Mô tả hình học (ví dụ: Hình chóp S.ABC đáy đều, SA vuông góc đáy hoặc Bảng biến thiên hàm phân thức)..."
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <button
                  onClick={() => handleGenerateTikz()}
                  disabled={loading}
                  className="px-5 py-3 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all whitespace-nowrap"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Sinh Mã TikZ
                </button>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                  Mẫu hình vẽ & bảng biến thiên có sẵn:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {tikzPresets.map((preset) => (
                    <div
                      key={preset.id}
                      onClick={() => {
                        setTikzPrompt(preset.prompt);
                        handleGenerateTikz(preset.prompt);
                      }}
                      className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/70 hover:border-amber-500/40 hover:bg-slate-800 cursor-pointer transition-all group"
                    >
                      <h5 className="text-xs font-bold text-white group-hover:text-amber-400 flex items-center gap-1.5">
                        {preset.label}
                      </h5>
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                        {preset.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {loading && (
                <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-3">
                  <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
                  <p className="text-sm font-medium">Đang tính toán tọa độ vector và sinh mã TikZ / tkz-tab...</p>
                </div>
              )}

              {resultLatex && !loading && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Mã TikZ kết quả:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyResult}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg flex items-center gap-1.5 transition-colors"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Đã sao chép' : 'Sao chép TikZ'}
                      </button>
                      <button
                        onClick={handleInsertIntoDocument}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-md shadow-amber-600/20 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Chèn Vào Bài Thi
                      </button>
                    </div>
                  </div>
                  <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-amber-300/90 font-mono overflow-x-auto max-h-64 whitespace-pre-wrap">
                    {resultLatex}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ANSWER MATRIX */}
          {activeTab === 'matrix' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-slate-800/40 p-4 rounded-xl border border-slate-700/80">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Tự Động Trích Xuất Bảng Đáp Án Trắc Nghiệm
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Quét toàn bộ tài liệu hiện tại, trích xuất tất cả phương án đúng (1.A, 2.B, 3.C...) và tạo bảng ma trận 10 cột chuẩn Bộ GD&ĐT.
                  </p>
                </div>
                <button
                  onClick={handleExtractMatrix}
                  disabled={loading}
                  className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold text-xs rounded-xl flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all whitespace-nowrap"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <TableProperties className="w-4 h-4" />}
                  Trích Xuất Bảng Đáp Án
                </button>
              </div>

              {loading && (
                <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-3">
                  <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
                  <p className="text-sm font-medium">Đang phân tích các câu hỏi và trích xuất đáp án...</p>
                </div>
              )}

              {answerKeys.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Các câu hỏi phát hiện ({answerKeys.length} câu):
                  </h4>
                  <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 bg-slate-950/60 rounded-xl border border-slate-800">
                    {answerKeys.map((k) => (
                      <div
                        key={k.question}
                        className="px-2.5 py-1 bg-slate-800 text-xs rounded-lg border border-slate-700 flex items-center gap-1.5"
                      >
                        <span className="text-slate-400">Câu {k.question}:</span>
                        <span className="font-bold text-amber-400">{k.answer}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resultLatex && !loading && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Mã bảng ma trận LaTeX:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyResult}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg flex items-center gap-1.5 transition-colors"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                      <button
                        onClick={handleInsertIntoDocument}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-md shadow-amber-600/20 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Chèn Bảng Vào Cuối Đề Thi
                      </button>
                    </div>
                  </div>
                  <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-emerald-300/90 font-mono overflow-x-auto max-h-64 whitespace-pre-wrap">
                    {resultLatex}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Đơn vị tổ chức / Sở Giáo Dục:
                  </label>
                  <input
                    type="text"
                    value={examSettings.schoolName}
                    onChange={(e) => onChangeExamSettings({ ...examSettings, schoolName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    placeholder="SỞ GIÁO DỤC VÀ ĐÀO TẠO..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Tên kỳ thi:
                  </label>
                  <input
                    type="text"
                    value={examSettings.examName}
                    onChange={(e) => onChangeExamSettings({ ...examSettings, examName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    placeholder="KỲ THI THỬ TỐT NGHIỆP THPT..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Môn thi:
                  </label>
                  <input
                    type="text"
                    value={examSettings.subject}
                    onChange={(e) => onChangeExamSettings({ ...examSettings, subject: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    placeholder="Bài thi: TOÁN HỌC"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Thời gian làm bài:
                  </label>
                  <input
                    type="text"
                    value={examSettings.duration}
                    onChange={(e) => onChangeExamSettings({ ...examSettings, duration: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    placeholder="Thời gian: 90 phút"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 space-y-3">
                <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Tùy chọn biên dịch nâng cao:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={examSettings.enableTikzGeometry}
                      onChange={(e) => onChangeExamSettings({ ...examSettings, enableTikzGeometry: e.target.checked })}
                      className="rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-medium text-white">Tự động mã hóa TikZ cho Hình học</div>
                      <div className="text-[11px] text-slate-400">Vẽ hình học không gian, góc, đường tròn trực tiếp bằng mã</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={examSettings.enableTkzTab}
                      onChange={(e) => onChangeExamSettings({ ...examSettings, enableTkzTab: e.target.checked })}
                      className="rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-medium text-white">Bảng biến thiên tkz-tab</div>
                      <div className="text-[11px] text-slate-400">Sinh mã tkz-tab cho bảng xét dấu và biến thiên đạo hàm</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={examSettings.includeAnswerMatrix}
                      onChange={(e) => onChangeExamSettings({ ...examSettings, includeAnswerMatrix: e.target.checked })}
                      className="rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-medium text-white">Tự động tạo Bảng Ma Trận Đáp Án</div>
                      <div className="text-[11px] text-slate-400">Chèn bảng 10 cột tổng hợp đáp án cuối đề thi</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={examSettings.twoColumns}
                      onChange={(e) => onChangeExamSettings({ ...examSettings, twoColumns: e.target.checked })}
                      className="rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-medium text-white">Định dạng 2 Cột (Twocolumn)</div>
                      <div className="text-[11px] text-slate-400">Bố cục 2 cột tiết kiệm trang giấy in cho kỳ thi</div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Tương thích các gói <code className="text-amber-300">ex_test</code>, <code className="text-amber-300">dethi</code>, <code className="text-amber-300">tikz</code>, <code className="text-amber-300">tkz-tab</code>.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-xl transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

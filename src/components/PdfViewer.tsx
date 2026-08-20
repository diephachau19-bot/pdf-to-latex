import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  Image as ImageIcon, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Crop, 
  Sparkles, 
  CheckSquare, 
  Square, 
  ChevronLeft, 
  ChevronRight,
  Trash2,
  Maximize2
} from 'lucide-react';
import { PdfPage, CropArea } from '../types';
import { loadPdfPagesFromFile, loadImageAsPage, cropImageArea } from '../services/pdfService';

interface PdfViewerProps {
  pages: PdfPage[];
  setPages: React.Dispatch<React.SetStateAction<PdfPage[]>>;
  documentTitle: string;
  setDocumentTitle: (title: string) => void;
  onConvert: (customPages?: PdfPage[]) => void;
  isConverting: boolean;
  onCropFormula: (croppedDataUrl: string) => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({
  pages,
  setPages,
  documentTitle,
  setDocumentTitle,
  onConvert,
  isConverting,
  onCropFormula,
}) => {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isCropMode, setIsCropMode] = useState(false);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState({ current: 0, total: 0 });

  // Cropping interaction state
  const [isDrawing, setIsDrawing] = useState(false);
  const [cropStart, setCropStart] = useState<{ x: number; y: number } | null>(null);
  const [cropCurrent, setCropCurrent] = useState<{ x: number; y: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePage = pages[currentPageIndex] || null;
  const selectedCount = pages.filter((p) => p.selected).length;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setDocumentTitle(file.name.replace(/\.[^/.]+$/, ''));
    setIsLoadingPdf(true);

    try {
      if (file.type === 'application/pdf') {
        const loadedPages = await loadPdfPagesFromFile(file, (current, total) => {
          setLoadingProgress({ current, total });
        });
        setPages(loadedPages);
        setCurrentPageIndex(0);
      } else if (file.type.startsWith('image/')) {
        const page = await loadImageAsPage(file);
        setPages([page]);
        setCurrentPageIndex(0);
      }
    } catch (err: any) {
      console.error('Lỗi khi nạp file:', err);
      alert('Không thể đọc file PDF hoặc hình ảnh. Vui lòng kiểm tra lại định dạng file.');
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setDocumentTitle(file.name.replace(/\.[^/.]+$/, ''));
    setIsLoadingPdf(true);

    try {
      if (file.type === 'application/pdf') {
        const loadedPages = await loadPdfPagesFromFile(file, (current, total) => {
          setLoadingProgress({ current, total });
        });
        setPages(loadedPages);
        setCurrentPageIndex(0);
      } else if (file.type.startsWith('image/')) {
        const page = await loadImageAsPage(file);
        setPages([page]);
        setCurrentPageIndex(0);
      }
    } catch (err: any) {
      console.error('Lỗi khi nạp file:', err);
      alert('Không thể đọc file PDF hoặc hình ảnh.');
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const togglePageSelection = (index: number) => {
    setPages((prev) =>
      prev.map((p, i) => (i === index ? { ...p, selected: !p.selected } : p))
    );
  };

  const toggleSelectAll = () => {
    const allSelected = pages.every((p) => p.selected);
    setPages((prev) => prev.map((p) => ({ ...p, selected: !allSelected })));
  };

  // Crop drawing handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isCropMode || !imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsDrawing(true);
    setCropStart({ x, y });
    setCropCurrent({ x, y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    setCropCurrent({ x, y });
  };

  const handleMouseUp = async () => {
    if (!isDrawing || !cropStart || !cropCurrent || !imageRef.current || !activePage) {
      setIsDrawing(false);
      return;
    }

    const rect = imageRef.current.getBoundingClientRect();
    const minX = Math.min(cropStart.x, cropCurrent.x);
    const minY = Math.min(cropStart.y, cropCurrent.y);
    const width = Math.abs(cropCurrent.x - cropStart.x);
    const height = Math.abs(cropCurrent.y - cropStart.y);

    setIsDrawing(false);
    setCropStart(null);
    setCropCurrent(null);
    setIsCropMode(false);

    // If box is large enough, trigger formula extraction
    if (width > 20 && height > 15) {
      try {
        const croppedDataUrl = await cropImageArea(activePage.dataUrl, {
          x: minX,
          y: minY,
          width,
          height,
          containerWidth: rect.width,
          containerHeight: rect.height,
        });
        onCropFormula(croppedDataUrl);
      } catch (err) {
        console.error('Lỗi khi cắt ảnh:', err);
      }
    }
  };

  // Compute selection rect for visual overlay
  const getCropStyle = () => {
    if (!cropStart || !cropCurrent) return {};
    const left = Math.min(cropStart.x, cropCurrent.x);
    const top = Math.min(cropStart.y, cropCurrent.y);
    const width = Math.abs(cropCurrent.x - cropStart.x);
    const height = Math.abs(cropCurrent.y - cropStart.y);
    return {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    };
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800">
      {/* Top Toolbar */}
      <div className="h-12 border-b border-slate-800 px-3 flex items-center justify-between bg-slate-950/60 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>Tài liệu PDF / Ảnh gốc</span>
          </span>
          {pages.length > 0 && (
            <span className="px-2 py-0.5 text-[11px] bg-slate-800 text-slate-400 rounded-md font-mono">
              {pages.length} trang
            </span>
          )}
        </div>

        {pages.length > 0 && (
          <div className="flex items-center gap-1.5">
            {/* Crop Formula Tool Button */}
            <button
              id="btn-crop-formula"
              onClick={() => setIsCropMode(!isCropMode)}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-all ${
                isCropMode
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
              title="Kéo chuột để chọn và nhận diện nhanh một công thức hoặc bảng"
            >
              <Crop className="w-3.5 h-3.5 text-amber-400" />
              <span>{isCropMode ? 'Đang chọn vùng...' : 'Cắt công thức'}</span>
            </button>

            {/* Zoom Controls */}
            <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/60">
              <button
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700"
                title="Thu nhỏ"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono text-slate-300 px-1.5 min-w-[38px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(2.5, z + 0.15))}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700"
                title="Phóng to"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoom(1)}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700 border-l border-slate-700 ml-0.5"
                title="Tỷ lệ 100%"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            {/* Clear All */}
            <button
              onClick={() => {
                setPages([]);
                setDocumentTitle('');
              }}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Xóa tài liệu"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main View Area */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        {isLoadingPdf ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center animate-spin">
              <Sparkles className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-200 text-sm">Đang xử lý tài liệu PDF...</h3>
              <p className="text-xs text-slate-400 mt-1">
                {loadingProgress.total > 0
                  ? `Đang chuyển đổi trang ${loadingProgress.current} / ${loadingProgress.total}`
                  : 'Đang giải mã và render độ phân giải cao...'}
              </p>
            </div>
          </div>
        ) : pages.length === 0 ? (
          /* Empty / Upload Dropzone */
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 flex flex-col items-center justify-center p-8 m-4 border-2 border-dashed border-slate-700/80 hover:border-emerald-500/50 rounded-2xl bg-slate-950/40 hover:bg-slate-900/40 transition-all cursor-pointer group text-center"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".pdf,image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
            />
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 group-hover:scale-105 flex items-center justify-center mb-4 transition-transform shadow-lg shadow-emerald-500/5">
              <Upload className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="font-semibold text-slate-100 text-base mb-1">
              Kéo thả file PDF hoặc hình ảnh vào đây
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mb-4">
              Hỗ trợ đầy đủ tài liệu PDF nhiều trang, đề thi Toán, bài báo khoa học, hình chụp công thức toán học hoặc bảng biểu.
            </p>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg shadow-sm">
                Chọn file từ máy
              </span>
              <span className="text-xs text-slate-500">hoặc thử tài liệu mẫu phía trên</span>
            </div>
          </div>
        ) : (
          /* PDF Page Viewer */
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Crop Mode Banner */}
            {isCropMode && (
              <div className="bg-amber-500/15 border-b border-amber-500/30 px-3 py-1.5 text-xs text-amber-300 flex items-center justify-between shrink-0">
                <span className="flex items-center gap-1.5">
                  <Crop className="w-3.5 h-3.5" />
                  Kéo chuột vẽ một khung chữ nhật trên trang để trích xuất công thức / bảng riêng biệt.
                </span>
                <button
                  onClick={() => setIsCropMode(false)}
                  className="text-amber-400 hover:text-amber-200 text-xs font-semibold"
                >
                  Hủy
                </button>
              </div>
            )}

            {/* Document Page Display */}
            <div
              ref={containerRef}
              className={`flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-950/70 select-none ${
                isCropMode ? 'cursor-crosshair' : 'cursor-default'
              }`}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              {activePage && (
                <div
                  className="relative transition-transform duration-75 shadow-2xl rounded-lg overflow-hidden border border-slate-700/80 bg-white"
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                >
                  <img
                    ref={imageRef}
                    src={activePage.dataUrl}
                    alt={`Page ${activePage.pageNumber}`}
                    className="max-w-full max-h-[70vh] object-contain block pointer-events-none"
                    draggable={false}
                  />

                  {/* Crop Selection Overlay */}
                  {isDrawing && (
                    <div
                      className="absolute border-2 border-amber-400 bg-amber-400/20 shadow-lg pointer-events-none"
                      style={getCropStyle()}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Page Navigation & Multi-page Thumbnail Carousel */}
            {pages.length > 1 && (
              <div className="h-20 border-t border-slate-800 bg-slate-950/80 px-3 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
                <button
                  onClick={toggleSelectAll}
                  className="px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200 bg-slate-800/80 rounded border border-slate-700/60 shrink-0"
                >
                  {pages.every((p) => p.selected) ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                </button>

                <div className="flex items-center gap-2">
                  {pages.map((p, idx) => (
                    <div
                      key={p.pageNumber}
                      onClick={() => setCurrentPageIndex(idx)}
                      className={`relative group cursor-pointer border rounded-md overflow-hidden shrink-0 transition-all ${
                        currentPageIndex === idx
                          ? 'border-emerald-400 ring-2 ring-emerald-500/20'
                          : 'border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <img
                        src={p.dataUrl}
                        alt={`Trang ${p.pageNumber}`}
                        className="w-12 h-14 object-cover"
                      />
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePageSelection(idx);
                        }}
                        className="absolute top-1 left-1 bg-slate-900/80 p-0.5 rounded text-white hover:text-emerald-400"
                      >
                        {p.selected ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </div>
                      <span className="absolute bottom-0 right-0 px-1 text-[9px] bg-slate-950/80 text-slate-300 font-mono">
                        {p.pageNumber}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Convert Bottom Bar */}
      {pages.length > 0 && (
        <div className="p-3 border-t border-slate-800 bg-slate-950/95 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <span>Đã chọn <strong className="text-white">{selectedCount}</strong> / {pages.length} trang</span>
              {selectedCount > 1 && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-md flex items-center gap-1">
                  <span>⚡ Song song siêu tốc</span>
                </span>
              )}
            </span>

            {/* Quick action: Convert only active single page */}
            {activePage && (
              <button
                id="btn-convert-current-page"
                onClick={() => onConvert([activePage])}
                disabled={isConverting}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg border border-slate-700 transition-all"
                title={`Chỉ chuyển đổi nhanh trang số ${currentPageIndex + 1}`}
              >
                Chỉ dịch Trang {currentPageIndex + 1}
              </button>
            )}
          </div>

          <button
            id="btn-trigger-convert"
            onClick={() => onConvert()}
            disabled={isConverting || selectedCount === 0}
            className={`w-full flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl transition-all shadow-lg ${
              isConverting || selectedCount === 0
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-emerald-500/20'
            }`}
          >
            <Sparkles className={`w-4 h-4 ${isConverting ? 'animate-spin' : ''}`} />
            <span>
              {isConverting
                ? 'Đang nhận diện song song với AI Gemini 3.7...'
                : selectedCount > 1
                ? `⚡ Chuyển đổi nhanh ${selectedCount} trang sang LaTeX`
                : `Chuyển trang đã chọn sang LaTeX`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  PenTool, 
  Camera, 
  Eraser, 
  RotateCcw, 
  RotateCw, 
  Trash2, 
  Sparkles, 
  Copy, 
  Check, 
  ArrowRight, 
  Upload, 
  RefreshCw, 
  SwitchCamera, 
  Grid, 
  CheckCircle2, 
  History, 
  AlertCircle,
  HelpCircle,
  Maximize2
} from 'lucide-react';
import katex from 'katex';

interface HandwritingCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertToEditor: (latex: string) => void;
  initialMode?: 'draw' | 'camera';
}

interface RecognitionHistoryItem {
  id: string;
  latex: string;
  sourceType: 'draw' | 'camera' | 'upload';
  thumbnailUrl: string;
  timestamp: string;
  detectedSymbols?: string[];
}

export const HandwritingCameraModal: React.FC<HandwritingCameraModalProps> = ({
  isOpen,
  onClose,
  onInsertToEditor,
  initialMode = 'draw',
}) => {
  const [activeTab, setActiveTab] = useState<'draw' | 'camera'>(initialMode);
  
  // Canvas Draw State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penMode, setPenMode] = useState<'pen' | 'eraser'>('pen');
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [canvasBg, setCanvasBg] = useState<'white' | 'notebook' | 'dotgrid' | 'blackboard'>('white');
  const [drawHistory, setDrawHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState<number>(-1);
  const [hasCanvasContent, setHasCanvasContent] = useState<boolean>(false);

  // Camera State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Upload fallback
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Recognition & KaTeX State
  const [isRecognizing, setIsRecognizing] = useState<boolean>(false);
  const [recognizedLatex, setRecognizedLatex] = useState<string>('');
  const [detectedSymbols, setDetectedSymbols] = useState<string[]>([]);
  const [ocrNotes, setOcrNotes] = useState<string>('');
  const [formatMode, setFormatMode] = useState<'raw' | 'inline' | 'display' | 'equation'>('display');
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // History of Recognitions
  const [historyItems, setHistoryItems] = useState<RecognitionHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  // Reset or initialize on open
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialMode);
      setError(null);
      setTimeout(() => {
        if (activeTab === 'draw') {
          initCanvas();
        } else if (activeTab === 'camera') {
          startCamera();
        }
      }, 100);
    } else {
      stopCamera();
    }
  }, [isOpen, initialMode]);

  // Tab switch effect
  useEffect(() => {
    if (!isOpen) return;
    if (activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
      setTimeout(() => initCanvas(), 100);
    }
  }, [activeTab]);

  // ----------------------------------------------------
  // CANVAS DRAWING LOGIC
  // ----------------------------------------------------
  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize canvas based on display size for sharp retina resolution
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    drawBackground(ctx, rect.width, rect.height, canvasBg);

    // Save initial blank state
    const initialState = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setDrawHistory([initialState]);
    setHistoryStep(0);
    setHasCanvasContent(false);
  };

  const drawBackground = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bgStyle: 'white' | 'notebook' | 'dotgrid' | 'blackboard'
  ) => {
    ctx.save();
    if (bgStyle === 'blackboard') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, width, height);

      // Subtle chalk texture grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      const step = 30;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    } else if (bgStyle === 'notebook') {
      // Vietnamese student notebook grid (Ô ly)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#e0e7ff'; // light indigo grid
      ctx.lineWidth = 0.75;
      const step = 20;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Red margin line
      ctx.strokeStyle = '#fecdd3';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(35, 0);
      ctx.lineTo(35, height);
      ctx.stroke();
    } else if (bgStyle === 'dotgrid') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#334155';
      const step = 24;
      for (let x = step / 2; x < width; x += step) {
        for (let y = step / 2; y < height; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Clean white
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  };

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const { x, y } = getCanvasCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(x, y);

    const isDark = canvasBg === 'blackboard' || canvasBg === 'dotgrid';
    if (penMode === 'eraser') {
      ctx.strokeStyle = isDark ? (canvasBg === 'blackboard' ? '#1e293b' : '#0f172a') : '#ffffff';
      ctx.lineWidth = strokeWidth * 3;
    } else {
      ctx.strokeStyle = isDark ? '#38bdf8' : '#0f172a'; // vibrant sky or dark ink
      ctx.lineWidth = strokeWidth;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasCanvasContent(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.closePath();

    // Push new state to history
    const dpr = window.devicePixelRatio || 1;
    const newState = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const updatedHistory = drawHistory.slice(0, historyStep + 1);
    updatedHistory.push(newState);
    setDrawHistory(updatedHistory);
    setHistoryStep(updatedHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyStep <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const newStep = historyStep - 1;
    const previousState = drawHistory[newStep];
    ctx.putImageData(previousState, 0, 0);
    setHistoryStep(newStep);
    if (newStep === 0) setHasCanvasContent(false);
  };

  const handleRedo = () => {
    if (historyStep >= drawHistory.length - 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const newStep = historyStep + 1;
    const nextState = drawHistory[newStep];
    ctx.putImageData(nextState, 0, 0);
    setHistoryStep(newStep);
    setHasCanvasContent(true);
  };

  const handleClearCanvas = () => {
    initCanvas();
    setHasCanvasContent(false);
  };

  const handleChangeBackground = (bg: 'white' | 'notebook' | 'dotgrid' | 'blackboard') => {
    setCanvasBg(bg);
    setTimeout(() => {
      initCanvas();
    }, 50);
  };

  // Preset Drawing Examples for Instant Testing
  const handleLoadPreset = (type: 'integral' | 'quadratic' | 'matrix' | 'limit' | 'euler') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    initCanvas();
    const rect = canvas.getBoundingClientRect();
    const isDark = canvasBg === 'blackboard' || canvasBg === 'dotgrid';

    ctx.save();
    ctx.font = 'italic bold 28px "KaTeX_Main", "Times New Roman", serif';
    ctx.fillStyle = isDark ? '#38bdf8' : '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cx = rect.width / 2;
    const cy = rect.height / 2;

    if (type === 'integral') {
      ctx.fillText('∫₀^∞ e^(-x²) dx = √π / 2', cx, cy);
    } else if (type === 'quadratic') {
      ctx.fillText('x = (-b ± √(b² - 4ac)) / (2a)', cx, cy);
    } else if (type === 'matrix') {
      ctx.fillText('[ a  b ] [ x ]   [ ax + by ]', cx, cy - 20);
      ctx.fillText('[ c  d ] [ y ] = [ cx + dy ]', cx, cy + 20);
    } else if (type === 'limit') {
      ctx.fillText('lim (x→0) (sin x / x) = 1', cx, cy);
    } else if (type === 'euler') {
      ctx.fillText('e^(iπ) + 1 = 0', cx, cy);
    }

    ctx.restore();
    setHasCanvasContent(true);

    const newState = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setDrawHistory([newState]);
    setHistoryStep(0);
  };

  // ----------------------------------------------------
  // CAMERA / WEBCAM LOGIC
  // ----------------------------------------------------
  const startCamera = async () => {
    stopCamera();
    setCameraError(null);
    setCapturedImage(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Trình duyệt không hỗ trợ truy cập máy ảnh hoặc bị chặn quyền.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: cameraFacing,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      setCameraStream(stream);
      setIsCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.warn('Lỗi mở Camera:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Bạn đã từ chối cấp quyền truy cập Camera. Vui lòng cho phép trong cài đặt trình duyệt hoặc tải ảnh lên bên dưới.'
          : 'Không thể kết nối với Camera thiết bị. Bạn có thể sử dụng tính năng tải ảnh chụp sẵn từ thư viện.'
      );
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const handleSwitchCamera = () => {
    setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'));
    setTimeout(() => {
      startCamera();
    }, 100);
  };

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedImage(dataUrl);
    stopCamera();
  };

  const handleRetakePhoto = () => {
    setCapturedImage(null);
    startCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setCapturedImage(event.target.result);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
  };

  // ----------------------------------------------------
  // OCR & RECOGNITION CALL
  // ----------------------------------------------------
  const handleRecognize = async () => {
    let imageDataUrl = '';

    if (activeTab === 'draw') {
      const canvas = canvasRef.current;
      if (!canvas || !hasCanvasContent) {
        setError('Vui lòng vẽ công thức lên bảng trước khi nhận diện.');
        return;
      }
      imageDataUrl = canvas.toDataURL('image/png');
    } else {
      if (!capturedImage) {
        setError('Vui lòng chụp ảnh hoặc tải ảnh công thức từ máy ảnh.');
        return;
      }
      imageDataUrl = capturedImage;
    }

    setIsRecognizing(true);
    setError(null);

    try {
      const response = await fetch('/api/handwriting-ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imageDataUrl,
          sourceType: activeTab === 'draw' ? 'canvas' : 'camera',
        }),
      });

      const text = await response.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Máy chủ trả về kết quả không hợp lệ: ${text.slice(0, 100)}`);
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Không thể nhận diện công thức toán học.');
      }

      setRecognizedLatex(data.formula);
      setDetectedSymbols(data.detectedSymbols || []);
      setOcrNotes(data.notes || '');

      // Add to session history
      const newHistoryItem: RecognitionHistoryItem = {
        id: Date.now().toString(),
        latex: data.formula,
        sourceType: activeTab === 'draw' ? 'draw' : 'camera',
        thumbnailUrl: imageDataUrl,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        detectedSymbols: data.detectedSymbols || [],
      };
      setHistoryItems((prev) => [newHistoryItem, ...prev.slice(0, 14)]);
    } catch (err: any) {
      console.error('Lỗi nhận diện:', err);
      setError(err.message || 'Đã xảy ra lỗi khi gửi ảnh nhận diện.');
    } finally {
      setIsRecognizing(false);
    }
  };

  // KaTeX rendering helper
  const renderKaTeX = (mathString: string) => {
    if (!mathString) return { __html: '<span class="text-slate-500 italic">Chưa có công thức</span>' };
    try {
      return {
        __html: katex.renderToString(mathString, {
          displayMode: true,
          throwOnError: false,
        }),
      };
    } catch {
      return { __html: mathString };
    }
  };

  // Get formatted LaTeX string based on selected format
  const getFormattedLatex = () => {
    if (!recognizedLatex) return '';
    switch (formatMode) {
      case 'inline':
        return `$${recognizedLatex}$`;
      case 'display':
        return `\\[\n  ${recognizedLatex}\n\\]`;
      case 'equation':
        return `\\begin{equation}\n  ${recognizedLatex}\n\\end{equation}`;
      case 'raw':
      default:
        return recognizedLatex;
    }
  };

  const handleCopyLatex = async () => {
    const textToCopy = getFormattedLatex();
    if (!textToCopy) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsert = () => {
    const textToInsert = getFormattedLatex();
    if (!textToInsert) return;
    onInsertToEditor(textToInsert);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 shadow-md shadow-cyan-500/20 font-bold">
              ✍️
            </div>
            <div>
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                Nhận Diện Chữ Viết Tay & Camera OCR
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-normal">
                  Chụp ảnh & Bảng vẽ
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Phác thảo trên bảng vẽ hoặc chụp từ tập vở, bảng đen để dịch tức thì sang LaTeX / KaTeX
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {historyItems.length > 0 && (
              <button
                onClick={() => setShowHistory(!showHistory)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  showHistory
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Lịch sử ({historyItems.length})</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="px-5 py-2 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('draw')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'draw'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Bảng Vẽ Viết Tay (Draw Pad)</span>
            </button>

            <button
              onClick={() => setActiveTab('camera')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'camera'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Chụp Ảnh Camera / Tập Vở</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 hidden sm:flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>AI tự động chuẩn hóa dấu căn, phân số, tích phân & ma trận</span>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col lg:flex-row gap-5">
          
          {/* Left / Upper: Input Workspace (Canvas or Camera) */}
          <div className="flex-1 flex flex-col gap-3 min-h-[380px]">
            
            {/* Draw Pad Mode */}
            {activeTab === 'draw' && (
              <div className="flex-1 flex flex-col bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner relative">
                
                {/* Canvas Toolbar */}
                <div className="p-2 border-b border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-2">
                  
                  {/* Tools: Pen / Eraser */}
                  <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                    <button
                      onClick={() => setPenMode('pen')}
                      className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        penMode === 'pen'
                          ? 'bg-cyan-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Bút viết công thức"
                    >
                      <PenTool className="w-3 h-3" />
                      <span>Bút</span>
                    </button>
                    <button
                      onClick={() => setPenMode('eraser')}
                      className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        penMode === 'eraser'
                          ? 'bg-cyan-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Cục tẩy nét vẽ"
                    >
                      <Eraser className="w-3 h-3" />
                      <span>Tẩy</span>
                    </button>
                  </div>

                  {/* Stroke Size */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Nét:</span>
                    {[2, 4, 6, 8].map((size) => (
                      <button
                        key={size}
                        onClick={() => setStrokeWidth(size)}
                        className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold border transition-all ${
                          strokeWidth === size
                            ? 'bg-slate-700 text-cyan-400 border-cyan-500'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>

                  {/* Background Style Switcher */}
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-400 hidden sm:inline">Bảng:</span>
                    {[
                      { id: 'white', label: 'Trắng' },
                      { id: 'notebook', label: 'Ô ly' },
                      { id: 'dotgrid', label: 'Chấm' },
                      { id: 'blackboard', label: 'Bảng đen' },
                    ].map((bg) => (
                      <button
                        key={bg.id}
                        onClick={() => handleChangeBackground(bg.id as any)}
                        className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                          canvasBg === bg.id
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-medium'
                            : 'bg-slate-800/70 text-slate-400 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {bg.label}
                      </button>
                    ))}
                  </div>

                  {/* Undo / Redo / Clear */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleUndo}
                      disabled={historyStep <= 0}
                      className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 rounded transition-colors"
                      title="Hoàn tác (Undo)"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleRedo}
                      disabled={historyStep >= drawHistory.length - 1}
                      className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 rounded transition-colors"
                      title="Làm lại (Redo)"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleClearCanvas}
                      className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded transition-colors"
                      title="Xóa trắng bảng vẽ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Drawing Canvas Area */}
                <div className="flex-1 relative cursor-crosshair overflow-hidden touch-none">
                  <canvas
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-full block"
                  />

                  {!hasCanvasContent && (
                    <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-slate-500/60 p-4">
                      <PenTool className="w-10 h-10 mb-2 stroke-[1.25]" />
                      <p className="text-xs font-medium text-center">
                        Dùng chuột hoặc bút cảm ứng vẽ phác thảo công thức toán vào đây
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Hỗ trợ viết tay: phân số, tích phân, căn bậc n, ma trận, hệ phương trình...
                      </p>
                    </div>
                  )}
                </div>

                {/* Quick Presets Bar */}
                <div className="p-2 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between gap-2 overflow-x-auto text-[11px]">
                  <span className="text-slate-400 shrink-0 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" /> Mẫu nhanh:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleLoadPreset('integral')}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
                    >
                      ∫₀^∞ Tích phân Gauss
                    </button>
                    <button
                      onClick={() => handleLoadPreset('quadratic')}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
                    >
                      Nghiệm pt bậc 2
                    </button>
                    <button
                      onClick={() => handleLoadPreset('matrix')}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
                    >
                      Nhân ma trận 2x2
                    </button>
                    <button
                      onClick={() => handleLoadPreset('limit')}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors whitespace-nowrap"
                    >
                      lim(sinx/x)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Camera Snapshot Mode */}
            {activeTab === 'camera' && (
              <div className="flex-1 flex flex-col bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner relative">
                
                {/* Live Video / Captured Photo Display */}
                <div className="flex-1 relative flex items-center justify-center bg-black overflow-hidden min-h-[300px]">
                  {capturedImage ? (
                    <div className="relative w-full h-full flex items-center justify-center p-2">
                      <img
                        src={capturedImage}
                        alt="Captured formula"
                        className="max-h-full max-w-full object-contain rounded-lg shadow-lg border border-slate-800"
                      />
                      <div className="absolute top-4 right-4 flex items-center gap-2">
                        <button
                          onClick={handleRetakePhoto}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg shadow-lg backdrop-blur-sm transition-all"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Chụp lại</span>
                        </button>
                      </div>
                    </div>
                  ) : isCameraActive ? (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Viewfinder Target Box */}
                      <div className="absolute inset-8 sm:inset-14 border-2 border-dashed border-cyan-400/80 rounded-2xl pointer-events-none flex flex-col justify-between p-3 bg-cyan-950/10">
                        <div className="flex justify-between text-[11px] text-cyan-300 font-mono">
                          <span>[ KHUNG CÔNG THỨC ]</span>
                          <span>HD CAM</span>
                        </div>
                        <div className="text-center text-xs text-white/90 font-medium bg-black/60 py-1 px-3 rounded-full backdrop-blur-sm self-center">
                          Căn chỉnh công thức trên sách / vở vào giữa khung
                        </div>
                      </div>

                      {/* Camera Controls Overlay */}
                      <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-4 z-10">
                        <button
                          onClick={handleSwitchCamera}
                          className="p-2.5 bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-full backdrop-blur-sm transition-colors"
                          title="Đổi camera trước/sau"
                        >
                          <SwitchCamera className="w-4 h-4" />
                        </button>

                        <button
                          onClick={handleCaptureSnapshot}
                          className="w-14 h-14 bg-gradient-to-tr from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 rounded-full flex items-center justify-center shadow-xl shadow-cyan-500/30 ring-4 ring-white/20 active:scale-95 transition-all"
                          title="Chụp ảnh ngay"
                        >
                          <Camera className="w-6 h-6" />
                        </button>

                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="p-2.5 bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-full backdrop-blur-sm transition-colors"
                          title="Tải ảnh có sẵn từ máy"
                        >
                          <Upload className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400">
                      {cameraError ? (
                        <div className="max-w-md bg-rose-950/40 border border-rose-800/60 rounded-xl p-4 text-rose-200 text-xs mb-4">
                          <AlertCircle className="w-5 h-5 text-rose-400 mx-auto mb-2" />
                          <p className="font-semibold mb-1">Không thể khởi động Camera</p>
                          <p className="text-[11px] text-rose-300">{cameraError}</p>
                        </div>
                      ) : (
                        <Camera className="w-12 h-12 text-slate-600 mb-3 stroke-[1.25]" />
                      )}

                      <div className="flex flex-col sm:flex-row items-center gap-2">
                        <button
                          onClick={startCamera}
                          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg shadow-md shadow-cyan-500/20 transition-all"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Thử Lại Camera</span>
                        </button>

                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-all"
                        >
                          <Upload className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Tải Ảnh Chụp Sẵn Lên</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>
            )}

            {/* Recognize Action Button */}
            <div className="flex items-center justify-between gap-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span>
                  {activeTab === 'draw'
                    ? hasCanvasContent
                      ? 'Đã có nét vẽ sẵn sàng nhận diện'
                      : 'Hãy vẽ công thức vào bảng trên'
                    : capturedImage
                    ? 'Ảnh chụp đã sẵn sàng phân tích'
                    : 'Hãy chụp ảnh công thức cần dịch'}
                </span>
              </div>

              <button
                onClick={handleRecognize}
                disabled={isRecognizing || (activeTab === 'draw' ? !hasCanvasContent : !capturedImage)}
                className={`flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl transition-all ${
                  isRecognizing
                    ? 'bg-cyan-600/50 text-cyan-200 cursor-wait'
                    : (activeTab === 'draw' ? hasCanvasContent : capturedImage)
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 shadow-lg shadow-cyan-500/25'
                    : 'bg-slate-800/40 text-slate-500 border border-slate-800 cursor-not-allowed'
                }`}
              >
                {isRecognizing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Đang Nhận Diện Công Thức...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-slate-950 fill-slate-950" />
                    <span>Dịch Sang Mã LaTeX</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right / Lower: OCR KaTeX Result Panel */}
          <div className="w-full lg:w-[380px] flex flex-col gap-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
            
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold text-white">Kết Quả Nhận Diện KaTeX</span>
              </div>

              {/* Format Switcher */}
              <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                <button
                  onClick={() => setFormatMode('raw')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    formatMode === 'raw' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                  }`}
                  title="Mã thuần"
                >
                  Raw
                </button>
                <button
                  onClick={() => setFormatMode('inline')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    formatMode === 'inline' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                  }`}
                  title="Dạng trong dòng ($...$)"
                >
                  $...$
                </button>
                <button
                  onClick={() => setFormatMode('display')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    formatMode === 'display' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                  }`}
                  title="Dạng khối hiển thị (\[ ... \])"
                >
                  \[...\]
                </button>
              </div>
            </div>

            {/* KaTeX Live Math Preview Box */}
            <div className="flex-1 min-h-[140px] bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center justify-center overflow-x-auto text-white shadow-inner">
              {isRecognizing ? (
                <div className="flex flex-col items-center gap-2 text-slate-400 text-xs">
                  <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
                  <span>Đang xử lý mạng nơ-ron nhận dạng...</span>
                </div>
              ) : recognizedLatex ? (
                <div
                  className="katex-display-wrapper text-center text-lg max-w-full"
                  dangerouslySetInnerHTML={renderKaTeX(recognizedLatex)}
                />
              ) : (
                <div className="text-center text-slate-500 text-xs italic">
                  Vẽ hoặc chụp ảnh rồi nhấn &ldquo;Dịch Sang Mã LaTeX&rdquo; để xem công thức trực quan
                </div>
              )}
            </div>

            {/* LaTeX Code Box */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Mã nguồn LaTeX sinh ra:</span>
                <span className="font-mono text-[10px] text-cyan-400">{formatMode.toUpperCase()}</span>
              </div>
              <div className="relative">
                <textarea
                  value={getFormattedLatex()}
                  onChange={(e) => setRecognizedLatex(e.target.value)}
                  placeholder="Mã LaTeX sẽ hiển thị tại đây..."
                  rows={3}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 font-mono text-xs text-cyan-300 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>
            </div>

            {/* Detected Symbols & AI Notes */}
            {detectedSymbols.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-slate-400">Ký hiệu nhận diện:</span>
                {detectedSymbols.map((sym, idx) => (
                  <span
                    key={idx}
                    className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 text-cyan-300 rounded border border-slate-700"
                  >
                    {sym}
                  </span>
                ))}
              </div>
            )}

            {ocrNotes && (
              <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-lg text-[11px] text-slate-400 leading-relaxed">
                💡 <span className="text-slate-300">{ocrNotes}</span>
              </div>
            )}

            {/* Error banner if any */}
            {error && (
              <div className="p-2.5 bg-rose-950/40 border border-rose-800/60 rounded-lg text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Action Buttons: Copy & Insert */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={handleCopyLatex}
                disabled={!recognizedLatex}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl border transition-all ${
                  copied
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : recognizedLatex
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    : 'bg-slate-800/40 text-slate-500 border-slate-800 cursor-not-allowed'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                <span>{copied ? 'Đã sao chép!' : 'Copy LaTeX'}</span>
              </button>

              <button
                onClick={handleInsert}
                disabled={!recognizedLatex}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl transition-all ${
                  recognizedLatex
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                    : 'bg-slate-800/40 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span>Chèn Vào Editor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* History Drawer Overlay (if toggled) */}
        {showHistory && (
          <div className="p-4 border-t border-slate-800 bg-slate-950/95 max-h-48 overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300">
                Lịch sử nhận diện trong phiên ({historyItems.length})
              </span>
              <button
                onClick={() => setHistoryItems([])}
                className="text-[11px] text-slate-500 hover:text-rose-400 transition-colors"
              >
                Xóa lịch sử
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {historyItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setRecognizedLatex(item.latex);
                    setDetectedSymbols(item.detectedSymbols || []);
                  }}
                  className="flex items-center gap-2 p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg cursor-pointer transition-colors"
                >
                  <img
                    src={item.thumbnailUrl}
                    alt="Thumbnail"
                    className="w-10 h-10 object-contain bg-black rounded border border-slate-700"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono text-cyan-300 truncate">{item.latex}</div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-1">
                      <span>{item.sourceType === 'draw' ? '✍️ Vẽ' : '📸 Chụp'}</span>
                      <span>•</span>
                      <span>{item.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

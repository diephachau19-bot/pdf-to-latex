import { SampleDocument } from '../types';

/**
 * Creates high-resolution PNG data URL for sample documents using HTML5 Canvas
 */
function createExamSampleCanvas(): string {
  if (typeof document === 'undefined') {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
  }

  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1100;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 800, 1100);

  // Header
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 14px "Times New Roman", Times, serif';
  ctx.fillText('BỘ GIÁO DỤC VÀ ĐÀO TẠO', 50, 50);
  ctx.fillText('ĐỀ THI THAM KHẢO', 50, 72);

  ctx.fillText('KỲ THI TỐT NGHIỆP TRUNG HỌC PHỔ THÔNG', 440, 50);
  ctx.font = 'italic 13px "Times New Roman", Times, serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('Bài thi: TOÁN HỌC - Thời gian: 90 phút', 440, 72);

  // Divider
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(50, 92);
  ctx.lineTo(750, 92);
  ctx.stroke();

  // Question 1
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('Câu 35:', 50, 130);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('Cho hàm số f(x) liên tục trên ℝ thỏa mãn ∫₀¹ f(x)dx = 3 và ∫₁³ f(x)dx = -5.', 115, 130);
  ctx.fillText('Tính giá trị của tích phân I = ∫₀³ [2f(x) + 3x²] dx.', 115, 155);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('A.', 80, 190);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('I = 23.', 105, 190);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('B.', 240, 190);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('I = 31.', 265, 190);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('C.', 400, 190);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('I = -4.', 425, 190);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('D.', 560, 190);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('I = 19.', 585, 190);

  // Question 2
  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('Câu 36:', 50, 240);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('Trong không gian Oxyz, cho mặt cầu (S): x² + y² + z² - 2x + 4y - 6z - 11 = 0', 115, 240);
  ctx.fillText('và mặt phẳng (P): 2x - 2y + z + 5 = 0. Tìm khoảng cách d từ tâm mặt cầu (S) đến (P).', 115, 265);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('A.', 80, 300);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('d = 3.', 105, 300);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('B.', 240, 300);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('d = 14/3.', 265, 300);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('C.', 400, 300);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('d = 5.', 425, 300);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('D.', 560, 300);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('d = 4.', 585, 300);

  // Question 3
  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('Câu 37:', 50, 350);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('Cho số phức z thỏa mãn |z - 1 + 2i| = 2. Tập hợp điểm biểu diễn số phức w = (1 + i√3)z + 2', 115, 350);
  ctx.fillText('trong mặt phẳng phức Oxy là một đường tròn có bán kính R bằng bao nhiêu?', 115, 375);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('A.', 80, 410);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('R = 4.', 105, 410);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('B.', 240, 410);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('R = 2.', 265, 410);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('C.', 400, 410);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('R = 8.', 425, 410);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('D.', 560, 410);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('R = 2√3.', 585, 410);

  // Question 4
  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('Câu 38:', 50, 460);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('Cho hình chóp S.ABC có đáy ABC là tam giác vuông cân tại B, AB = a.', 115, 460);
  ctx.fillText('Cạnh bên SA vuông góc với mặt phẳng đáy và SA = a√2. Thể tích khối chóp S.ABC là:', 115, 485);

  // Draw pyramid wireframe
  ctx.save();
  ctx.translate(480, 520);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.moveTo(100, 20); // S
  ctx.lineTo(20, 130); // A
  ctx.lineTo(180, 130); // C
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(100, 20);
  ctx.lineTo(100, 130); // S to B
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([3, 3]);
  ctx.moveTo(20, 130);
  ctx.lineTo(100, 130);
  ctx.lineTo(180, 130);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = 'bold 13px "Times New Roman", Times, serif';
  ctx.fillText('S', 95, 12);
  ctx.fillText('A', 5, 135);
  ctx.fillText('B', 95, 145);
  ctx.fillText('C', 185, 135);
  ctx.restore();

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('A.', 80, 540);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('V = (a³√2)/6.', 105, 540);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('B.', 80, 580);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('V = (a³√2)/2.', 105, 580);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('C.', 80, 620);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('V = (a³√2)/3.', 105, 620);

  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('D.', 80, 660);
  ctx.font = '15px "Times New Roman", Times, serif';
  ctx.fillText('V = a³/6.', 105, 660);

  return canvas.toDataURL('image/png', 0.95);
}

function createPaperSampleCanvas(): string {
  if (typeof document === 'undefined') {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
  }

  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1100;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 800, 1100);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px "Times New Roman", Times, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Optimal Attention-Based Neural Networks', 400, 60);

  ctx.font = 'italic 14px "Times New Roman", Times, serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('Nguyen Van A, Tran Thi B, Le Quang C', 400, 88);

  ctx.font = '12px "Times New Roman", Times, serif';
  ctx.fillStyle = '#64748b';
  ctx.fillText('Department of Computer Science, VNU University of Engineering and Technology', 400, 110);

  // Divider
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, 125);
  ctx.lineTo(720, 125);
  ctx.stroke();

  // Abstract
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px "Times New Roman", Times, serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('Abstract—', 80, 155);
  ctx.font = '13px "Times New Roman", Times, serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('In this paper, we formulate the self-attention mechanism under stochastic gradient dynamics.', 150, 155);
  ctx.fillText('We propose a novel loss function combining cross-entropy with Frobenius regularization.', 80, 175);

  // Section 1
  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('I. MATHEMATICAL FORMULATION', 80, 220);
  ctx.font = '14px "Times New Roman", Times, serif';
  ctx.fillStyle = '#1e293b';
  ctx.fillText('Given input sequence representations X ∈ ℝ^(N × d), the query, key, and value projections are:', 80, 245);

  ctx.font = 'italic 16px "Times New Roman", Times, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Q = X W_Q,    K = X W_K,    V = X W_V', 400, 285);
  ctx.textAlign = 'right';
  ctx.font = '14px "Times New Roman", Times, serif';
  ctx.fillText('(1)', 720, 285);

  ctx.textAlign = 'left';
  ctx.fillText('The scaled dot-product attention matrix A ∈ ℝ^(N × N) is computed as follows:', 80, 325);

  ctx.font = 'italic 16px "Times New Roman", Times, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Attention(Q, K, V) = softmax( (Q K^T) / √d_k ) V', 400, 365);
  ctx.textAlign = 'right';
  ctx.font = '14px "Times New Roman", Times, serif';
  ctx.fillText('(2)', 720, 365);

  ctx.textAlign = 'left';
  ctx.fillText('We define the regularized objective function ℒ(θ) with weight decay λ > 0:', 80, 410);

  ctx.font = 'italic 16px "Times New Roman", Times, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ℒ(θ) = - (1/M) ∑ log P(y_i | x_i; θ) + (λ/2) ∑ ||W_l||_F²', 400, 455);
  ctx.textAlign = 'right';
  ctx.font = '14px "Times New Roman", Times, serif';
  ctx.fillText('(3)', 720, 455);

  // Section 2
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('II. EXPERIMENTAL RESULTS', 80, 510);

  // Table
  ctx.save();
  ctx.translate(100, 540);
  ctx.font = 'bold 13px "Times New Roman", Times, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TABLE I: PERFORMANCE COMPARISON ON BENCHMARK DATASETS', 300, 20);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(600, 32);
  ctx.stroke();

  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.lineTo(600, 58);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Times New Roman", Times, serif';
  ctx.fillText('Model', 20, 50);
  ctx.fillText('Parameters (M)', 180, 50);
  ctx.fillText('Accuracy (%)', 340, 50);
  ctx.fillText('F1-Score', 480, 50);

  ctx.font = '13px "Times New Roman", Times, serif';
  ctx.fillText('Baseline Transformer', 20, 80);
  ctx.fillText('110.2', 180, 80);
  ctx.fillText('84.32 ± 0.12', 340, 80);
  ctx.fillText('0.824', 480, 80);

  ctx.fillText('Sparse Attention Net', 20, 108);
  ctx.fillText('85.4', 180, 108);
  ctx.fillText('86.15 ± 0.08', 340, 108);
  ctx.fillText('0.849', 480, 108);

  ctx.font = 'bold 13px "Times New Roman", Times, serif';
  ctx.fillText('Ours (Proposed)', 20, 136);
  ctx.fillText('78.6', 180, 136);
  ctx.fillText('89.47 ± 0.05', 340, 136);
  ctx.fillText('0.887', 480, 136);

  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.lineTo(600, 150);
  ctx.stroke();
  ctx.restore();

  return canvas.toDataURL('image/png', 0.95);
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'sample-math-exam',
    title: 'Đề Thi Thử Tốt Nghiệp THPT - Môn Toán (Câu 35 - 40)',
    category: 'Đề thi THPT',
    description: 'Đề thi trắc nghiệm Toán chuẩn với tích phân, hệ phương trình, số phức và hình học không gian Oxyz.',
    pageCount: 1,
    tags: ['Tích phân', 'Số phức', 'Hình Oxyz', 'Trắc nghiệm A/B/C/D'],
    pages: [createExamSampleCanvas()],
    defaultLatex: `\\documentclass[12pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[vietnamese]{babel}
\\usepackage[T5]{fontenc}
\\usepackage{amsmath,amssymb,amsfonts}
\\usepackage{tikz}
\\usepackage{tkz-tab}
\\usepackage{pgfplots}
\\pgfplotsset{compat=1.18}
\\usepackage{enumitem}
\\usepackage{tabularx}
\\usepackage{fancyhdr}
\\usepackage{geometry}
\\geometry{a4paper, margin=1.8cm, top=2cm, bottom=2cm}

% Định nghĩa môi trường bài tập & lời giải chuẩn đề thi Việt Nam
\\newcounter{cauhoi}
\\newcommand{\\cauthpt}{\\stepcounter{cauhoi}\\noindent\\textbf{Câu \\arabic{cauhoi}:\\ }}

\\newcommand{\\choice}[4]{%
  \\vspace{1mm}\\par\\noindent%
  \\begin{tabularx}{\\linewidth}{XXXX}
    \\textbf{A.} #1 & \\textbf{B.} #2 & \\textbf{C.} #3 & \\textbf{D.} #4
  \\end{tabularx}%
  \\vspace{1mm}%
}

\\newcommand{\\loigiai}[1]{%
  \\par\\noindent\\textit{\\textbf{Lời giải:}} #1\\par\\vspace{2mm}%
}

\\begin{document}

\\begin{center}
  \\textbf{\\large BỘ GIÁO DỤC VÀ ĐÀO TẠO} \\hfill \\textbf{\\large KỲ THI TỐT NGHIỆP TRUNG HỌC PHỔ THÔNG}\\\\
  \\textbf{ĐỀ THI CHÍNH THỨC} \\hfill \\textit{Bài thi: TOÁN HỌC --- Thời gian làm bài: 90 phút}
\\end{center}
\\hrule
\\vspace{0.4cm}

\\cauthpt Cho hàm số $f(x)$ liên tục trên $\\mathbb{R}$ thỏa mãn $\\int_{0}^{1} f(x)\\,dx = 3$ và $\\int_{1}^{3} f(x)\\,dx = -5$. Tính giá trị của tích phân $I = \\int_{0}^{3} [2f(x) + 3x^2]\\,dx$.
\\choice{$I = 23$}{$I = 31$}{$I = -4$}{$I = 19$}
\\loigiai{Ta có $\\int_{0}^{3} f(x)\\,dx = \\int_{0}^{1} f(x)\\,dx + \\int_{1}^{3} f(x)\\,dx = 3 + (-5) = -2$. Khi đó $I = 2\\int_{0}^{3} f(x)\\,dx + \\int_{0}^{3} 3x^2\\,dx = 2(-2) + [x^3]_{0}^{3} = -4 + 27 = 23$. \\textbf{Chọn A.}}

\\cauthpt Trong không gian $Oxyz$, cho mặt cầu $(S): x^2 + y^2 + z^2 - 2x + 4y - 6z - 11 = 0$ và mặt phẳng $(P): 2x - 2y + z + 5 = 0$. Tìm khoảng cách $d$ từ tâm mặt cầu $(S)$ đến mặt phẳng $(P)$.
\\choice{$d = 3$}{$d = \\dfrac{14}{3}$}{$d = 5$}{$d = 4$}
\\loigiai{Mặt cầu $(S)$ có tâm $I(1; -2; 3)$. Khoảng cách $d(I, (P)) = \\dfrac{|2(1) - 2(-2) + 3 + 5|}{\\sqrt{2^2 + (-2)^2 + 1^2}} = \\dfrac{|2+4+3+5|}{3} = \\dfrac{14}{3}$. \\textbf{Chọn B.}}

\\cauthpt Cho hình chóp $S.ABC$ có đáy $ABC$ là tam giác vuông cân tại $B$, $AB = a$. Cạnh bên $SA \\perp (ABC)$ và $SA = a\\sqrt{2}$. Thể tích khối chóp $S.ABC$ là:
\\begin{center}
\\begin{tikzpicture}[scale=0.85, line join=round, line cap=round]
  \\coordinate (A) at (0,0);
  \\coordinate (B) at (1.6,-1.2);
  \\coordinate (C) at (4.5,0);
  \\coordinate (S) at (0,3.5);
  
  \\draw[thick] (S)--(A)--(B)--(C)--(S)--(B);
  \\draw[dashed, thin] (A)--(C);
  
  \\node[above] at (S) {$S$};
  \\node[left] at (A) {$A$};
  \\node[below] at (B) {$B$};
  \\node[right] at (C) {$C$};
  
  \\draw (0.3,0) arc (0:90:0.3);
  \\fill (0.1,0.1) circle (1pt);
\\end{tikzpicture}
\\end{center}
\\choice{$V = \\dfrac{a^3\\sqrt{2}}{6}$}{$V = \\dfrac{a^3\\sqrt{2}}{2}$}{$V = \\dfrac{a^3\\sqrt{2}}{3}$}{$V = \\dfrac{a^3}{6}$}
\\loigiai{Diện tích đáy $S_{ABC} = \\dfrac{1}{2} a^2$. Thể tích $V = \\dfrac{1}{3} S_{ABC} \\cdot SA = \\dfrac{1}{3} \\left(\\dfrac{1}{2} a^2\\right) a\\sqrt{2} = \\dfrac{a^3\\sqrt{2}}{6}$. \\textbf{Chọn A.}}

\\cauthpt Cho số phức $z$ thỏa mãn $|z - 1 + 2i| = 2$. Tập hợp điểm biểu diễn số phức $w = (1 + i\\sqrt{3})z + 2$ trong mặt phẳng phức $Oxy$ là một đường tròn có bán kính $R$ bằng:
\\choice{$R = 4$}{$R = 2$}{$R = 8$}{$R = 2\\sqrt{3}$}
\\loigiai{Ta có $w - 2 = (1+i\\sqrt{3})z \\Leftrightarrow w - 2 - (1+i\\sqrt{3})(1-2i) = (1+i\\sqrt{3})(z - 1 + 2i)$. Lấy môđun hai vế: $|w - (2 + (1+i\\sqrt{3})(1-2i))| = |1+i\\sqrt{3}| \\cdot |z - 1 + 2i| = 2 \\cdot 2 = 4$. Do đó $R = 4$. \\textbf{Chọn A.}}

\\vspace{0.4cm}
\\begin{center}
  \\textbf{\\large BẢNG ĐÁP ÁN THAM KHẢO}\\\\[2mm]
  \\begin{tabular}{|c|c||c|c||c|c||c|c|}
    \\hline
    \\textbf{Câu} & \\textbf{Đ/A} & \\textbf{Câu} & \\textbf{Đ/A} & \\textbf{Câu} & \\textbf{Đ/A} & \\textbf{Câu} & \\textbf{Đ/A} \\\\
    \\hline
    1 & \\textbf{A} & 2 & \\textbf{B} & 3 & \\textbf{A} & 4 & \\textbf{A} \\\\
    \\hline
  \\end{tabular}
\\end{center}

\\end{document}`,
  },
  {
    id: 'sample-ai-paper',
    title: 'Bài Báo AI - Deep Learning & Matrix Optimization',
    category: 'Bài báo Khoa học',
    description: 'Trích đoạn bài báo IEEE/ArXiv với hệ thống công thức ma trận, hàm mất mát và bảng so sánh Benchmark.',
    pageCount: 1,
    tags: ['IEEE', 'Machine Learning', 'Loss Function', 'Booktabs Table'],
    pages: [createPaperSampleCanvas()],
    defaultLatex: `\\documentclass[conference]{IEEEtran}
\\usepackage[utf8]{inputenc}
\\usepackage{amsmath,amssymb,amsfonts}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{hyperref}

\\title{Optimal Attention-Based Neural Networks}
\\author{
  \\IEEEauthorblockN{Nguyen Van A, Tran Thi B, Le Quang C}\\\\
  \\IEEEauthorblockA{Department of Computer Science, VNU University of Engineering and Technology}
}

\\begin{document}
\\maketitle

\\begin{abstract}
In this paper, we formulate the self-attention mechanism under stochastic gradient dynamics. We propose a novel loss function combining cross-entropy with Frobenius regularization.
\\end{abstract}

\\section{Mathematical Formulation}
Given input sequence representations $X \\in \\mathbb{R}^{N \\times d}$, the query, key, and value projections are:
\\begin{equation}
  Q = X W_Q, \\quad K = X W_K, \\quad V = X W_V
\\end{equation}

The scaled dot-product attention matrix $A \\in \\mathbb{R}^{N \\times N}$ is computed as:
\\begin{equation}
  \\text{Attention}(Q, K, V) = \\text{softmax}\\left( \\frac{Q K^T}{\\sqrt{d_k}} \\right) V
\\end{equation}

We define the regularized objective function $\\mathcal{L}(\\theta)$ with weight decay $\\lambda > 0$:
\\begin{equation}
  \\mathcal{L}(\\theta) = -\\frac{1}{M} \\sum_{i=1}^{M} \\log P(y_i \\mid x_i; \\theta) + \\frac{\\lambda}{2} \\sum_{l=1}^{L} \\|W_l\\|_F^2
\\end{equation}

\\section{Experimental Results}

\\begin{table}[htbp]
\\centering
\\caption{Performance Comparison on Benchmark Datasets}
\\label{tab:benchmark}
\\begin{tabular}{lccc}
\\toprule
\\textbf{Model} & \\textbf{Parameters (M)} & \\textbf{Accuracy (\\%)} & \\textbf{F1-Score} \\\\
\\midrule
Baseline Transformer & 110.2 & $84.32 \\pm 0.12$ & 0.824 \\\\
Sparse Attention Net & 85.4  & $86.15 \\pm 0.08$ & 0.849 \\\\
\\textbf{Ours (Proposed)} & \\textbf{78.6}  & $\\mathbf{89.47 \\pm 0.05}$ & \\mathbf{0.887} \\\\
\\bottomrule
\\end{tabular}
\\end{table}

\\end{document}`,
  },
];

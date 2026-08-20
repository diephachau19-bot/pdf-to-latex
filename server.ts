import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

/**
 * Resilient Gemini caller with automatic multi-model failover and precise quota retry-after delay handling
 */
async function callGeminiWithFallback(contents: any, preferredModel = 'gemini-3.1-flash-lite') {
  const candidateModels = [preferredModel, 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-flash-latest'].filter(
    (m, i, arr) => arr.indexOf(m) === i
  );
  let lastError: any = null;

  // Perform up to 2 passes across candidate models
  for (let pass = 1; pass <= 2; pass++) {
    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
        });
        return response;
      } catch (err: any) {
        lastError = err;
        const errMsg = String(err?.message || '');
        const isRateLimit =
          err?.status === 429 ||
          err?.code === 429 ||
          errMsg.includes('429') ||
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('Quota exceeded');

        // If client-side bad request (400), don't keep cycling models
        if (err?.status === 400 || err?.code === 400) {
          throw err;
        }

        // Brief delay before trying next model in list
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    if (pass < 2) {
      // Check if Gemini returned a specific retry delay (e.g. "Please retry in 9.139s")
      const errMsg = String(lastError?.message || '');
      const retryMatch = errMsg.match(/retry in (\d+(?:\.\d+)?)s/i);
      let waitTimeMs = 4000;
      if (retryMatch && retryMatch[1]) {
        waitTimeMs = Math.ceil(parseFloat(retryMatch[1])) * 1000 + 500;
      }
      await new Promise((r) => setTimeout(r, waitTimeMs));
    }
  }

  const errMsg = String(lastError?.message || '');
  if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('Quota exceeded')) {
    const retryMatch = errMsg.match(/retry in (\d+(?:\.\d+)?)s/i);
    const secs = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) : 8;
    throw new Error(`Hệ thống AI đang tạm thời đạt giới hạn tần suất yêu cầu (Rate Limit 429). Vui lòng đợi ${secs} giây rồi thử lại.`);
  }

  throw lastError || new Error('Không thể kết nối đến Gemini AI');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for PDF/Image base64 payloads
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Helper to safely format image/pdf for Gemini inlineData
  const formatPartFromDataUrl = (imgString: string) => {
    if (!imgString) return null;

    // Check if it's an SVG data URI
    if (imgString.startsWith('data:image/svg+xml')) {
      let svgContent = '';
      try {
        if (imgString.includes(';base64,')) {
          const b64 = imgString.split(';base64,')[1];
          svgContent = Buffer.from(b64, 'base64').toString('utf-8');
        } else {
          const raw = imgString.replace(/^data:image\/svg\+xml(?:;[^,]*)?,/, '');
          svgContent = decodeURIComponent(raw);
        }
        return {
          text: `[VECTOR GRAPHIC DOCUMENT PAGE CONTENT - SVG FORMAT]:\n${svgContent}\nPlease transcribe all mathematical formulas, questions, diagrams, and text into standard compilable LaTeX.`,
        };
      } catch (e) {
        console.error('Error decoding SVG dataUrl:', e);
      }
    }

    // Standard raster data URL: data:image/png;base64,.....
    let mimeType = 'image/png';
    let base64Data = imgString;

    if (imgString.startsWith('data:')) {
      const commaIndex = imgString.indexOf(',');
      if (commaIndex !== -1) {
        const header = imgString.substring(0, commaIndex);
        const data = imgString.substring(commaIndex + 1);

        const mimeMatch = header.match(/data:([^;]+)/);
        if (mimeMatch) {
          mimeType = mimeMatch[1];
        }
        base64Data = data;
      }
    }

    // Clean whitespace/newlines from base64 string
    base64Data = base64Data.replace(/\s+/g, '');

    return {
      inlineData: {
        mimeType: mimeType === 'image/svg+xml' ? 'image/png' : mimeType,
        data: base64Data,
      },
    };
  };

  // Document Preamble builder for multi-page assembly
  function buildPreamble(templateType: string, title = 'Tài Liệu LaTeX', examSettings?: any): string {
    switch (templateType) {
      case 'vietnam_exam':
      case 'exam':
        const format = examSettings?.format || 'standard';
        const twoCol = examSettings?.twoColumns ? '[12pt,a4paper,twocolumn]' : '[12pt,a4paper]';
        const school = examSettings?.schoolName || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO';
        const examTitle = examSettings?.examName || title || 'ĐỀ THI THỬ TỐT NGHIỆP THPT';
        const subject = examSettings?.subject || 'Môn: TOÁN HỌC';
        const duration = examSettings?.duration || 'Thời gian làm bài: 90 phút';

        return `\\documentclass${twoCol}{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T5,T1]{fontenc}
\\usepackage[vietnamese,english]{babel}
\\usepackage{amsmath,amssymb,amsfonts,amsthm}
\\usepackage{geometry}
\\geometry{top=1.8cm, bottom=1.8cm, left=1.8cm, right=1.8cm}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{tabularx}
\\usepackage{enumitem}
\\usepackage{tcolorbox}
\\usepackage{fancyhdr}
\\usepackage{tikz}
\\usetikzlibrary{calc,angles,quotes,intersections,patterns,arrows.meta,decorations.pathreplacing}
\\usepackage{pgfplots}
\\pgfplotsset{compat=1.18}
\\usepackage{tkz-tab}
\\usepackage{hyperref}
\\hypersetup{colorlinks=true, linkcolor=blue, citecolor=blue, urlcolor=blue}

% Định nghĩa môi trường cho Đề thi Việt Nam
\\newcommand{\\choice}[4]{%
  \\begin{enumerate}[label=\\textbf{\\Alph*.},leftmargin=1.8cm,itemsep=2pt,topsep=2pt]
    \\begin{tabularx}{\\linewidth}{XXXX}
      \\item #1 & \\item #2 & \\item #3 & \\item #4
    \\end{tabularx}
  \\end{enumerate}
}
\\newenvironment{ex}{\\par\\noindent\\textbf{Câu \\refstepcounter{excounter}\\theexcounter.} }{\\par\\vspace{0.3cm}}
\\newcounter{excounter}
\\newcommand{\\loigiai}[1]{\\par\\noindent\\textbf{\\color{blue}Lời giải chi tiết:}\\\\ #1\\par}
\\newcommand{\\choiceTF}[4]{\\begin{enumerate}[label=\\textbf{\\alph*)},leftmargin=1.5cm] \\item #1 \\item #2 \\item #3 \\item #4 \\end{enumerate}}

\\begin{document}

% Tiêu đề đề thi chuẩn Bộ GD&ĐT
\\noindent
\\begin{tabularx}{\\linewidth}{@{}Xr@{}}
\\textbf{${school}} & \\textbf{${examTitle}} \\\\
\\textbf{TRƯỜNG THPT CHUYÊN} & \\textit{${subject}} \\\\
\\textit{(Đề thi có đầy đủ câu hỏi \\& lời giải)} & \\textit{${duration}} \\\\
\\end{tabularx}
\\vspace{0.2cm}
\\hrule
\\vspace{0.4cm}
`;
      case 'beamer':
        return `\\documentclass{beamer}
\\usepackage[utf8]{inputenc}
\\usepackage[T5,T1]{fontenc}
\\usepackage[vietnamese,english]{babel}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{tikz}
\\usetheme{Madrid}

\\title{${title}}
\\author{}
\\date{\\today}

\\begin{document}
\\frame{\\titlepage}
`;
      case 'ieee':
        return `\\documentclass[conference]{IEEEtran}
\\usepackage[utf8]{inputenc}
\\usepackage[T5,T1]{fontenc}
\\usepackage[vietnamese,english]{babel}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{cite}
\\usepackage{hyperref}

\\title{${title}}
\\author{\\IEEEauthorblockN{Author}}

\\begin{document}
\\maketitle
`;
      case 'thesis':
        return `\\documentclass[12pt,a4paper,oneside]{report}
\\usepackage[utf8]{inputenc}
\\usepackage[T5,T1]{fontenc}
\\usepackage[vietnamese,english]{babel}
\\usepackage{amsmath,amssymb,amsfonts,amsthm}
\\usepackage{geometry}
\\geometry{top=2.5cm, bottom=2.5cm, left=3cm, right=2cm}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{fancyhdr}
\\usepackage{hyperref}

\\title{${title}}
\\author{}
\\date{\\today}

\\begin{document}
\\maketitle
`;
      default: // article
        return `\\documentclass[12pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T5,T1]{fontenc}
\\usepackage[vietnamese,english]{babel}
\\usepackage{amsmath,amssymb,amsfonts,amsthm}
\\usepackage{geometry}
\\geometry{top=2.5cm, bottom=2.5cm, left=2.5cm, right=2.5cm}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{tabularx}
\\usepackage{tikz}
\\usetikzlibrary{calc,angles,quotes,intersections,patterns,arrows.meta}
\\usepackage{pgfplots}
\\pgfplotsset{compat=1.18}
\\usepackage{hyperref}
\\hypersetup{colorlinks=true, linkcolor=blue, citecolor=blue, urlcolor=blue}

\\title{${title}}
\\author{}
\\date{\\today}

\\begin{document}
\\maketitle
`;
    }
  }

  // API to convert PDF pages / images to standard LaTeX (High-speed Parallel Pipeline)
  app.post('/api/convert-latex', async (req, res) => {
    try {
      const {
        images, // Array of base64 images (data URLs or raw base64)
        templateType = 'article', // 'article' | 'exam' | 'vietnam_exam' | 'beamer' | 'ieee' | 'snippet' | 'thesis'
        language = 'vi', // 'vi' | 'en' | 'auto'
        fullDocument = true, // full compilable document with preamble or just snippet
        includeTikz = true,
        customInstructions = '',
        documentTitle = 'Tài Liệu LaTeX',
        examSettings = null,
      } = req.body;

      if (!images || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ error: 'Vui lòng cung cấp ít nhất một hình ảnh trang PDF hoặc ảnh cắt.' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên server.' });
      }

      // Unified Multimodal Conversion:
      // We package all pages into ONE SINGLE Gemini API request.
      const parts: any[] = [];

      for (let i = 0; i < images.length; i++) {
        const pagePart = formatPartFromDataUrl(images[i]);
        if (pagePart) {
          parts.push({ text: `\n=== [TRANG TÀI LIỆU SỐ ${i + 1} / ${images.length}] ===` });
          parts.push(pagePart);
        }
      }

      if (parts.length === 0) {
        return res.status(400).json({ error: 'Không thể xử lý hình ảnh của các trang đã chọn.' });
      }

      let examSpecificPrompt = '';
      if (templateType === 'vietnam_exam' || templateType === 'exam' || examSettings) {
        const format = examSettings?.format || 'standard';
        const outputMode = examSettings?.outputMode || 'both';
        const tikzGeom = examSettings?.enableTikzGeometry !== false;
        const tkzTab = examSettings?.enableTkzTab !== false;
        const matrixAns = examSettings?.includeAnswerMatrix !== false;

        examSpecificPrompt = `
VIETNAMESE EXAM & EDUCATION TRANSCRIPTION RULES:
1. Question Format:
   ${format === 'ex_test' ? '- Format each question with \\begin{ex} ... \\choice{Phương án A}{Phương án B}{Phương án C}{Phương án D} \\loigiai{Lời giải chi tiết...} \\end{ex}' : '- Format questions clearly with \\textbf{Câu X.} and multiple choice options with \\textbf{A.}, \\textbf{B.}, \\textbf{C.}, \\textbf{D.}'}
2. Diagram & Geometry Coding (TikZ):
   ${tikzGeom ? '- Whenever a geometry figure (tam giác, hình chóp S.ABCD, hình lăng trụ, nón, trụ, cầu, góc, đường tròn) is present, transcribe it into standard, fully compilable \\begin{tikzpicture} ... \\end{tikzpicture} with TikZ coordinates rather than skipping it!' : '- Represent figures clearly.'}
3. Table of Variations (Bảng biến thiên):
   ${tkzTab ? '- If a table of variations / dấu đạo hàm (bảng biến thiên x, y\', y) is shown, transcribe it using \\begin{tikzpicture} \\tkzTabInit... \\tkzTabLine... \\tkzTabVar... \\end{tikzpicture} or standard TikZ matrix/tabular!' : '- Format variation tables with clean tabular.'}
4. Separation & Output Mode:
   ${outputMode === 'questions_only' ? '- Output ONLY the exam questions and multiple-choice options. OMIT all detailed solutions (for student test handout).' : outputMode === 'solutions_only' ? '- Focus on detailed step-by-step solutions for each question with bold headings.' : '- Provide both exam questions, choices, and detailed solutions.'}
5. Answer Key Matrix:
   ${matrixAns ? '- At the very end of the document, generate a clean 10-column Answer Key Table: \\begin{center}\\textbf{BẢNG ĐÁP ÁN TRẮC NGHIỆM}\\\\ \\begin{tabular}{|c|c|c|c|c|c|c|c|c|c|} ... \\end{tabular}\\end{center}' : ''}
`;
      }

      const promptText = `
You are an expert LaTeX and Scientific Document Typesetting Specialist.
Transcribe the provided ${images.length} document page(s) into STANDARD, COMPILABLE LaTeX CODE.

CRITICAL REQUIREMENTS:
1. Mathematical Accuracy: Transcribe every equation, formula, matrix, integral, summation, and symbol with 100% precision.
   Use standard AMS-LaTeX environments (align*, equation, cases, pmatrix). Use \\[ ... \\] for display math and $ ... $ for inline math.
2. Vietnamese Language: Transcribe Vietnamese diacritics faithfully with proper packages.
3. Tables: Use clean \\begin{table} with \\begin{tabular} and booktabs (\\toprule, \\midrule, \\bottomrule).
4. Multi-Page Structure:
   - For page 1, page 2, ... transcribe all pages sequentially.
   - Separate each page with \`% ==================== TRANG X ====================\` and \\newpage.
5. Target Document Style: ${templateType.toUpperCase()}.
${examSpecificPrompt}
6. Complete Document Structure:
   ${fullDocument && templateType !== 'snippet' ? '- Include complete document preamble with all necessary packages (amsmath, amssymb, tikz, tkz-tab, pgfplots, babel vietnamese, inputenc utf8, fontenc T5, geometry), \\begin{document} and \\end{document}.' : '- Output ONLY the clean body content.'}
${customInstructions ? `7. Custom Instruction: ${customInstructions}` : ''}

Output ONLY the LaTeX code inside a \`\`\`latex ... \`\`\` code block.
`;

      parts.push({ text: promptText });

      const response = await callGeminiWithFallback({ parts }, 'gemini-3.1-flash-lite');
      const text = response.text || '';
      let latexCode = text;
      const match = text.match(/```(?:latex|tex)?\s*([\s\S]*?)\s*```/i);
      if (match) {
        latexCode = match[1].trim();
      }

      // If snippet requested and preamble was generated, strip preamble
      if (!fullDocument || templateType === 'snippet') {
        if (latexCode.includes('\\begin{document}')) {
          const docBody = latexCode.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
          if (docBody) {
            latexCode = docBody[1].trim();
          }
        }
      }

      return res.json({
        latex: latexCode,
        pageCount: images.length,
        templateType,
      });
    } catch (error: any) {
      console.error('Error converting PDF to LaTeX:', error);
      res.status(500).json({
        error: error.message || 'Đã xảy ra lỗi trong quá trình chuyển đổi PDF sang LaTeX.',
      });
    }
  });

  // Dedicated Vietnam Exam & TikZ Tools Endpoint
  app.post('/api/exam-tools', async (req, res) => {
    try {
      const { action, latex, image, options } = req.body;

      if (!action) {
        return res.status(400).json({ error: 'Thiếu tham số action trong yêu cầu.' });
      }

      if (action === 'convert_to_tikz') {
        // Convert diagram image or math description to pure TikZ / tkz-tab
        const parts: any[] = [];
        if (image) {
          const part = formatPartFromDataUrl(image);
          if (part) parts.push(part);
        }

        const prompt = `
You are an expert LaTeX TikZ and Geometric Graphics Specialist for Vietnamese Math & Science.
Your goal is to produce 100% COMPILABLE, ELEGANT TikZ or tkz-tab or pgfplots code for the provided geometry figure, function graph, or variation table.

Instructions:
1. Geometry (Hình học phẳng / Hình học không gian):
   - Use standard \\begin{tikzpicture}[scale=1,>=stealth,line join=round,line cap=round] ... \\end{tikzpicture}
   - For 3D shapes (hình chóp, hình lăng trụ, nón, trụ, cầu): use dashed lines (dashed) for hidden edges, solid lines for visible edges.
   - Add clear node labels for vertices (A, B, C, D, S, O, H...) and right-angle marks.
2. Function Graphs (Đồ thị hàm số):
   - Use \\begin{tikzpicture} with pgfplots (\\begin{axis}[...]) or standard TikZ \\draw[domain=...] with axes, grid, asymptote dashed lines, and vertex coordinates.
3. Tables of Variation (Bảng biến thiên):
   - Use \\begin{tikzpicture} \\tkzTabInit[lgt=1.5,espcl=2.5]{$x$/1,$y'$/1,$y$/2}{$-\\infty$,$x_1$,$x_2$,$+\\infty$} \\tkzTabLine{,+,$0$,-,$0$,+,} \\tkzTabVar{-/$-\\infty$,+/$y_1$,-/$y_2$,+/$+\\infty$} \\end{tikzpicture}
   - Or standard clean TikZ tabular matrix.

Input Details / Current Context:
${latex ? `Current LaTeX snippet: \n${latex}` : ''}
${options?.description ? `Diagram description: ${options.description}` : ''}

Output ONLY the \\begin{tikzpicture} ... \\end{tikzpicture} code inside a \`\`\`latex ... \`\`\` code block, along with a short 2-sentence explanation in Vietnamese.
`;
        parts.push({ text: prompt });
        const response = await callGeminiWithFallback({ parts }, 'gemini-3.1-flash-lite');
        const text = response.text || '';
        let tikzCode = text;
        const codeMatch = text.match(/```(?:latex|tex)?\s*([\s\S]*?)\s*```/i);
        if (codeMatch) {
          tikzCode = codeMatch[1].trim();
        }

        return res.json({
          tikz: tikzCode,
          fullResponse: text,
        });
      }

      if (action === 'extract_answer_matrix') {
        // Extract 1.A 2.B 3.C ... from LaTeX and build answer table
        if (!latex) {
          return res.status(400).json({ error: 'Vui lòng cung cấp mã LaTeX đề thi để trích xuất đáp án.' });
        }

        const prompt = `
You are an expert Vietnamese Exam Assistant.
Extract all Multiple-Choice Questions and their Correct Answers from this LaTeX document.

Document:
\`\`\`latex
${latex}
\`\`\`

Tasks:
1. Identify all question numbers and correct choices (e.g. Câu 1: A, Câu 2: C, Câu 3: D, Câu 4: B, ...).
2. Generate a standard LaTeX 10-column Answer Matrix Table:
\`\`\`latex
\\begin{center}
\\textbf{\\large BẢNG ĐÁP ÁN TRẮC NGHIỆM}\\\\[0.3cm]
\\begin{tabular}{|c|c||c|c||c|c||c|c||c|c|}
\\hline
\\textbf{Câu} & \\textbf{ĐA} & \\textbf{Câu} & \\textbf{ĐA} & \\textbf{Câu} & \\textbf{ĐA} & \\textbf{Câu} & \\textbf{ĐA} & \\textbf{Câu} & \\textbf{ĐA} \\\\
\\hline
1 & A & 2 & B & 3 & C & 4 & D & 5 & A \\\\
\\hline
...
\\hline
\\end{tabular}
\\end{center}
\`\`\`
3. Also provide a JSON summary of keys: [{"question": 1, "answer": "A"}, ...]

Return the LaTeX table inside a \`\`\`latex ... \`\`\` block and the JSON inside a \`\`\`json ... \`\`\` block.
`;
        const response = await callGeminiWithFallback(prompt, 'gemini-3.1-flash-lite');
        const text = response.text || '';
        let matrixLatex = '';
        let keysJson: any[] = [];

        const latexMatch = text.match(/```latex\s*([\s\S]*?)\s*```/i);
        if (latexMatch) {
          matrixLatex = latexMatch[1].trim();
        }

        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/i);
        if (jsonMatch) {
          try {
            keysJson = JSON.parse(jsonMatch[1]);
          } catch (e) {
            // fallback
          }
        }

        return res.json({
          matrixLatex,
          keys: keysJson,
          explanation: text,
        });
      }

      if (action === 'split_exam_solutions') {
        const mode = options?.mode || 'both'; // 'questions_only' | 'solutions_only' | 'both'
        if (!latex) {
          return res.status(400).json({ error: 'Vui lòng cung cấp mã LaTeX đề thi.' });
        }

        const prompt = `
You are an expert Vietnamese LaTeX exam organizer.
Split and reformat the following LaTeX exam document based on mode: "${mode}".

Document:
\`\`\`latex
${latex}
\`\`\`

Rules for mode "${mode}":
- If mode is "questions_only": Output ONLY the questions with their multiple-choice options (A, B, C, D) for student examination paper. Completely remove all detailed solutions and answer explanations. Keep header and table of questions.
- If mode is "solutions_only": Output the step-by-step detailed solution guide for every question (\\textbf{Câu 1. Lời giải chi tiết: ...}).
- If mode is "both": Cleanly structure each question followed by \\loigiai{...} or structured solution block.

Output the compilable LaTeX code inside a \`\`\`latex ... \`\`\` code block.
`;
        const response = await callGeminiWithFallback(prompt, 'gemini-3.1-flash-lite');
        const text = response.text || '';
        let resultLatex = text;
        const codeMatch = text.match(/```(?:latex|tex)?\s*([\s\S]*?)\s*```/i);
        if (codeMatch) {
          resultLatex = codeMatch[1].trim();
        }

        return res.json({
          latex: resultLatex,
          mode,
        });
      }

      if (action === 'convert_to_ex_test') {
        if (!latex) {
          return res.status(400).json({ error: 'Vui lòng cung cấp mã LaTeX đề thi.' });
        }

        const prompt = `
Convert the following LaTeX exam questions into the standard Vietnamese LaTeX "ex_test" / "dethi" package format:

\`\`\`latex
${latex}
\`\`\`

Formatting Rules:
1. Wrap each question inside \\begin{ex} ... \\choice{...}{...}{...}{...} \\loigiai{...} \\end{ex}.
2. For True/False questions (nếu có), use \\choiceTF{a}{b}{c}{d}.
3. If figures exist, keep \\begin{tikzpicture} inside the question.

Output the formatted LaTeX code inside a \`\`\`latex ... \`\`\` code block.
`;
        const response = await callGeminiWithFallback(prompt, 'gemini-3.1-flash-lite');
        const text = response.text || '';
        let resultLatex = text;
        const codeMatch = text.match(/```(?:latex|tex)?\s*([\s\S]*?)\s*```/i);
        if (codeMatch) {
          resultLatex = codeMatch[1].trim();
        }

        return res.json({
          latex: resultLatex,
        });
      }

      return res.status(400).json({ error: `Action ${action} không được hỗ trợ.` });
    } catch (error: any) {
      console.error('Error in exam tools:', error);
      res.status(500).json({ error: error.message || 'Lỗi xử lý công cụ đề thi.' });
    }
  });

  // API to refine / modify existing LaTeX (AI Fixer & Assistant)
  app.post('/api/refine-latex', async (req, res) => {
    try {
      const { latex, instruction, actionType } = req.body;

      if (!latex) {
        return res.status(400).json({ error: 'Vui lòng cung cấp mã LaTeX cần xử lý.' });
      }

      const prompt = `
You are an expert LaTeX engineer.
Here is the current LaTeX code:
\`\`\`latex
${latex}
\`\`\`

USER REQUEST / ACTION: "${instruction || actionType || 'Tối ưu hóa và kiểm tra lỗi cú pháp LaTeX'}"

Please execute this request thoroughly:
- If asked to fix compile errors: diagnose and fix all missing braces, invalid environments, undefined commands, or missing packages.
- If asked to convert to Beamer: transform the document into well-spaced \\begin{frame} slides.
- If asked to format tables: convert to modern \\usepackage{booktabs} with \\toprule, \\midrule, \\bottomrule.
- If asked to add Vietnamese font support: add \\usepackage[utf8]{inputenc}, \\usepackage[vietnamese]{babel}, \\usepackage[T5]{fontenc}.
- If asked to optimize math: format all equations to standard AMS \\begin{align*} or clean \\[ ... \\].

Return the updated LaTeX code inside a \`\`\`latex ... \`\`\` code block, along with a concise explanation in Vietnamese of what changes were made.
`;

      const response = await callGeminiWithFallback(prompt, 'gemini-3.7-flash');
      const responseText = response.text || '';
      let latexCode = '';
      const latexMatch = responseText.match(/```(?:latex|tex)?\s*([\s\S]*?)\s*```/i);
      if (latexMatch) {
        latexCode = latexMatch[1].trim();
      } else {
        latexCode = responseText.trim();
      }

      res.json({
        latex: latexCode,
        explanation: responseText,
      });
    } catch (error: any) {
      console.error('Error refining LaTeX:', error);
      res.status(500).json({ error: error.message || 'Lỗi xử lý LaTeX.' });
    }
  });

  // API to extract isolated formula from cropped image
  app.post('/api/extract-formula', async (req, res) => {
    try {
      const { image, mode = 'inline_or_display' } = req.body;

      if (!image) {
        return res.status(400).json({ error: 'Thiếu hình ảnh công thức.' });
      }

      const part = formatPartFromDataUrl(image);
      if (!part) {
        return res.status(400).json({ error: 'Dữ liệu ảnh không hợp lệ.' });
      }

      const prompt = `
Extract the mathematical formula or tabular expression from this cropped image into EXACT, clean LaTeX.
Rules:
- Output ONLY the standalone formula or math environment (e.g. \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a} or \\begin{pmatrix} ... \\end{pmatrix} or \\int_0^\\infty f(x) dx).
- Do not add \\documentclass or \\begin{document}.
- If it is a system of equations, use \\begin{cases} or \\begin{aligned}.
- Also provide inline format ($...$), display format (\\[...\\]), and KaTeX-compatible syntax.
`;

      const response = await callGeminiWithFallback(
        {
          parts: [
            part,
            { text: prompt },
          ],
        },
        'gemini-3.7-flash'
      );

      const text = response.text || '';
      let cleanLatex = text;
      const codeMatch = text.match(/```(?:latex|tex)?\s*([\s\S]*?)\s*```/i);
      if (codeMatch) {
        cleanLatex = codeMatch[1].trim();
      }

      res.json({
        formula: cleanLatex,
        fullExplanation: text,
      });
    } catch (error: any) {
      console.error('Error extracting formula:', error);
      res.status(500).json({ error: error.message || 'Lỗi nhận diện công thức.' });
    }
  });

  // API for Handwriting & Camera OCR (Live Camera, Canvas Draw Pad, Blackboard, Notebook)
  app.post('/api/handwriting-ocr', async (req, res) => {
    try {
      const { image, sourceType = 'canvas', context = 'auto' } = req.body;

      if (!image) {
        return res.status(400).json({ error: 'Vui lòng cung cấp hình ảnh chữ viết tay hoặc ảnh chụp camera.' });
      }

      const part = formatPartFromDataUrl(image);
      if (!part) {
        return res.status(400).json({ error: 'Định dạng dữ liệu ảnh không hợp lệ.' });
      }

      const prompt = `
You are an expert handwritten mathematics and OCR transcriber specializing in STEM formulas, Vietnamese textbook exercises, classroom blackboard writing, and digitizer drawing pads.

INPUT SOURCE: ${sourceType} (e.g., canvas stroke drawing, camera snapshot of notebook/blackboard/textbook).
TARGET: Convert all handwritten or photographed math symbols, formulas, matrices, systems of equations, and Greek letters into mathematically accurate, compile-ready LaTeX.

CRITICAL OCR RULES:
1. Disambiguate common handwritten confusions:
   - 'x' (variable) vs '\\times' (multiplication) vs 'X'
   - '+' (plus) vs 't' (variable)
   - '1' (digit one) vs 'l' (letter l) vs '|' (pipe / absolute value)
   - 'z' (variable) vs '2' (digit two)
   - 'u' vs 'v' vs '\\mu' vs '\\nu'
   - 'S' (sum / letter) vs '5' (digit five) vs '\\int' (integral)
   - 'a' vs '\\alpha', 'b' vs '\\beta', 'g' vs '\\gamma', 'd' vs '\\delta'
   - Fraction bars '\\frac{num}{den}', square roots '\\sqrt{...}', exponents 'x^{...}', subscripts 'x_{...}'
2. Multi-line or systems of equations: Use '\\begin{cases} ... \\end{cases}' or '\\begin{aligned} ... \\end{aligned}'.
3. Matrices & determinants: Use '\\begin{pmatrix} ... \\end{pmatrix}' or '\\begin{vmatrix} ... \\end{vmatrix}'.
4. Vietnamese handwriting text mixed with math: Keep Vietnamese text clean with standard accents (e.g., "\\text{Tìm } m \\text{ để phương trình có nghiệm}").
5. Output format requirements:
   Return valid JSON:
   {
     "formula": "The main clean LaTeX expression without $$ or \\[, e.g. \\int_0^1 \\frac{x^2}{\\sqrt{1-x^2}} dx",
     "inline": "$...$",
     "display": "\\[ ... \\]",
     "detectedSymbols": ["\\int", "\\frac", "\\sqrt"],
     "notes": "Short helpful note in Vietnamese on detected symbols or ambiguities"
   }
   Enclose JSON in \`\`\`json ... \`\`\`.
`;

      const response = await callGeminiWithFallback(
        {
          parts: [
            part,
            { text: prompt },
          ],
        },
        'gemini-3.7-flash'
      );

      const text = response.text || '';
      let jsonResult: any = null;
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (jsonMatch) {
        try {
          jsonResult = JSON.parse(jsonMatch[1].trim());
        } catch (e) {
          console.warn('Failed to parse OCR JSON block:', e);
        }
      }

      if (!jsonResult) {
        try {
          jsonResult = JSON.parse(text.trim());
        } catch {
          // Fallback: extract code block or raw text
          let formula = text.replace(/```(?:latex|tex|json)?/g, '').replace(/```/g, '').trim();
          jsonResult = {
            formula: formula,
            inline: `$${formula}$`,
            display: `\\[\n${formula}\n\\]`,
            detectedSymbols: [],
            notes: 'Đã nhận diện thành công công thức viết tay.',
          };
        }
      }

      res.json({
        success: true,
        formula: jsonResult.formula || '',
        inline: jsonResult.inline || `$${jsonResult.formula || ''}$`,
        display: jsonResult.display || `\\[\n${jsonResult.formula || ''}\n\\]`,
        detectedSymbols: jsonResult.detectedSymbols || [],
        notes: jsonResult.notes || '',
        rawResponse: text,
      });
    } catch (error: any) {
      console.error('Error in handwriting OCR:', error);
      res.status(500).json({ error: error.message || 'Lỗi nhận diện chữ viết tay / camera.' });
    }
  });

  // API for 2-Way Word (DOCX / MathType / OMML) -> LaTeX Conversion
  app.post('/api/convert-word-to-latex', async (req, res) => {
    try {
      const { textContent, xmlPreview, template = 'vietnam_exam', isExamFormat = true } = req.body;

      if (!textContent && !xmlPreview) {
        return res.status(400).json({ error: 'Vui lòng cung cấp nội dung văn bản Word hoặc cấu trúc MathType.' });
      }

      const prompt = `
You are an elite bilingual LaTeX and Microsoft Word / MathType conversion expert.
The user provided document text and MathType / OMML equation data extracted from a Word (.docx/.doc) file.

TASK:
Convert the Word content, tables, and MathType equations into clean, professional, compile-ready LaTeX code.

INPUT CONTENT:
--- START EXTRACTED WORD TEXT ---
${(textContent || '').slice(0, 10000)}
--- END EXTRACTED WORD TEXT ---

${xmlPreview ? `
--- WORD XML SAMPLE (FOR MATHTYPE & OMML MATH TAGS) ---
${xmlPreview.slice(0, 2500)}
--- END WORD XML ---
` : ''}

TARGET TEMPLATE: ${template}
IS VIETNAM EXAM FORMAT: ${isExamFormat}

CONVERSION RULES:
1. MathType & Equation conversion:
   - Convert all MathType formulas, inline math, fractions, radicals, subscripts, integrals, limits, and Greek symbols into clean LaTeX ($...$ for inline, \\[...\\] or equation environments for display).
   - If equations are multi-step or aligned, use '\\begin{aligned} ... \\end{aligned}' or '\\begin{cases} ... \\end{cases}'.
2. Vietnamese Exam Structure (if applicable):
   - If the Word document is an exam (Đề thi, Câu hỏi trắc nghiệm, Lời giải):
     Format questions with standard Vietnam exam package syntax:
     \\begin{ex}%[ID Câu hỏi]
       Nội dung câu hỏi...
       \\choice{Phương án A}{Phương án B}{Phương án C}{Phương án D}
       \\loigiai{Lời giải chi tiết...}
     \\end{ex}
3. Tables:
   - Convert Word tables into '\\begin{tabular}' with '\\toprule', '\\midrule', '\\bottomrule' or standard borders.
4. Vietnamese language & typography:
   - Ensure proper Vietnamese encoding (use UTF-8, babel/vietnam packages in preamble if full document).
5. Output format:
   Return a JSON response:
   {
     "latexCode": "The full compile-ready LaTeX document code",
     "questionsCount": 0,
     "mathEquationsCount": 0,
     "summary": "Short summary in Vietnamese describing converted sections, MathType equations, and tables"
   }
   Enclose JSON in \`\`\`json ... \`\`\`.
`;

      const response = await callGeminiWithFallback(
        {
          parts: [{ text: prompt }],
        },
        'gemini-3.7-flash'
      );

      const responseText = response.text || '';
      let jsonResult: any = null;
      const jsonMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (jsonMatch) {
        try {
          jsonResult = JSON.parse(jsonMatch[1].trim());
        } catch (e) {
          console.warn('Failed to parse Word conversion JSON:', e);
        }
      }

      if (!jsonResult) {
        try {
          jsonResult = JSON.parse(responseText.trim());
        } catch {
          const rawCode = responseText.replace(/```(?:latex|tex)?/g, '').replace(/```/g, '').trim();
          jsonResult = {
            latexCode: rawCode,
            questionsCount: 0,
            mathEquationsCount: 0,
            summary: 'Đã hoàn tất chuyển đổi văn bản Word sang LaTeX.',
          };
        }
      }

      res.json({
        success: true,
        latexCode: jsonResult.latexCode || '',
        questionsCount: jsonResult.questionsCount || 0,
        mathEquationsCount: jsonResult.mathEquationsCount || 0,
        summary: jsonResult.summary || '',
      });
    } catch (error: any) {
      console.error('Error in Word to LaTeX conversion:', error);
      res.status(500).json({ error: error.message || 'Lỗi chuyển đổi Word / MathType sang LaTeX.' });
    }
  });

  // Catch-all for undefined /api/* routes so they NEVER fall through to HTML SPA fallback
  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: `API endpoint ${req.method} ${req.originalUrl} không tồn tại.` });
  });

  // Global Error Handler for API
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api/')) {
      console.error('Server API error:', err);
      res.status(err.status || 500).json({
        error: err.message || 'Đã xảy ra lỗi nội bộ trên server.',
      });
      return;
    }
    next(err);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PDF to LaTeX Server running on http://localhost:${PORT}`);
  });
}

startServer();

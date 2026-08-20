import JSZip from 'jszip';

/**
 * Downloads a string as a .tex file
 */
export function downloadTexFile(filename: string, content: string) {
  const cleanName = filename.endsWith('.tex') ? filename : `${filename}.tex`;
  const blob = new Blob([content], { type: 'text/x-tex;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = cleanName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates a complete ZIP archive for Overleaf / TeXLive compilation
 */
export async function downloadLatexZip(title: string, latexContent: string) {
  const zip = new JSZip();
  const folderName = title.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'latex_project';

  // Add main.tex
  zip.file('main.tex', latexContent);

  // Add README.md with compile instructions
  const readmeContent = `# ${title}
Dự án LaTeX được tạo tự động bởi **PDF to LaTeX Converter**.

## Hướng dẫn biên dịch:
1. **XeLaTeX / LuaLaTeX** hoặc **pdfLaTeX**
2. Cần các gói thông dụng: \`amsmath\`, \`amssymb\`, \`graphicx\`, \`booktabs\`, \`geometry\`, \`hyperref\`, \`babel\` (hoặc \`vietnam\` nếu dùng tiếng Việt).
3. Hoặc tải file \`main.tex\` lên **Overleaf** để biên dịch trực tuyến nhanh chóng.
`;
  zip.file('README.md', readmeContent);

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${folderName}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Opens the LaTeX code directly in Overleaf (via form submission to Overleaf API)
 */
export function openInOverleaf(latexContent: string) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = 'https://www.overleaf.com/docs';
  form.target = '_blank';

  const snipInput = document.createElement('input');
  snipInput.type = 'hidden';
  snipInput.name = 'snip';
  snipInput.value = latexContent;
  form.appendChild(snipInput);

  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);
}

/**
 * Helper to parse LaTeX content into structured blocks for live KaTeX preview
 */
export interface ParsedLatexBlock {
  type: 'title' | 'author' | 'section' | 'subsection' | 'math_display' | 'math_inline' | 'table' | 'enumerate' | 'paragraph' | 'frame' | 'raw';
  content: string;
  meta?: string;
}

export function parseLatexForPreview(rawLatex: string): ParsedLatexBlock[] {
  const blocks: ParsedLatexBlock[] = [];
  
  // Extract body if full document
  let body = rawLatex;
  const docMatch = rawLatex.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  if (docMatch) {
    body = docMatch[1];
  }

  // Split into lines or environment chunks
  const lines = body.split('\n');
  let currentBlockType: ParsedLatexBlock['type'] = 'paragraph';
  let buffer: string[] = [];

  const flushBuffer = (type: ParsedLatexBlock['type'], meta?: string) => {
    if (buffer.length > 0) {
      const text = buffer.join('\n').trim();
      if (text) {
        blocks.push({ type, content: text, meta });
      }
      buffer = [];
    }
  };

  let inMathEnv = false;
  let mathEnvName = '';
  let inTableEnv = false;
  let inListEnv = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip pure comments
    if (trimmed.startsWith('%') && !trimmed.startsWith('%!')) {
      continue;
    }

    // Title / Author / Date
    const titleMatch = trimmed.match(/\\title\{([^}]+)\}/);
    if (titleMatch) {
      flushBuffer('paragraph');
      blocks.push({ type: 'title', content: titleMatch[1] });
      continue;
    }

    const authorMatch = trimmed.match(/\\author\{([^}]+)\}/);
    if (authorMatch) {
      flushBuffer('paragraph');
      blocks.push({ type: 'author', content: authorMatch[1] });
      continue;
    }

    // Section headings
    const secMatch = trimmed.match(/\\section\*?\{([^}]+)\}/);
    if (secMatch) {
      flushBuffer('paragraph');
      blocks.push({ type: 'section', content: secMatch[1] });
      continue;
    }

    const subSecMatch = trimmed.match(/\\subsection\*?\{([^}]+)\}/);
    if (subSecMatch) {
      flushBuffer('paragraph');
      blocks.push({ type: 'subsection', content: subSecMatch[1] });
      continue;
    }

    // Display math with \[ ... \]
    if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4) {
      flushBuffer('paragraph');
      blocks.push({ type: 'math_display', content: trimmed.slice(2, -2).trim() });
      continue;
    }

    // Math environments: align, equation, gather, multline, matrix, cases
    const beginMathMatch = trimmed.match(/\\begin\{(equation\*?|align\*?|gather\*?|multline\*?|cases|pmatrix|bmatrix|matrix)\}/);
    if (beginMathMatch && !inMathEnv) {
      flushBuffer('paragraph');
      inMathEnv = true;
      mathEnvName = beginMathMatch[1];
      buffer.push(line);
      continue;
    }

    if (inMathEnv) {
      buffer.push(line);
      if (trimmed.includes(`\\end{${mathEnvName}}`)) {
        flushBuffer('math_display', mathEnvName);
        inMathEnv = false;
        mathEnvName = '';
      }
      continue;
    }

    // Table environments
    if (trimmed.startsWith('\\begin{tabular') || trimmed.startsWith('\\begin{table')) {
      flushBuffer('paragraph');
      inTableEnv = true;
      buffer.push(line);
      continue;
    }

    if (inTableEnv) {
      buffer.push(line);
      if (trimmed.startsWith('\\end{tabular') || trimmed.startsWith('\\end{table')) {
        flushBuffer('table');
        inTableEnv = false;
      }
      continue;
    }

    // List environments
    if (trimmed.startsWith('\\begin{enumerate') || trimmed.startsWith('\\begin{itemize')) {
      flushBuffer('paragraph');
      inListEnv = true;
      buffer.push(line);
      continue;
    }

    if (inListEnv) {
      buffer.push(line);
      if (trimmed.startsWith('\\end{enumerate') || trimmed.startsWith('\\end{itemize')) {
        flushBuffer('enumerate');
        inListEnv = false;
      }
      continue;
    }

    // Blank line indicates paragraph break
    if (trimmed === '') {
      flushBuffer('paragraph');
    } else {
      buffer.push(line);
    }
  }

  flushBuffer('paragraph');

  return blocks;
}

import JSZip from 'jszip';
import { 
  Document, 
  Paragraph, 
  TextRun, 
  HeadingLevel, 
  Table, 
  TableRow, 
  TableCell, 
  WidthType, 
  BorderStyle, 
  Packer,
  AlignmentType,
  UnderlineType
} from 'docx';
import mammoth from 'mammoth';

export interface DocxExportOptions {
  title?: string;
  author?: string;
  mathFormat?: 'mathtype_toggle' | 'unicode_math' | 'latex_delimiters';
  includeAnswers?: boolean;
}

/**
 * Converts LaTeX syntax to a formatted DOCX blob using the `docx` library.
 */
export async function exportLatexToDocx(latexCode: string, options: DocxExportOptions = {}): Promise<Blob> {
  const {
    title = 'Tài liệu LaTeX chuyển đổi',
    author = '',
    mathFormat = 'mathtype_toggle',
  } = options;

  // Extract body if wrapped in document environment
  let body = latexCode;
  const docMatch = latexCode.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  if (docMatch) {
    body = docMatch[1];
  }

  // Extract document title / author if in preamble
  const titleMatch = latexCode.match(/\\title\{([^}]+)\}/);
  const docTitle = titleMatch ? titleMatch[1] : title;

  const authorMatch = latexCode.match(/\\author\{([^}]+)\}/);
  const docAuthor = authorMatch ? authorMatch[1] : author;

  const children: (Paragraph | Table)[] = [];

  // Document Title Header
  if (docTitle) {
    children.push(
      new Paragraph({
        text: docTitle,
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 120 },
      })
    );
  }

  if (docAuthor) {
    children.push(
      new Paragraph({
        text: `Tác giả / Giáo viên: ${docAuthor}`,
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: `Tác giả: ${docAuthor}`,
            italics: true,
            size: 22,
            color: '555555',
          }),
        ],
      })
    );
  }

  // Split lines and parse blocks
  const lines = body.split('\n');
  let inTable = false;
  let tableRowsBuffer: string[][] = [];
  let currentParagraphRuns: TextRun[] = [];

  const flushParagraph = () => {
    if (currentParagraphRuns.length > 0) {
      children.push(
        new Paragraph({
          children: [...currentParagraphRuns],
          spacing: { after: 120, line: 276 },
        })
      );
      currentParagraphRuns = [];
    }
  };

  const parseLineToTextRuns = (lineText: string): TextRun[] => {
    const runs: TextRun[] = [];
    // Handle inline math $...$ and formatting like \textbf{}, \textit{}
    let cursor = 0;
    const regex = /(\$([^\$]+)\$|\\textbf\{([^}]+)\}|\\textit\{([^}]+)\}|\\underline\{([^}]+)\})/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(lineText)) !== null) {
      const matchIndex = match.index;
      if (matchIndex > cursor) {
        const plain = lineText.substring(cursor, matchIndex);
        if (plain) {
          runs.push(new TextRun({ text: plain, size: 24 }));
        }
      }

      if (match[2]) {
        // Inline math $...$
        const mathExpr = match[2].trim();
        if (mathFormat === 'mathtype_toggle') {
          // Format for MathType Toggle TeX: $formula$
          runs.push(
            new TextRun({
              text: `$${mathExpr}$`,
              font: 'Cambria Math',
              color: '003366',
              bold: true,
              size: 24,
            })
          );
        } else {
          runs.push(
            new TextRun({
              text: `$${mathExpr}$`,
              font: 'Cambria Math',
              size: 24,
            })
          );
        }
      } else if (match[3]) {
        // \textbf{}
        runs.push(new TextRun({ text: match[3], bold: true, size: 24 }));
      } else if (match[4]) {
        // \textit{}
        runs.push(new TextRun({ text: match[4], italics: true, size: 24 }));
      } else if (match[5]) {
        // \underline{}
        runs.push(new TextRun({ text: match[5], underline: { type: UnderlineType.SINGLE }, size: 24 }));
      }

      cursor = regex.lastIndex;
    }

    if (cursor < lineText.length) {
      const rest = lineText.substring(cursor);
      if (rest) {
        runs.push(new TextRun({ text: rest, size: 24 }));
      }
    }

    if (runs.length === 0 && lineText.length > 0) {
      runs.push(new TextRun({ text: lineText, size: 24 }));
    }

    return runs;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('%')) {
      continue;
    }

    // Section headers
    const secMatch = trimmed.match(/\\section\*?\{([^}]+)\}/);
    if (secMatch) {
      flushParagraph();
      children.push(
        new Paragraph({
          text: secMatch[1],
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
        })
      );
      continue;
    }

    const subSecMatch = trimmed.match(/\\subsection\*?\{([^}]+)\}/);
    if (subSecMatch) {
      flushParagraph();
      children.push(
        new Paragraph({
          text: subSecMatch[1],
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 80 },
        })
      );
      continue;
    }

    const subSubSecMatch = trimmed.match(/\\subsubsection\*?\{([^}]+)\}/);
    if (subSubSecMatch) {
      flushParagraph();
      children.push(
        new Paragraph({
          text: subSubSecMatch[1],
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 140, after: 60 },
        })
      );
      continue;
    }

    // Display math with \[ ... \] or $$ ... $$
    if ((trimmed.startsWith('\\[') && trimmed.endsWith('\\]')) || (trimmed.startsWith('$$') && trimmed.endsWith('$$'))) {
      flushParagraph();
      const mathContent = trimmed.replace(/^(\\\[|\$\$)/, '').replace(/(\\\]|\$\$)$/, '').trim();
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 120 },
          children: [
            new TextRun({
              text: `\\[ ${mathContent} \\]`,
              font: 'Cambria Math',
              color: '002B49',
              bold: true,
              size: 26,
            }),
          ],
        })
      );
      continue;
    }

    // Vietnam Exam format handling: \begin{ex} ... \choice ... \loigiai
    const exMatch = trimmed.match(/\\begin\{ex\}(?:\[([^\]]*)\])?/);
    if (exMatch) {
      flushParagraph();
      const exTag = exMatch[1] ? `[${exMatch[1]}] ` : '';
      currentParagraphRuns.push(
        new TextRun({
          text: `\nCâu hỏi ${exTag}: `,
          bold: true,
          color: '0D9488', // Teal accent
          size: 24,
        })
      );
      continue;
    }

    if (trimmed.startsWith('\\choice')) {
      flushParagraph();
      // Extract choice arguments
      const choices = trimmed.match(/\{([^}]+)\}/g) || [];
      const labels = ['A', 'B', 'C', 'D'];
      const choiceRuns: TextRun[] = [];
      choices.forEach((c, idx) => {
        const cleanChoice = c.slice(1, -1);
        choiceRuns.push(
          new TextRun({
            text: `  ${labels[idx] || '•'}. `,
            bold: true,
            color: '0284C7',
            size: 24,
          }),
          new TextRun({
            text: `${cleanChoice}    `,
            size: 24,
          })
        );
      });
      children.push(
        new Paragraph({
          children: choiceRuns,
          spacing: { before: 60, after: 80 },
          indent: { left: 400 },
        })
      );
      continue;
    }

    if (trimmed.startsWith('\\loigiai{')) {
      flushParagraph();
      const loigiaiText = trimmed.replace(/^\\loigiai\{/, '').replace(/\}$/, '');
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 120 },
          indent: { left: 400 },
          children: [
            new TextRun({
              text: 'Lời giải: ',
              bold: true,
              italics: true,
              color: 'B45309', // Amber
              size: 22,
            }),
            new TextRun({
              text: loigiaiText,
              italics: true,
              size: 22,
              color: '444444',
            }),
          ],
        })
      );
      continue;
    }

    // List item \item
    if (trimmed.startsWith('\\item')) {
      flushParagraph();
      const itemContent = trimmed.replace(/^\\item\s*/, '');
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: parseLineToTextRuns(itemContent),
          spacing: { after: 60 },
        })
      );
      continue;
    }

    // Tabular environment start
    if (trimmed.startsWith('\\begin{tabular')) {
      flushParagraph();
      inTable = true;
      tableRowsBuffer = [];
      continue;
    }

    if (inTable) {
      if (trimmed.startsWith('\\end{tabular')) {
        inTable = false;
        // Construct docx Table
        if (tableRowsBuffer.length > 0) {
          const docxRows = tableRowsBuffer.map((rowCells, rIdx) => {
            return new TableRow({
              children: rowCells.map((cellText) => {
                return new TableCell({
                  width: { size: Math.floor(9000 / rowCells.length), type: WidthType.DXA },
                  shading: rIdx === 0 ? { fill: 'F1F5F9' } : undefined,
                  children: [
                    new Paragraph({
                      children: parseLineToTextRuns(cellText.trim()),
                      alignment: rIdx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                    }),
                  ],
                });
              }),
            });
          });

          children.push(
            new Table({
              rows: docxRows,
              width: { size: 9000, type: WidthType.DXA },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                left: { style: BorderStyle.NONE, size: 0, color: 'AUTO' },
                right: { style: BorderStyle.NONE, size: 0, color: 'AUTO' },
                insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
                insideVertical: { style: BorderStyle.NONE, size: 0, color: 'AUTO' },
              },
            })
          );
        }
        continue;
      }

      // Ignore horizontal lines in table
      if (trimmed.includes('\\hline') || trimmed.includes('\\toprule') || trimmed.includes('\\midrule') || trimmed.includes('\\bottomrule')) {
        continue;
      }

      // Parse row cells split by & and ending with \\
      const cleanRow = trimmed.replace(/\\\\$/, '');
      const cells = cleanRow.split('&').map((c) => c.trim());
      if (cells.length > 0 && cells.some((c) => c !== '')) {
        tableRowsBuffer.push(cells);
      }
      continue;
    }

    // Standard paragraph line
    const runs = parseLineToTextRuns(trimmed);
    if (runs.length > 0) {
      currentParagraphRuns.push(...runs);
      currentParagraphRuns.push(new TextRun({ text: ' ' }));
    }
  }

  flushParagraph();

  // Create Document
  const doc = new Document({
    title: docTitle,
    creator: 'PDF to LaTeX Converter - Word MathType Engine',
    description: 'Chuyển đổi từ LaTeX sang Word DOCX hỗ trợ công thức toán MathType / OMML',
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440, // 1 inch
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children: children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}

/**
 * Parses raw text and MathType tags from a Word .docx file using JSZip and Mammoth.
 */
export async function extractDocxContent(file: File): Promise<{
  text: string;
  hasMathType: boolean;
  ommlCount: number;
  tablesCount: number;
  rawXmlPreview?: string;
}> {
  const arrayBuffer = await file.arrayBuffer();

  // 1. Check if it has OMML MathML / MathType inside document.xml via JSZip
  let ommlCount = 0;
  let hasMathType = false;
  let documentXml = '';

  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const docFile = zip.file('word/document.xml');
    if (docFile) {
      documentXml = await docFile.async('string');
      
      // Count OMML math tags <m:oMath> or <m:oMathPara>
      const oMathMatches = documentXml.match(/<m:oMath>/g);
      const oMathParaMatches = documentXml.match(/<m:oMathPara>/g);
      ommlCount = (oMathMatches ? oMathMatches.length : 0) + (oMathParaMatches ? oMathParaMatches.length : 0);

      // Check MathType OLE or MathType attributes
      if (documentXml.includes('MathType') || documentXml.includes('oleObject') || documentXml.includes('equation')) {
        hasMathType = true;
      }
    }
  } catch (err) {
    console.warn('JSZip extraction warning:', err);
  }

  // 2. Extract clean formatted text using Mammoth
  let extractedText = '';
  let tablesCount = 0;
  try {
    const result = await mammoth.extractRawText({ arrayBuffer });
    extractedText = result.value;
    
    // Quick count of potential tables or line splits
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
    const tableMatches = htmlResult.value.match(/<table/g);
    tablesCount = tableMatches ? tableMatches.length : 0;
  } catch (err) {
    console.warn('Mammoth extraction warning:', err);
    extractedText = 'Không thể đọc text thô từ file Word. Hệ thống sẽ đọc trực tiếp từ cấu trúc XML.';
  }

  return {
    text: extractedText,
    hasMathType: hasMathType || ommlCount > 0,
    ommlCount,
    tablesCount,
    rawXmlPreview: documentXml ? documentXml.slice(0, 1500) : undefined,
  };
}

/**
 * Formats LaTeX for instant Copy-Paste into Microsoft Word with MathType toggle support
 */
export function formatLatexForWordCopy(latex: string, format: 'mathtype_toggle' | 'display' | 'inline'): string {
  if (format === 'mathtype_toggle') {
    // In Word with MathType installed, pressing Alt + \ toggles all $...$ into native MathType!
    return latex;
  }
  if (format === 'display') {
    return `\\[\n${latex}\n\\]`;
  }
  return `$${latex}$`;
}

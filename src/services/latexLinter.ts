export interface LatexIssue {
  id: string;
  line: number;
  type: 'error' | 'warning' | 'suggestion';
  title: string;
  message: string;
  codeSnippet?: string;
  suggestedFix?: string;
  autoFix?: (currentLatex: string) => string;
}

export interface LintResult {
  issues: LatexIssue[];
  errorCount: number;
  warningCount: number;
  suggestionCount: number;
  isValid: boolean;
}

/**
 * Real-time Static Linter for LaTeX syntax, common package omissions, and math errors
 */
export function lintLatexCode(latex: string): LintResult {
  const issues: LatexIssue[] = [];
  if (!latex || !latex.trim()) {
    return {
      issues: [],
      errorCount: 0,
      warningCount: 0,
      suggestionCount: 0,
      isValid: true,
    };
  }

  const lines = latex.split('\n');

  // 1. Check Document Structure
  const hasDocClass = /\\documentclass/.test(latex);
  const hasBeginDoc = /\\begin\{document\}/.test(latex);
  const hasEndDoc = /\\end\{document\}/.test(latex);

  if (hasDocClass && !hasBeginDoc) {
    issues.push({
      id: 'missing-begin-doc',
      line: 1,
      type: 'error',
      title: 'Thiếu \\begin{document}',
      message: 'Tài liệu có \\documentclass nhưng chưa mở môi trường \\begin{document}.',
      suggestedFix: 'Thêm \\begin{document} sau phần khai báo gói lệnh.',
      autoFix: (code) => {
        if (code.includes('\\begin{document}')) return code;
        const match = code.match(/(\\usepackage\{[^}]+\}(?:\n|$))/g);
        if (match && match.length > 0) {
          const lastPkg = match[match.length - 1];
          return code.replace(lastPkg, `${lastPkg}\n\\begin{document}\n`);
        }
        return code + '\n\\begin{document}\n';
      },
    });
  }

  if (hasBeginDoc && !hasEndDoc) {
    issues.push({
      id: 'missing-end-doc',
      line: lines.length,
      type: 'error',
      title: 'Thiếu \\end{document}',
      message: 'Tài liệu đã mở \\begin{document} nhưng chưa kết thúc bằng \\end{document}.',
      suggestedFix: 'Bổ sung \\end{document} ở cuối tài liệu.',
      autoFix: (code) => `${code.trim()}\n\n\\end{document}\n`,
    });
  }

  // 2. Check Vietnamese diacritics & Font packages
  const hasVietnameseText = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/.test(latex);
  const hasVietnamesePkg = /\\usepackage.*(vietnam|babel.*vietnamese|vietnamese.*babel|fontenc.*T5|T5.*fontenc)/i.test(latex);

  if (hasVietnameseText && hasDocClass && !hasVietnamesePkg) {
    issues.push({
      id: 'missing-vietnamese-package',
      line: 1,
      type: 'warning',
      title: 'Thiếu gói Tiếng Việt (Babel / T5)',
      message: 'Tài liệu có chứa tiếng Việt có dấu. Khuyên dùng gói utf8, T5 fontenc và babel vietnamese để tránh lỗi font khi biên dịch.',
      suggestedFix: 'Thêm gói hỗ trợ tiếng Việt vào preamble.',
      autoFix: (code) => {
        if (!code.includes('\\documentclass')) return code;
        return code.replace(
          /(\\documentclass(?:\[[^\]]*\])?\{[^}]+\})/,
          `$1\n\\usepackage[utf8]{inputenc}\n\\usepackage[T5,T1]{fontenc}\n\\usepackage[vietnamese,english]{babel}`
        );
      },
    });
  }

  // 3. Check Math Packages
  const usesAmsMath = /\\(align\*?|gather\*?|multline\*?|cases|pmatrix|bmatrix|vmatrix|DeclareMathOperator|text\{|eqref)/.test(latex);
  const hasAmsMathPkg = /\\usepackage.*\{amsmath\}/.test(latex);

  if (usesAmsMath && hasDocClass && !hasAmsMathPkg) {
    issues.push({
      id: 'missing-amsmath',
      line: 1,
      type: 'warning',
      title: 'Thiếu gói amsmath',
      message: 'Bạn đang dùng môi trường hoặc lệnh nâng cao (align, cases, pmatrix,...) nhưng chưa nạp gói amsmath.',
      suggestedFix: 'Thêm \\usepackage{amsmath} vào preamble.',
      autoFix: (code) => {
        if (!code.includes('\\documentclass')) return code;
        return code.replace(
          /(\\documentclass(?:\[[^\]]*\])?\{[^}]+\})/,
          `$1\n\\usepackage{amsmath,amssymb,amsfonts,amsthm}`
        );
      },
    });
  }

  const usesBooktabs = /\\(toprule|midrule|bottomrule|specialrule)/.test(latex);
  const hasBooktabsPkg = /\\usepackage.*\{booktabs\}/.test(latex);
  if (usesBooktabs && hasDocClass && !hasBooktabsPkg) {
    issues.push({
      id: 'missing-booktabs',
      line: 1,
      type: 'warning',
      title: 'Thiếu gói booktabs',
      message: 'Bảng đang sử dụng các đường kẻ khoa học (toprule, midrule, bottomrule) nhưng chưa khai báo booktabs.',
      suggestedFix: 'Thêm \\usepackage{booktabs} vào preamble.',
      autoFix: (code) => {
        if (!code.includes('\\documentclass')) return code;
        return code.replace(
          /(\\documentclass(?:\[[^\]]*\])?\{[^}]+\})/,
          `$1\n\\usepackage{booktabs}`
        );
      },
    });
  }

  // 4. Environment Stack Check (\begin{} vs \end{})
  const envStack: { name: string; line: number }[] = [];
  const beginRegex = /\\begin\{([a-zA-Z0-9*_-]+)\}/g;
  const endRegex = /\\end\{([a-zA-Z0-9*_-]+)\}/g;

  lines.forEach((lineText, lineIdx) => {
    const lineNum = lineIdx + 1;

    // Skip pure comments
    const trimmed = lineText.trim();
    if (trimmed.startsWith('%')) return;

    // Check begin environments
    let match;
    while ((match = beginRegex.exec(lineText)) !== null) {
      envStack.push({ name: match[1], line: lineNum });
    }

    // Check end environments
    while ((match = endRegex.exec(lineText)) !== null) {
      const endEnv = match[1];
      if (envStack.length === 0) {
        issues.push({
          id: `unmatched-end-${lineNum}`,
          line: lineNum,
          type: 'error',
          title: `Thừa \\end{${endEnv}}`,
          message: `Lệnh \\end{${endEnv}} tại dòng ${lineNum} không có \\begin{${endEnv}} tương ứng trước đó.`,
          codeSnippet: lineText,
        });
      } else {
        const lastEnv = envStack.pop()!;
        if (lastEnv.name !== endEnv) {
          issues.push({
            id: `mismatched-env-${lineNum}`,
            line: lineNum,
            type: 'error',
            title: `Không khớp môi trường: \\begin{${lastEnv.name}} đóng bằng \\end{${endEnv}}`,
            message: `Môi trường \\begin{${lastEnv.name}} mở tại dòng ${lastEnv.line} nhưng lại được đóng bằng \\end{${endEnv}} tại dòng ${lineNum}.`,
            suggestedFix: `Đổi thành \\end{${lastEnv.name}}`,
            codeSnippet: lineText,
            autoFix: (code) => {
              const fileLines = code.split('\n');
              if (fileLines[lineIdx]) {
                fileLines[lineIdx] = fileLines[lineIdx].replace(`\\end{${endEnv}}`, `\\end{${lastEnv.name}}`);
                return fileLines.join('\n');
              }
              return code;
            },
          });
        }
      }
    }

    // 5. Check Double Dollars $$...$$
    if (lineText.includes('$$')) {
      issues.push({
        id: `double-dollars-${lineNum}`,
        line: lineNum,
        type: 'suggestion',
        title: 'Tránh dùng $$...$$ lỗi thời',
        message: 'Ký hiệu $$...$$ là chuẩn TeX cũ, có thể gây sai khoảng cách dòng. Chuẩn LaTeX hiện đại khuyên dùng \\[ ... \\] hoặc \\begin{equation*}.',
        codeSnippet: lineText,
      });
    }

    // 6. Check Unescaped Characters outside math mode
    // (e.g. single % in middle of text that isn't a comment, or raw & outside tabular/align)
    if (lineText.includes('&') && !/\\begin\{(tabular|table|align|matrix|cases)/.test(latex)) {
      // Check if not escaped \&
      if (/(?<!\\)&/.test(lineText)) {
        issues.push({
          id: `unescaped-amp-${lineNum}`,
          line: lineNum,
          type: 'warning',
          title: 'Ký tự & chưa được escape',
          message: 'Ký tự & nằm ngoài bảng/môi trường căn lề. Nếu là chữ viết thông thường, cần dùng \\&.',
          codeSnippet: lineText,
        });
      }
    }

    // 7. Check unescaped percent sign if user likely wanted percentage
    const percentMatch = lineText.match(/\d+%/);
    if (percentMatch) {
      issues.push({
        id: `unescaped-percent-${lineNum}`,
        line: lineNum,
        type: 'warning',
        title: 'Ký hiệu phần trăm (%) chưa escape',
        message: `Ký tự % tại dòng ${lineNum} (${percentMatch[0]}) sẽ biến phần còn lại thành chú thích. Hãy dùng \\% (ví dụ: ${percentMatch[0].replace('%', '\\%')}).`,
        codeSnippet: lineText,
        autoFix: (code) => {
          const fileLines = code.split('\n');
          if (fileLines[lineIdx]) {
            fileLines[lineIdx] = fileLines[lineIdx].replace(/(\d+)%/g, '$1\\%');
            return fileLines.join('\n');
          }
          return code;
        },
      });
    }

    // 8. Bracket & Brace parity in line if standalone
    let openBraces = (lineText.match(/(?<!\\)\{/g) || []).length;
    let closeBraces = (lineText.match(/(?<!\\)\}/g) || []).length;
    if (Math.abs(openBraces - closeBraces) > 0 && (lineText.includes('\\frac') || lineText.includes('\\sqrt') || lineText.includes('\\textbf'))) {
      if (openBraces > closeBraces) {
        issues.push({
          id: `unclosed-brace-${lineNum}`,
          line: lineNum,
          type: 'warning',
          title: 'Có thể thiếu dấu đóng ngoặc nhọn }',
          message: `Dòng ${lineNum} có ${openBraces} dấu { nhưng chỉ có ${closeBraces} dấu }.`,
          codeSnippet: lineText,
        });
      }
    }
  });

  // Check remaining open environments
  while (envStack.length > 0) {
    const unclosed = envStack.pop()!;
    if (unclosed.name !== 'document') {
      issues.push({
        id: `unclosed-env-${unclosed.line}`,
        line: unclosed.line,
        type: 'error',
        title: `Chưa đóng môi trường \\begin{${unclosed.name}}`,
        message: `Môi trường \\begin{${unclosed.name}} tại dòng ${unclosed.line} chưa được đóng bằng \\end{${unclosed.name}}.`,
        suggestedFix: `Thêm \\end{${unclosed.name}} vào cuối khối lệnh.`,
        autoFix: (code) => {
          if (code.includes('\\end{document}')) {
            return code.replace('\\end{document}', `\\end{${unclosed.name}}\n\n\\end{document}`);
          }
          return `${code.trim()}\n\\end{${unclosed.name}}\n`;
        },
      });
    }
  }

  const errorCount = issues.filter((i) => i.type === 'error').length;
  const warningCount = issues.filter((i) => i.type === 'warning').length;
  const suggestionCount = issues.filter((i) => i.type === 'suggestion').length;

  return {
    issues,
    errorCount,
    warningCount,
    suggestionCount,
    isValid: errorCount === 0,
  };
}

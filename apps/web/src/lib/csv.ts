/** A cell a spreadsheet would run as a formula is written as plain text. */
const asText = (value: string): string => (/^[=@]|^[+-](?![\d\s])/.test(value) ? `'${value}` : value);

const quote = (value: string): string => (/[";,\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map((value) => quote(asText(value))).join(',')).join('\r\n');
}

/** Reads comma, semicolon or tab separated text (RFC 4180 quoting). Empty lines are skipped. */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^﻿/, '');
  const header = source.split(/\r?\n/, 1)[0] ?? '';
  // The separator is whichever the first line uses most.
  const separator = ['\t', ';'].reduce((best, next) => (header.split(next).length > header.split(best).length ? next : best), ',');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]!;
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) { row.push(cell); cell = ''; }
    else if (char === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += char;
  }
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row); }

  return rows.filter((entry) => entry.some((value) => value.trim() !== ''));
}

export function downloadCsv(fileName: string, content: string): void {
  // The byte order mark makes spreadsheets read accents correctly.
  const url = URL.createObjectURL(new Blob([`﻿${content}`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

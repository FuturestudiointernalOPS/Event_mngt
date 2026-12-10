import { parseCsv } from './csv';
import { readXlsx } from './xlsx';

export const TABLE_ACCEPT = '.csv,.tsv,.txt,.xlsx,text/csv';
const MAX_BYTES = 5 * 1024 * 1024;

/** Text in UTF-8, or in the Windows encoding spreadsheets still use for accented lists. */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** The lines of a CSV or Excel file. Excel files are recognised by their content. */
export async function readTable(file: File): Promise<string[][]> {
  if (file.size > MAX_BYTES) throw new Error('file_too_big');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  return isZip ? readXlsx(bytes) : parseCsv(decodeText(bytes));
}

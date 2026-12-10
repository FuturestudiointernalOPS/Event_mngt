/**
 * Reads the first sheet of an Excel workbook (.xlsx) as lines of text. A workbook is a zip
 * of XML files; only cell text is needed, so no spreadsheet library is involved.
 */

async function inflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  void writer.write(data);
  void writer.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

async function unzip(bytes: Uint8Array, wanted: (name: string) => boolean): Promise<Map<string, string>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('not_a_workbook');

  const files = new Map<string, string>();
  const decoder = new TextDecoder();
  let at = view.getUint32(end + 16, true);
  for (let i = 0; i < view.getUint16(end + 10, true); i += 1) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (!wanted(name)) continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.slice(start, start + size);
    files.set(name, decoder.decode(method === 0 ? data : await inflate(data)));
  }
  return files;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (text: string): string =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return ENTITIES[code] ?? whole;
    return String.fromCodePoint(code[1] === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
  });

/** The text runs of one string item, without the phonetic guides Excel may add. */
const textOf = (xml: string): string =>
  decode([...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((match) => match[1]).join(''));

/** "C7" is the third column. */
const columnOf = (reference: string): number =>
  [...reference.replace(/\d+/g, '')].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;

export async function readXlsx(bytes: Uint8Array): Promise<string[][]> {
  const files = await unzip(bytes, (name) => name === 'xl/sharedStrings.xml' || /^xl\/worksheets\/[^/]+\.xml$/.test(name));
  const sheet = files.get('xl/worksheets/sheet1.xml') ?? [...files].find(([name]) => name.startsWith('xl/worksheets/'))?.[1];
  if (!sheet) throw new Error('not_a_workbook');
  const shared = [...(files.get('xl/sharedStrings.xml') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) => textOf(match[1]!));

  const rows: string[][] = [];
  for (const [, body] of sheet.matchAll(/<row[^>]*?(?<!\/)>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const [, attributes, content = ''] of body!.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const reference = /r="([A-Z]+\d+)"/.exec(attributes!)?.[1];
      const type = /t="(\w+)"/.exec(attributes!)?.[1];
      const value = /<v>([\s\S]*?)<\/v>/.exec(content)?.[1] ?? '';
      const text = type === 's' ? (shared[Number(value)] ?? '') : type === 'inlineStr' ? textOf(content) : decode(value);
      row[reference ? columnOf(reference) : row.length] = text;
    }
    const line = Array.from(row, (value) => value ?? '');
    if (line.some((value) => value.trim() !== '')) rows.push(line);
  }
  return rows;
}

// @vitest-environment node
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { readXlsx } from './xlsx';

/** A minimal zip, enough for the reader: local entries, central directory, end record. */
function zip(files: Record<string, string>): Uint8Array {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(offset, 42);
    locals.push(local, Buffer.from(name), data);
    central.push(entry, Buffer.from(name));
    offset += 30 + name.length + data.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, ...central, end]));
}

describe('readXlsx', () => {
  it('reads shared, inline and numeric cells in their own columns', async () => {
    const book = zip({
      'xl/sharedStrings.xml': '<sst><si><t>Name</t></si><si><r><t>Amina </t></r><r><t>Sow &amp; co</t></r></si></sst>',
      'xl/worksheets/sheet1.xml':
        '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Phone</t></is></c></row>' +
        '<row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" s="1"/><c r="C2"><v>22997000000</v></c></row><row r="3"/></sheetData></worksheet>',
    });

    await expect(readXlsx(book)).resolves.toEqual([['Name', '', 'Phone'], ['Amina Sow & co', '', '22997000000']]);
  });

  it('refuses a file that is not a workbook', async () => {
    await expect(readXlsx(new Uint8Array(64))).rejects.toThrow('not_a_workbook');
  });
});

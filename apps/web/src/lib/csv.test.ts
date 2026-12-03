import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from './csv';

describe('csv', () => {
  it('reads quoted cells, either separator and a byte order mark', () => {
    expect(parseCsv('﻿Name;City\r\n"Sow; Amina";"a ""b"""\r\n\r\n')).toEqual([['Name', 'City'], ['Sow; Amina', 'a "b"']]);
    expect(parseCsv('a,b\n1,"x\ny"')).toEqual([['a', 'b'], ['1', 'x\ny']]);
  });

  it('never writes a formula, and leaves phone numbers alone', () => {
    expect(toCsv([['=HYPERLINK("x")', '+229 97 00', '@cmd']])).toBe(`"'=HYPERLINK(""x"")",+229 97 00,'@cmd`);
  });
});

export interface ExcelColumn {
  header: string;
  key: string;
  width?: number;
}

export interface ExcelSheetData {
  name: string;
  columns: ExcelColumn[];
  rows: Record<string, string | number | boolean | undefined | null>[];
}

export interface ExportFileResult {
  ok: boolean;
  method: 'native' | 'share' | 'download';
  filename: string;
}

declare global {
  interface Window {
    SihliNativeExport?: {
      saveAndOpenFile?: (filename: string, mimeType: string, base64Content: string) => boolean;
    };
  }
}

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const textEncoder = new TextEncoder();

function stripInvalidXmlChars(input: string): string {
  // Remove XML 1.0 disallowed control chars except \t (0x09), \n (0x0A), \r (0x0D)
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code !== 0xfffe && code !== 0xffff)
    ) {
      out += input[i];
    }
  }
  return out;
}

function escapeXml(value: unknown): string {
  const str = value === null || value === undefined ? '' : stripInvalidXmlChars(String(value));
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeSheetName(name: string, index: number, usedNames: Set<string>): string {
  // Excel sheet names cannot contain : \ / ? * [ ] and max length is 31
  const cleaned =
    name
      .replace(/[:\\/?*[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || `Sayfa ${index + 1}`;
  let candidate = cleaned.slice(0, 31);
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const tag = ` (${suffix})`;
    candidate = `${cleaned.slice(0, Math.max(1, 31 - tag.length))}${tag}`;
    suffix += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function sanitizeFilenameBase(filenameBase: string): string {
  const turkishSafeAscii = filenameBase
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U');

  return (
    turkishSafeAscii
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Sihli_Rapor'
  );
}

function columnIndexToLetters(colIndexZeroBased: number): string {
  let n = colIndexZeroBased + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return window.btoa(binary);
}

// IEEE 802.3 CRC-32 for standard PKZIP archive integrity
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
  path: string;
  data: Uint8Array;
}

function buildZipArchive(entries: ZipEntryInput[]): Uint8Array {
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = textEncoder.encode(entry.path);
    const dataBytes = entry.data;
    const checksum = crc32(dataBytes);

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method: 0 = STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
    cv.setUint16(10, 0, true); // Compression method: 0 = STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra field length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number
    cv.setUint16(36, 0, true); // Internal attrs
    cv.setUint32(38, 0, true); // External attrs
    cv.setUint32(42, offset, true); // Local header offset
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  archive.set(eocd, cursor);
  return archive;
}

function buildWorksheetXml(sheet: ExcelSheetData): string {
  const colsXml = sheet.columns
    .map((col, idx) => {
      const colNumber = idx + 1;
      const excelWidth = Math.max(12, Math.min(60, Math.round((col.width ?? 140) / 6.5)));
      return `<col min="${colNumber}" max="${colNumber}" width="${excelWidth}" customWidth="1"/>`;
    })
    .join('');

  const headerCells = sheet.columns
    .map((col, colIdx) => {
      const ref = `${columnIndexToLetters(colIdx)}1`;
      return `<c r="${ref}" s="1" t="inlineStr"><is><t xml:space="preserve">${escapeXml(col.header)}</t></is></c>`;
    })
    .join('');

  const bodyRows = sheet.rows
    .map((row, rowIdx) => {
      const excelRowNumber = rowIdx + 2;
      const cells = sheet.columns
        .map((col, colIdx) => {
          const ref = `${columnIndexToLetters(colIdx)}${excelRowNumber}`;
          const raw = row[col.key];
          if (typeof raw === 'number' && Number.isFinite(raw)) {
            return `<c r="${ref}" s="3"><v>${raw}</v></c>`;
          }
          const strVal = raw === null || raw === undefined ? '' : String(raw);
          return `<c r="${ref}" s="2" t="inlineStr"><is><t xml:space="preserve">${escapeXml(strVal)}</t></is></c>`;
        })
        .join('');
      return `<row r="${excelRowNumber}">${cells}</row>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>
    <row r="1" ht="26" customHeight="1">${headerCells}</row>
    ${bodyRows}
  </sheetData>
</worksheet>`;
}

export function buildXlsxWorkbookBytes(sheets: ExcelSheetData[]): Uint8Array {
  const safeSheets = sheets.length > 0 ? sheets : [{ name: 'Rapor', columns: [], rows: [] }];
  const usedNames = new Set<string>();
  const normalizedNames = safeSheets.map((s, idx) => sanitizeSheetName(s.name, idx, usedNames));

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${normalizedNames
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('\n  ')}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${normalizedNames
      .map(
        (name, idx) =>
          `<sheet name="${escapeXml(name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
      )
      .join('\n    ')}
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${normalizedNames
    .map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    )
    .join('\n  ')}
  <Relationship Id="rId${normalizedNames.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><color rgb="FF202124"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF981F35"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left/><right/><top/><bottom style="thin"><color rgb="FFE5E7EB"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="right" vertical="center"/>
    </xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;

  const zipEntries: ZipEntryInput[] = [
    { path: '[Content_Types].xml', data: textEncoder.encode(contentTypesXml) },
    { path: '_rels/.rels', data: textEncoder.encode(rootRelsXml) },
    { path: 'xl/workbook.xml', data: textEncoder.encode(workbookXml) },
    { path: 'xl/_rels/workbook.xml.rels', data: textEncoder.encode(workbookRelsXml) },
    { path: 'xl/styles.xml', data: textEncoder.encode(stylesXml) },
    ...safeSheets.map((sheet, idx) => ({
      path: `xl/worksheets/sheet${idx + 1}.xml`,
      data: textEncoder.encode(buildWorksheetXml(sheet)),
    })),
  ];

  return buildZipArchive(zipEntries);
}

function triggerBinaryDownload(
  filename: string,
  bytes: Uint8Array,
  mimeType: string
): ExportFileResult {
  // 1. Android APK Native Bridge (MediaStore Downloads + FileProvider Open/Share)
  try {
    const nativeBridge = window.SihliNativeExport;
    if (nativeBridge && typeof nativeBridge.saveAndOpenFile === 'function') {
      const base64 = bytesToBase64(bytes);
      const saved = nativeBridge.saveAndOpenFile(filename, mimeType, base64);
      if (saved) {
        return { ok: true, method: 'native', filename };
      }
    }
  } catch {
    // Fall through to browser download strategies
  }

  // 2. Web / Mobile Browser Blob Download
  try {
    const bufferCopy = new Uint8Array(bytes.length);
    bufferCopy.set(bytes);
    const blob = new Blob([bufferCopy.buffer], { type: mimeType });
    const link = document.createElement('a');
    if (typeof link.download !== 'undefined') {
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      return { ok: true, method: 'download', filename };
    }

    // 3. Fallback for restricted webviews without <a download> support
    const file = new File([blob], filename, { type: mimeType });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare({ files: [file] }))
    ) {
      void navigator.share({ files: [file], title: filename }).catch(() => undefined);
      return { ok: true, method: 'share', filename };
    }

    const base64 = bytesToBase64(bytes);
    const fallbackLink = document.createElement('a');
    fallbackLink.href = `data:${mimeType};base64,${base64}`;
    fallbackLink.target = '_blank';
    fallbackLink.rel = 'noopener';
    document.body.appendChild(fallbackLink);
    fallbackLink.click();
    document.body.removeChild(fallbackLink);
    return { ok: true, method: 'download', filename };
  } catch {
    return { ok: false, method: 'download', filename };
  }
}

export function downloadExcelWorkbook(
  filenameBase: string,
  sheets: ExcelSheetData[]
): ExportFileResult {
  const xlsxBytes = buildXlsxWorkbookBytes(sheets);
  const safeBase = sanitizeFilenameBase(filenameBase);
  return triggerBinaryDownload(`${safeBase}.xlsx`, xlsxBytes, XLSX_MIME_TYPE);
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const normalized = str.replace(/\r\n|\r|\n/g, ' ');
  if (/[",;\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function buildCsvContent(sheet: ExcelSheetData): string {
  // Use semicolon delimiter for Turkish Excel regional compatibility
  const headerLine = sheet.columns.map((col) => escapeCsvCell(col.header)).join(';');
  const dataLines = sheet.rows.map((row) =>
    sheet.columns.map((col) => escapeCsvCell(row[col.key])).join(';')
  );
  return [headerLine, ...dataLines].join('\r\n');
}

export function downloadCsvFile(filenameBase: string, sheet: ExcelSheetData): ExportFileResult {
  const csv = buildCsvContent(sheet);
  const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
  const body = textEncoder.encode(csv);
  const bytes = new Uint8Array(bom.length + body.length);
  bytes.set(bom, 0);
  bytes.set(body, bom.length);

  const safeBase = sanitizeFilenameBase(filenameBase);
  return triggerBinaryDownload(`${safeBase}.csv`, bytes, 'text/csv;charset=utf-8');
}

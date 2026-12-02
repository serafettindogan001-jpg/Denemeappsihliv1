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

function escapeXml(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeSheetName(name: string): string {
  // Excel sheet names cannot contain : \ / ? * [ ] and max length is 31
  return name.replace(/[:\\/?*[\]]/g, ' ').trim().slice(0, 31) || 'Sayfa';
}

export function buildExcelXmlWorkbook(sheets: ExcelSheetData[]): string {
  const worksheetsXml = sheets
    .map((sheet) => {
      const safeName = escapeXml(sanitizeSheetName(sheet.name));
      const columnsXml = sheet.columns
        .map((col) => `<Column ss:Width="${col.width ?? 140}"/>`)
        .join('');

      const headerCells = sheet.columns
        .map(
          (col) =>
            `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(col.header)}</Data></Cell>`
        )
        .join('');

      const bodyRows = sheet.rows
        .map((row) => {
          const cells = sheet.columns
            .map((col) => {
              const raw = row[col.key];
              if (typeof raw === 'number' && Number.isFinite(raw)) {
                return `<Cell ss:StyleID="Body"><Data ss:Type="Number">${raw}</Data></Cell>`;
              }
              return `<Cell ss:StyleID="Body"><Data ss:Type="String">${escapeXml(raw ?? '')}</Data></Cell>`;
            })
            .join('');
          return `<Row>${cells}</Row>`;
        })
        .join('');

      return `<Worksheet ss:Name="${safeName}"><Table>${columnsXml}<Row ss:Height="24">${headerCells}</Row>${bodyRows}</Table></Worksheet>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#202124"/>
  </Style>
  <Style ss:ID="Header">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#981F35" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="Body">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
   </Borders>
  </Style>
 </Styles>
 ${worksheetsXml}
</Workbook>`;
}

export function downloadExcelWorkbook(filenameBase: string, sheets: ExcelSheetData[]): void {
  const xml = buildExcelXmlWorkbook(sheets);
  const blob = new Blob(['\uFEFF', xml], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeBase = filenameBase.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ_-]/g, '_');
  link.href = url;
  link.download = `${safeBase}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  const headerLine = sheet.columns.map((col) => escapeCsvCell(col.header)).join(',');
  const dataLines = sheet.rows.map((row) =>
    sheet.columns.map((col) => escapeCsvCell(row[col.key])).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}

export function downloadCsvFile(filenameBase: string, sheet: ExcelSheetData): void {
  const csv = buildCsvContent(sheet);
  const blob = new Blob(['\uFEFF', csv], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeBase = filenameBase.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ_-]/g, '_');
  link.href = url;
  link.download = `${safeBase}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

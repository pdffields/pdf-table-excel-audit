# pdf-table-excel-audit

Zero-dependency Node.js (`>=18`) MIT CLI to preflight PDFs before converting tables to Excel (`.xlsx`). Inspects page counts, digital font dictionaries, `/ToUnicode` CMap tables, semantic `/S /Table` tags, scanned image XObjects needing OCR, and `/Encrypt` locks.

Need to convert PDF tables directly into formula-safe Excel `.xlsx` workbooks locally in your browser with zero file uploads? Use the web companion at **[pdffields.com/pdf-to-excel](https://www.pdffields.com/pdf-to-excel)**.

## Quick Start

```bash
node cli.mjs report.pdf
node cli.mjs report.pdf --json
```

## Run Tests

```bash
npm test
```

## License

MIT License - Copyright (c) 2026 [PDFFields](https://www.pdffields.com)

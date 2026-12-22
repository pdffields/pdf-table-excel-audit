#!/usr/bin/env node
/**
 * pdf-table-excel-audit
 * Zero-dependency MIT CLI to preflight PDF reports, invoices, and financial statements
 * before Excel (.xlsx) conversion: checks page counts, font dictionaries, /ToUnicode CMaps,
 * scanned image XObjects, tagged /Table structure elements, and encryption locks.
 *
 * Web companion (convert PDF tables to Excel .xlsx locally in browser RAM):
 * https://www.pdffields.com/pdf-to-excel
 */

import fs from 'node:fs';
import path from 'node:path';

export const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function auditPdfForExcel(buffer) {
	if (!Buffer.isBuffer(buffer) && !(buffer instanceof Uint8Array)) {
		throw new Error('Input must be a Buffer or Uint8Array.');
	}
	if (buffer.byteLength === 0) throw new Error('Input PDF is empty.');
	if (buffer.byteLength > MAX_FILE_BYTES) throw new Error('Input exceeds 50 MB limit.');
	const head = Buffer.from(buffer.subarray(0, 1024)).toString('latin1');
	if (!head.includes('%PDF-')) throw new Error('Invalid PDF: %PDF- header not found.');

	const raw = Buffer.from(buffer).toString('latin1');
	const pageCount = (raw.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
	const fontCount = (raw.match(/\/Type\s*\/Font\b/g) || []).length;
	const imageCount = (raw.match(/\/Subtype\s*\/Image\b/g) || []).length;
	const taggedTableCount = (raw.match(/\/S\s*\/Table\b/g) || []).length;
	const hasToUnicode = /\/ToUnicode\b/.test(raw);
	const isEncrypted = /\/Encrypt\b/.test(raw);
	const hasStructTree = /\/StructTreeRoot\b/.test(raw);

	let readiness = 'digital-table-ready';
	if (isEncrypted) readiness = 'encrypted-unlock-required';
	else if (fontCount === 0 && imageCount > 0) readiness = 'scanned-ocr-required';
	else if (taggedTableCount > 0) readiness = 'tagged-semantic-tables';

	const findings = [];
	if (isEncrypted) findings.push('PDF is encrypted (/Encrypt); unlock before table extraction.');
	if (fontCount === 0 && imageCount > 0) {
		findings.push(`Image-only PDF detected (${imageCount} image(s), 0 fonts); OCR required before spreadsheet export.`);
	}
	if (fontCount > 0 && !hasToUnicode) {
		findings.push('Fonts lack /ToUnicode CMaps; verify extracted cell characters for custom font encodings.');
	}

	return {
		fileBytes: buffer.byteLength,
		pageCount,
		fontCount,
		imageCount,
		taggedTableCount,
		hasStructTree,
		hasToUnicode,
		isEncrypted,
		readiness,
		findings
	};
}

function runCli(argv) {
	const args = argv.slice(2);
	if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
		console.log(`pdf-table-excel-audit v1.0.0
Preflight PDF documents before Excel (.xlsx) table extraction.

Usage:
  node cli.mjs <report.pdf> [--json]

Web companion (convert PDF to Excel .xlsx locally in browser RAM):
  https://www.pdffields.com/pdf-to-excel`);
		process.exit(0);
	}
	const jsonOut = args.includes('--json');
	const filePath = args.find((a) => !a.startsWith('-'));
	if (!filePath) {
		console.error('Error: missing input PDF path.');
		process.exit(1);
	}
	const report = auditPdfForExcel(fs.readFileSync(path.resolve(filePath)));
	if (jsonOut) {
		console.log(JSON.stringify(report, null, 2));
		process.exit(report.isEncrypted ? 2 : 0);
	}
	console.log(`File:      ${path.basename(filePath)} (${report.pageCount} page(s), ${report.fileBytes} bytes)`);
	console.log(`Readiness: ${report.readiness} (fonts=${report.fontCount}, images=${report.imageCount}, taggedTables=${report.taggedTableCount})`);
	if (report.findings.length > 0) {
		console.log('Findings:');
		for (const f of report.findings) console.log(`  - ${f}`);
	} else {
		console.log('Status:    READY for browser-local PDF-to-Excel extraction');
	}
}

if (import.meta.url === `file://${process.argv[1]}`) {
	runCli(process.argv);
}

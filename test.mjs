import assert from 'node:assert/strict';
import test from 'node:test';
import { auditPdfForExcel } from './cli.mjs';

test('detects tagged semantic tables with ToUnicode fonts', () => {
	const pdf = Buffer.from(
		'%PDF-1.7\n1 0 obj << /Type /Catalog /StructTreeRoot 2 0 R >> endobj\n2 0 obj << /S /Table >> endobj\n3 0 obj << /Type /Page >> endobj\n4 0 obj << /Type /Font /ToUnicode 5 0 R >> endobj\n%%EOF\n',
		'latin1'
	);
	const res = auditPdfForExcel(pdf);
	assert.equal(res.readiness, 'tagged-semantic-tables');
	assert.equal(res.taggedTableCount, 1);
	assert.equal(res.findings.length, 0);
});

test('flags scanned image-only PDFs as requiring OCR', () => {
	const scanned = Buffer.from('%PDF-1.7\n1 0 obj << /Type /Page >> endobj\n2 0 obj << /Subtype /Image >> endobj\n%%EOF\n', 'latin1');
	const res = auditPdfForExcel(scanned);
	assert.equal(res.readiness, 'scanned-ocr-required');
	assert.equal(res.findings.length, 1);
});

test('rejects invalid input', () => {
	assert.throws(() => auditPdfForExcel(Buffer.from('bad')), /%PDF-/);
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UnsupportedDocumentTypeError } from '../errors';
import { attachmentDisposition, inspectDocumentFile, sha256Hex, sniffDocumentType } from './document-file';

const pdf = Buffer.from('%PDF-1.7\n1 0 obj\n');
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const tiffLittle = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08]);
const tiffBig = Buffer.from([0x4d, 0x4d, 0x00, 0x2a, 0x00]);

describe('sniffDocumentType', () => {
  it('recognises PDF, JPEG, PNG and both TIFF byte orders by content', () => {
    assert.equal(sniffDocumentType(pdf)?.mime, 'application/pdf');
    assert.equal(sniffDocumentType(jpeg)?.mime, 'image/jpeg');
    assert.equal(sniffDocumentType(png)?.mime, 'image/png');
    assert.equal(sniffDocumentType(tiffLittle)?.mime, 'image/tiff');
    assert.equal(sniffDocumentType(tiffBig)?.mime, 'image/tiff');
  });

  it('recognises nothing else', () => {
    assert.equal(sniffDocumentType(Buffer.from('MZ\x90\x00 an executable')), null);
    assert.equal(sniffDocumentType(Buffer.from('<html></html>')), null);
    assert.equal(sniffDocumentType(Buffer.alloc(0)), null);
  });
});

describe('inspectDocumentFile', () => {
  it('accepts a file whose content and extension agree, whatever the case of the extension', () => {
    assert.deepEqual(inspectDocumentFile(pdf, 'Deed.PDF'), { mime: 'application/pdf', extensions: ['pdf'], extension: 'pdf' });
    assert.equal(inspectDocumentFile(jpeg, 'id.jpg').mime, 'image/jpeg');
    assert.equal(inspectDocumentFile(jpeg, 'id.jpeg').mime, 'image/jpeg');
    assert.equal(inspectDocumentFile(tiffLittle, 'scan.tif').mime, 'image/tiff');
    assert.equal(inspectDocumentFile(tiffBig, 'scan.tiff').mime, 'image/tiff');
  });

  it('refuses an extension that does not match the content', () => {
    assert.throws(() => inspectDocumentFile(pdf, 'deed.png'), UnsupportedDocumentTypeError);
    assert.throws(() => inspectDocumentFile(png, 'deed.pdf'), UnsupportedDocumentTypeError);
  });

  it('refuses an executable renamed to .pdf and files without a known extension', () => {
    assert.throws(() => inspectDocumentFile(Buffer.from('MZ\x90\x00'), 'invoice.pdf'), UnsupportedDocumentTypeError);
    assert.throws(() => inspectDocumentFile(pdf, 'deed'), UnsupportedDocumentTypeError);
    assert.throws(() => inspectDocumentFile(pdf, 'deed.docx'), UnsupportedDocumentTypeError);
  });
});

describe('helpers', () => {
  it('hashes the bytes with SHA-256 (hex)', () => {
    assert.equal(sha256Hex(Buffer.from('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('builds a safe Content-Disposition with an ASCII fallback and the real name', () => {
    const header = attachmentDisposition('سند "مالکیت".pdf');
    assert.match(header, /^attachment; filename="[\x20-\x7e]*"; filename\*=UTF-8''/);
    assert.ok(!/filename="[^"]*"[^;]*"/.test(header.replace(/filename\*=.*/, '')), 'no stray quote in the fallback');
    assert.ok(header.includes(encodeURIComponent('سند')));
  });
});

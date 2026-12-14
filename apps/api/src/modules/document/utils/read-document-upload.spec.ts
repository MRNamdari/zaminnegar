import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import multipart from '@fastify/multipart';
import FormData from 'form-data';
import Fastify, { type FastifyInstance } from 'fastify';
import { HttpException } from '@nestjs/common';
import { readDocumentUpload } from './read-document-upload';

const MAX = 1024; // bytes, for the test

let app: FastifyInstance;
before(async () => {
  app = Fastify();
  await app.register(multipart); // the plugin as an application registers it, with no options
  app.post('/upload', async (req, reply) => {
    try {
      const upload = await readDocumentUpload(req, MAX);
      return { fields: upload.fields, fileName: upload.file.fileName, size: upload.file.buffer.length };
    } catch (error) {
      if (error instanceof HttpException) return reply.status(error.getStatus()).send(error.getResponse());
      throw error;
    }
  });
  await app.ready();
});
after(() => app.close());

const send = async (build: (form: FormData) => void) => {
  const form = new FormData();
  build(form);
  const res = await app.inject({ method: 'POST', url: '/upload', payload: form, headers: form.getHeaders() });
  return { status: res.statusCode, body: res.json() as Record<string, any> };
};

describe('readDocumentUpload', () => {
  it('reads the file and the text fields, whichever comes first', async () => {
    const fileFirst = await send((f) => {
      f.append('file', Buffer.from('%PDF-1.7 hello'), { filename: 'deed.pdf', contentType: 'application/pdf' });
      f.append('title', 'Deed');
      f.append('description', 'Page 1');
    });
    assert.equal(fileFirst.status, 200);
    assert.deepEqual(fileFirst.body, { fields: { title: 'Deed', description: 'Page 1' }, fileName: 'deed.pdf', size: 14 });

    const fieldsFirst = await send((f) => {
      f.append('title', 'Deed');
      f.append('file', Buffer.from('%PDF-1.7 hello'), { filename: 'deed.pdf' });
    });
    assert.equal(fieldsFirst.status, 200);
    assert.equal(fieldsFirst.body.fields.title, 'Deed');
  });

  it('keeps the name the file was uploaded with, including non-ASCII names', async () => {
    const res = await send((f) => f.append('file', Buffer.from('x'), { filename: 'سند.pdf' }));
    assert.equal(res.status, 200);
    assert.equal(res.body.fileName, 'سند.pdf');
  });

  it('refuses a file over the limit with 413 DOCUMENT_TOO_LARGE', async () => {
    const res = await send((f) => {
      f.append('title', 'Deed');
      f.append('file', Buffer.alloc(MAX + 500, 1), { filename: 'big.pdf' });
    });
    assert.equal(res.status, 413);
    assert.equal(res.body.code, 'DOCUMENT_TOO_LARGE');
  });

  it('accepts a file of exactly the limit', async () => {
    const res = await send((f) => f.append('file', Buffer.alloc(MAX, 1), { filename: 'edge.pdf' }));
    assert.equal(res.status, 200);
    assert.equal(res.body.size, MAX);
  });

  it('refuses a second file', async () => {
    const res = await send((f) => {
      f.append('file', Buffer.from('a'), { filename: 'a.pdf' });
      f.append('file', Buffer.from('b'), { filename: 'b.pdf' });
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.code, 'DOCUMENT_FILE_REQUIRED');
  });

  it('refuses a file under another field name', async () => {
    const res = await send((f) => f.append('attachment', Buffer.from('a'), { filename: 'a.pdf' }));
    assert.equal(res.status, 400);
    assert.equal(res.body.code, 'DOCUMENT_FILE_REQUIRED');
  });

  it('refuses a form without a file, and an empty file', async () => {
    const none = await send((f) => f.append('title', 'Deed'));
    assert.equal(none.body.code, 'DOCUMENT_FILE_REQUIRED');
    const empty = await send((f) => f.append('file', Buffer.alloc(0), { filename: 'empty.pdf' }));
    assert.equal(empty.body.code, 'DOCUMENT_FILE_REQUIRED');
  });

  it('refuses a request that is not multipart', async () => {
    const res = await app.inject({ method: 'POST', url: '/upload', payload: { title: 'x' } });
    assert.equal(res.statusCode, 400);
    assert.equal(res.json().code, 'DOCUMENT_FILE_REQUIRED');
  });
});

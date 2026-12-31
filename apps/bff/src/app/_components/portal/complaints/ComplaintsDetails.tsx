'use client';

import { api } from '@/app/_lib/api.client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { containerVariants } from '../../animation-variants';
import { Eye } from 'lucide-react';
import { Dialog } from '../../Dialog';
import ComplaintsDetailsDocuments from './ComplaintsDetailtsDocuments';
import { useEffect, useRef, useState } from 'react';
import { faNum } from '@/app/util';
import type { TicketAttachmentResponseDto } from '@zaminnegar/api-client';
import TrackingCode from './TrackingCode';
import { toast } from 'react-toastify';

type ComplaintAttachmentProps = {
  attachment: TicketAttachmentResponseDto;
  onPreview: (
    src: string,
    title: string,
    uploadedAt: Date | string | null,
  ) => void;
};

function ComplaintAttachment({
  attachment,
  onPreview,
}: ComplaintAttachmentProps) {
  const { data: document, isError: documentError } = useQuery(
    api.get('/documents/{id}', {
      path: { id: attachment.documentId },
    }).queryOptions,
  );
  const mimeType = document?.mimeType ?? attachment.mimeType;
  const isImage = mimeType.startsWith('image/');
  const {
    data: file,
    isError: fileError,
    isLoading: fileLoading,
  } = useQuery({
    queryKey: ['document-file', attachment.documentId],
    enabled: isImage,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(attachment.documentId)}/file`,
        { signal },
      );

      if (!response.ok) {
        throw new Error(`Failed to load document file (${response.status})`);
      }

      return response.blob();
    },
  });
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setImageUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setImageUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const title = document?.title ?? attachment.title;
  const fileName = document?.fileName ?? attachment.fileName;

  return (
    <div className="flex items-center gap-3">
      <div className="group relative flex h-30 w-50 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-hover">
        {imageUrl ? (
          <>
            <img
              src={imageUrl}
              alt={title}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() =>
                onPreview(imageUrl, title, document?.createdAt ?? null)
              }
              aria-label={`نمایش ${title}`}
              className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/0 transition-all duration-300 hover:bg-black/40"
            >
              <Eye
                size={28}
                className="scale-75 text-white opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100"
              />
            </button>
          </>
        ) : (
          <span className="px-2 text-center text-sm text-text">
            {documentError
              ? 'دریافت پیوست ناموفق بود'
              : fileError
                ? 'بارگذاری تصویر ناموفق بود'
                : fileLoading
                  ? 'در حال بارگذاری تصویر...'
                  : fileName}
          </span>
        )}
      </div>
      <div className="flex flex-col justify-start gap-3">
        <h3 className="font-semibold text-xl">{title}</h3>
        {!isImage && <p className="text-sm text-text">{fileName}</p>}
      </div>
    </div>
  );
}

const subject = new Map([
  ['TECHNICAL_SUPPORT', 'پشتیبانی فنی'],
  ['PARCEL_ISSUE', 'مشکل مربوط به قطعه'],
  ['DOCUMENT_ISSUE', 'مشکل مربوط به مدارک'],
  ['OTHER', 'سایر'],
]);

export default function ComplaintsDetails({ id }: { id: string }) {
  const { data: infoMe } = useQuery(api.get('/auth/me').queryOptions);
  const {data: ticket } = useQuery(api.get('/tickets/{id}' , {path: {id}}).queryOptions);
  const [selectedDocument, setSelectedDocument] = useState<{
    src: string;
    title: string;
    uploadedAt: Date | string | null;
  } | null>(null);
  const { data } = useQuery(
    api.get('/tickets/{id}/messages', { path: { id } }).queryOptions,
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data) messagesEndRef.current?.scrollIntoView({ block: 'end' });
  }, [data?.items.length]);

  const trackingCode = ticket?.trackingCode;
  const copy = () => {
    if(trackingCode) {
      navigator.clipboard.writeText(trackingCode);
      toast.success('کد پیگیری کپی شد.');
    } else {
      toast.error('کپی کد پیگیری انجام نشد.');
    }
  }

  return (
    <motion.div
      dir="rtl"
      variants={containerVariants}
      animate="visible"
      className="w-full flex flex-col gap-7"
    >
      <div className="flex flex-col gap-3">
        <h2 className="font-bold text-2xl">عنوان شکایت: {ticket?.title}</h2>
        {ticket && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-text/70">کد پیگیری:</span>
            <button
              dir="ltr"
              className="neu neu-surface-surface neu-interactive neu-depth-xs rounded-xl cursor-pointer px-2 py-1 font-mono font-semibold tracking-wider"
              onClick={(event) => {
                event.stopPropagation();
                void copy();
              }}
            >
              {trackingCode}
          </button>
          </div>
        )}
        <p>موضوع: {subject.get(ticket?.subject ?? '')}</p>
      </div>
      <div className="flex flex-col gap-5 pb-25">
        {data?.items.map((data) => (
          data.fromOwner ?
          <div key={data.id} className="box-r-chat max-w-250 bg-surface md:px-10 px-5 md:py-6 py-3 mr-5 rounded-xl rounded-br-none">
            <p className="lg:text-xl text-lg font-bold mb-3 text-action-info dark:text-action-primary">
              مالک: {infoMe?.username}
            </p>
            <p className="font-normal text-text lg:text-lg text-sm text-justify">
              {data?.content}
            </p>
            {data.attachments.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-3 overflow-y-hidden">
                {data.attachments.map((attachment) => (
                  <ComplaintAttachment
                    key={attachment.documentId}
                    attachment={attachment}
                    onPreview={(src, title, uploadedAt) =>
                      setSelectedDocument({ src, title, uploadedAt })
                    }
                  />
                ))}
              </div>
            )}
            <div className="border-t border-border pt-5 mt-5 flex justify-end">
              <p className="text-xs text-white">{new Intl.DateTimeFormat('fa-IR', {timeStyle: 'medium', dateStyle: 'medium'}).format(new Date(data.createdAt))}</p>
            </div>
          </div>
          :
          <div key={data.id} className="box-l-chat max-w-250 bg-surface-hover md:px-10 px-5 md:py-6 py-3 ml-5 mr-auto rounded-xl rounded-bl-none">
          <p className="lg:text-xl text-lg font-bold mb-3 text-action-info dark:text-action-primary">
            کارشناس تعاونی
          </p>
          <p className="font-normal text-text lg:text-lg text-sm text-justify">
            {faNum(data?.content)}
          </p>
          {data.attachments.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-3 overflow-y-hidden">
              {data.attachments.map((attachment) => (
                <ComplaintAttachment
                  key={attachment.documentId}
                  attachment={attachment}
                  onPreview={(src, title, uploadedAt) =>
                    setSelectedDocument({ src, title, uploadedAt })
                  }
                />
              ))}
            </div>
          )}
          <div className="border-t border-black pt-3 mt-3 flex justify-start">
            <p className="text-xs text-text">{new Intl.DateTimeFormat('fa-IR', {timeStyle: 'medium', dateStyle: 'medium'}).format(new Date(data.createdAt))}</p>
          </div>
        </div>
        ))}
        <div ref={messagesEndRef} className='scroll-mb-30' />
      </div>
      <Dialog
        open={Boolean(selectedDocument)}
        onOpenChange={(open) => {
          if (!open) setSelectedDocument(null);
        }}
      >
        {selectedDocument && (
          <ComplaintsDetailsDocuments
            src={selectedDocument.src}
            title={selectedDocument.title}
            nameSender={infoMe?.username ?? ''}
            uploadedAt={selectedDocument.uploadedAt}
          />
        )}
      </Dialog>
    </motion.div>
  );
}

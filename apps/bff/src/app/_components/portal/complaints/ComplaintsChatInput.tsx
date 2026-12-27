'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Paperclip, Send, X } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'react-toastify';
import { api } from '@/app/_lib/api.client';

export default function ComplaintsChatInput({ id }: { id: string }) {
  const [message, setMessage] = useState('');
  const [uploadedDocuments, setUploadedDocuments] = useState<
    { id: string; fileName: string }[]
  >([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const ticketQuery = api.get('/tickets/{id}', { path: { id } }).queryOptions;
  const ticket = useQuery(ticketQuery);
  const sendMessage = useMutation({
    ...api.mutation('post', '/tickets/{id}/messages').mutationOptions,
    onSuccess: async () => {
      setMessage('');
      setUploadedDocuments([]);
      await queryClient.invalidateQueries({
        queryKey: api.get('/tickets/{id}/messages', { path: { id } }).queryOptions
          .queryKey,
      });
    },
  });
  const uploadDocument = useMutation({
    ...api.mutation('post', '/parcels/{parcelId}/documents').mutationOptions,
    onSuccess: async (document) => {
      setUploadedDocuments((documents) => [
        ...documents,
        { id: document.id, fileName: document.fileName },
      ]);
      await queryClient.invalidateQueries({
        queryKey: api.get('/documents').queryOptions.queryKey,
      });
      toast.success(`فایل «${document.fileName}» بارگذاری شد`);
    },
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim() || sendMessage.isPending) return;

    try {
      await sendMessage.mutateAsync({
        path: { id },
        body: {
          content: message,
          ...(uploadedDocuments.length > 0
            ? { documentIds: uploadedDocuments.map((document) => document.id) }
            : {}),
        },
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'ارسال پیام انجام نشد',
      );
    }
  };

  const handleFileSelection = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || uploadDocument.isPending) return;

    try {
      const ticketData = await queryClient.ensureQueryData(ticketQuery);
      await uploadDocument.mutateAsync({
        path: { parcelId: ticketData.parcelId },
        body: {
          file,
          title: file.name.slice(0, 200),
          ownerId: ticketData.ownerId,
        },
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'بارگذاری فایل انجام نشد',
      );
    }
  };

  return (
    <motion.div
      dir="rtl"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-black-fixed rounded-xl flex w-fit flex-col gap-3 p-3"
    >
      {uploadedDocuments.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {uploadedDocuments.map((document) => (
            <li
              key={document.id}
              className="flex max-w-60 items-center gap-2 rounded-lg bg-surface px-2 py-1 text-sm"
            >
              <span className="truncate">{document.fileName}</span>
              <button
                type="button"
                aria-label={`حذف ${document.fileName} از پیام`}
                onClick={() =>
                  setUploadedDocuments((documents) =>
                    documents.filter((item) => item.id !== document.id),
                  )
                }
                className="shrink-0 cursor-pointer"
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="flex items-center gap-3" onSubmit={handleSubmit}>
        <button
          type="submit"
          disabled={sendMessage.isPending || !message.trim()}
          className="bg-action-primary w-fit rounded-full p-3 flex items-center justify-center cursor-pointer"
        >
          <Send size={30} color="var(--app-black)" />
        </button>
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          disabled={sendMessage.isPending}
          className="bg-surface xl:w-250 sm:w-100 w-60 h-14 p-2 rounded-xl text-md font-normal outline-none"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff"
          onChange={handleFileSelection}
          className="hidden"
        />
        <button
          type="button"
          aria-label="افزودن پیوست"
          disabled={ticket.isPending || uploadDocument.isPending}
          onClick={() => fileInputRef.current?.click()}
          className="bg-surface w-fit rounded-full p-3.5 flex items-center justify-center cursor-pointer disabled:cursor-wait"
        >
          <Paperclip size={25} className='text-action-secondary dark:text-action-primary' />
        </button>
      </form>
    </motion.div>
  );
}

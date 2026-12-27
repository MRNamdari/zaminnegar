'use client';

import { UserRoundPen } from 'lucide-react';
import { motion } from 'motion/react';
import ComplaintsTable from './complaints/ComplaintsTable';
import { Dialog } from '../Dialog';
import ComplaintsCreateForm from './complaints/ComplaintsCreateForm';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';

export default function PortalComplaints() {
  const [complaintFormOpen, setComplaintFromOpen] = useState(false);
  const openComplaintFromHandler = () => {
    setComplaintFromOpen(true);
  }

  const {data:tickets, isLoading: ticketLoading, isError: ticketError} = useQuery(api.get('/tickets').queryOptions);

  console.log(tickets)

  return (
    <motion.div
      animate="visible"
      role="tabpanel"
      className="w-full flex flex-col gap-4"
      dir="rtl"
    >
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="font-bold text-2xl">درخواست‌ها</h2>
        </div>
        <button
        onClick={openComplaintFromHandler}
          className="flex whitespace-nowrap items-center gap-2 p-4 rounded-xl bg-action-primary cursor-pointer text-black-fixed"
        >
          <UserRoundPen size={18} />
          <span className="font-normal">ثبت درخواست</span>
        </button>
      </div>
      {
        ticketLoading ?
        <div className='flex items-center justify-center text-lg font-normal'>
          در حال بارگذاری...
        </div>
        : ticketError ?
        <div className='flex items-center justify-center text-lg font-normal'>
          بارگذاری با خطا مواجه شد!
        </div>
        : <ComplaintsTable data={tickets?.items ?? []} />
      }

      <Dialog
      open={complaintFormOpen}
      onOpenChange={(open) => {
          setComplaintFromOpen(open);
        }}
      >
        <ComplaintsCreateForm />
      </Dialog>
    </motion.div>
  );
}

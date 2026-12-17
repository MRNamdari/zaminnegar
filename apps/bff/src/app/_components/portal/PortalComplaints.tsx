'use client';

import { UserRoundPen } from 'lucide-react';
import { motion } from 'motion/react';
import ComplaintsTable from './complaints/ComplaintsTable';
import { Dialog } from '../Dialog';
import ComplaintsCreateForm from './complaints/ComplaintsCreateForm';
import { useState } from 'react';

export default function PortalComplaints() {
  const [complaintFormOpen, setComplaintFromOpen] = useState(false);
  const openComplaintFromHandler = () => {
    setComplaintFromOpen(true);
  }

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
      <ComplaintsTable />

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

'use client';

import { Paperclip, Send } from 'lucide-react';
import { motion } from 'motion/react';

export default function ComplaintsChatInput() {
  return (
    <motion.div
      dir="rtl"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-black-fixed rounded-xl flex w-fit gap-5 p-3 items-center"
    >
      <form className="flex gap-5">
        <button
          type="submit"
          className="bg-action-primary w-fit rounded-full p-3 flex items-center justify-center cursor-pointer"
        >
          <Send size={30} color="var(--app-black)" />
        </button>
        <input
          type="text"
          className="bg-surface xl:w-250 sm:w-100 w-60 h-14 p-2 rounded-xl text-md font-normal outline-none"
        />
        <div className="bg-surface w-fit rounded-full p-3.5 flex items-center justify-center cursor-pointer">
          <Paperclip size={25} color="var(--app-primary)" />
        </div>
      </form>
    </motion.div>
  );
}

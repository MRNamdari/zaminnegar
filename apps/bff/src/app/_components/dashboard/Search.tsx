'use client';

import { Search as SearchIcon } from 'lucide-react';
import { useAppForm } from '../form/hooks/form';
import { easeInOut, motion } from 'motion/react';
import z from 'zod';

interface SearchProps {
  initialValue?: string;
  onSearch: (value: string) => void;
}

export default function Search({ initialValue = '', onSearch }: SearchProps) {
  const form = useAppForm({
    defaultValues: {
      search: initialValue,
    },
    onSubmit: async ({ value }) => {
      onSearch(value.search.trim());
    },
    validators:{onChange: z.object({
      search: z.string().min(3,{error: 'گزاره باید حداقل ۳ حرف باشد'})
    })}
  });

  return (
    <div dir="rtl" className="flex items-center bg-background p-4 rounded-2xl">
      <motion.form
        initial={{
          opacity: 0,
          scale: 0.95,
        }}
        animate={{
          scale: 1,
          opacity: 1,
        }}
        transition={{
          duration: 0.4,
          ease: easeInOut,
          damping: 20,
          stiffness: 300,
          type: 'spring',
          delay: 0.2
        }}
        className="flex items-start w-full gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}

      >
        <div className="w-[60%] sm:w-[85%]">
          <form.AppForm>
            <form.AppField name="search">
              {(field) => <field.TextField placeholder="جستجو" />}
            </form.AppField>
          </form.AppForm>
        </div>

        <div className="w-[40%] sm:w-[15%]">
          <form.AppForm>
            <form.SubmitButton label="جستجو" icon={SearchIcon} />
          </form.AppForm>
        </div>
      </motion.form>
    </div>
  );
}

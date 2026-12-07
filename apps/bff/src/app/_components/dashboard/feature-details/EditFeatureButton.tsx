'use client';

import { Pen } from "lucide-react";
import { ButtonHTMLAttributes } from "react";

export type EditFeatureButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    label: string
}

export function EditFeatureButton({label, ...buttonAttrs }: EditFeatureButtonProps) {
  return (
    <button
      {...buttonAttrs}
      className="flex whitespace-nowrap items-center gap-2 p-4 rounded-xl bg-action-primary cursor-pointer text-black-fixed"
    >
      <span className="font-normal">{label}</span>  
      <Pen size={18} />
    </button>
  );
}

import { useSelector } from '@tanstack/react-form';
import { useFieldContext } from '../hooks/formContext';
import { ComponentProps, useId } from 'react';
import { motion, MotionProps } from 'motion/react';

interface TextAreaFieldProps extends ComponentProps<'textarea'> {
  motionProps?: MotionProps;
  label: string;
  placeholder: string;
  rows?: number;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function TextareaField({
  label,
  placeholder,
  rows = 3,
  required = false,
  disabled = false,
  className,
  motionProps,
  ...textAreaAttributes
}: TextAreaFieldProps) {
  const field = useFieldContext<string>();

  const errors = useSelector(field.store, (state) => state.meta.errors);
  const id = useId();
  return (
    <motion.fieldset {...motionProps} className="flex flex-col gap-1">
      <label htmlFor={id} className="block text-foreground text-sm mb-2">
        {label}
        {required && <span className="text-red-400">*</span>}
      </label>
      <textarea
        id={id}
        className={`w-full px-2.5 py-4 text-text font-medium rounded-lg bg-surface outline-none disabled:cursor-not-allowed disabled:opacity-70 ${className ?? ''}`}
        required={required}
        disabled={disabled}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        {...textAreaAttributes}
      ></textarea>
      {errors.length > 0 && (
        <span className="text-xs text-red-400">
          {errors
            .map((error) => (typeof error === 'string' ? error : error.message))
            .join('، ')}
        </span>
      )}
    </motion.fieldset>
  );
}

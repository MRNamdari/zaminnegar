import { useSelector } from '@tanstack/react-form';
import { useFieldContext } from '../hooks/formContext';
import { type InputHTMLAttributes, useId } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function TextField({
  label,
  placeholder,
  type = 'text',
  required = false,
  disabled = false,
  className,
  ...inputAttributes
}: TextFieldProps) {
  const field = useFieldContext<string>();
  const errors = useSelector(field.store, (state) => state.meta.errors);
  const id = useId();
  return (
    <fieldset className="flex flex-col w-full">
      {label && (
        <label htmlFor={id} className="block text-foreground mb-2">
          {label}
          {required && <span className="text-red-400">*</span>}
        </label>
      )}
      <input
        id={id}
        type={type}
        value={field.state.value ?? ''}
        disabled={disabled}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-2.5 py-4 text-text font-medium rounded-lg bg-surface outline-none ${className ?? ''}`}
        {...inputAttributes}
      />
      {errors.length > 0 && (
        <span className="text-xs font-medium mt-2 text-red-400">
          {errors
            .map((error) => (typeof error === 'string' ? error : error.message))
            .join('، ')}
        </span>
      )}
    </fieldset>
  );
}

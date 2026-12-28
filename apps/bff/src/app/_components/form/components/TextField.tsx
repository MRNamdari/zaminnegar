import { useSelector } from '@tanstack/react-form';
import { useFieldContext } from '../hooks/formContext';
import { ComponentProps, useId } from 'react';
import { motion, MotionProps } from 'motion/react';

interface TextFieldProps extends ComponentProps<'input'> {
  motionProps?: MotionProps;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  shadow?: boolean;
}

export function TextField({
  label,
  placeholder,
  type = 'text',
  required = false,
  disabled = false,
  className,
  motionProps,
  shadow = false,
  ...inputAttributes
}: TextFieldProps) {
  const field = useFieldContext<string>();
  const errors = useSelector(field.store, (state) => state.meta.errors);
  const id = useId();

  return (
    <motion.fieldset {...motionProps} className="flex flex-col w-full">
      {label && (
        <label htmlFor={id} className="block text-foreground mb-2">
          {label}
          {required && <span className="text-red-400">*</span>}
        </label>
      )}
      <div 
        className='neu neu-depth-xs neu-light-top neu-raised neu-interactive rounded-full' 
      >
        <input
          id={id}
          type={type}
          value={field.state.value ?? ''}
          disabled={disabled}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full px-2.5 py-4 rounded-full text-text font-medium bg-surface outline-none ${className ?? ''}`}
          {...inputAttributes}
        />
      </div>
      {errors.length > 0 && (
        <span className="text-xs font-medium mt-2 text-red-400">
          {errors
            .map((error) => (typeof error === 'string' ? error : error.message))
            .join('، ')}
        </span>
      )}
    </motion.fieldset>
  );
}

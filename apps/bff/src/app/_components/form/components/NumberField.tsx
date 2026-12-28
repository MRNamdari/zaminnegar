import { useSelector } from '@tanstack/react-form';
import { useFieldContext } from '../hooks/formContext';
import { ComponentProps } from 'react';
import { motion, MotionProps } from 'motion/react';

interface NumberFieldProps extends ComponentProps<'input'> {
  motionProps?: MotionProps;
  label?: string;
  placeholder?: string;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  shadow?: boolean;
}

export function NumberField({
  label,
  placeholder,
  required = false,
  min,
  max,
  className,
  step = 1,
  motionProps,
  shadow = false,
  ...inputAttributes
}: NumberFieldProps) {
  const field = useFieldContext<number | ''>();

  const errors = useSelector(field.store, (state) => state.meta.errors);

  return (
    <motion.fieldset {...motionProps} className="flex flex-col w-full">
      {label && (
        <label className="block text-foreground text-sm mb-2">
          {label}
          {required && <span className="text-red-400">*</span>}
        </label>
      )}
      <div className={shadow ? 'neu neu-depth-sm neu-interactive neu-light-top neu-raised rounded-full':''}>
        <input
          type="number"
          required={required}
          min={min}
          max={max}
          step={step}
          value={field.state.value}
          onBlur={field.handleBlur}
          onChange={(e) =>
            field.handleChange(
              e.target.value === '' ? '' : Number(e.target.value),
            )
          }
          placeholder={placeholder}
          className={`w-full px-2.5 py-4 text-text font-medium rounded-lg bg-surface outline-none ${className ?? ''}`}
          {...inputAttributes}
        />
      </div>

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

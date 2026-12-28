import { useFormContext } from '../hooks/formContext';
import type { LucideIcon } from 'lucide-react';
import type {
  ButtonHTMLAttributes,
  ComponentProps,
  CSSProperties,
} from 'react';
import { useDialogFormId } from '@/app/_components/Dialog';
import { motion, MotionProps } from 'motion/react';

interface SubmitButtonProps extends Omit<
  ComponentProps<'button'>,
  keyof MotionProps
> {
  motionProps?: MotionProps;
  label?: string;
  loadingText?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
  isLoading?: boolean;
}

export default function SubmitButton({
  label = 'ثبت اطلاعات',
  loadingText = 'در حال ثبت...',
  disabled = false,
  icon: Icon,
  type = 'submit',
  onClick,
  isLoading = false,
  motionProps,
  ...buttonAttributes
}: SubmitButtonProps) {
  const form = useFormContext();
  const dialogFormId = useDialogFormId();
  const { style: motionStyle, ...otherMotionProps } = motionProps ?? {};
  return (
    <form.Subscribe
      selector={(state) => ({
        isSubmitting: state.isSubmitting,
        canSubmit: state.canSubmit,
      })}
    >
      {({ isSubmitting, canSubmit }) => (
        <motion.button
          type={type}
          form={type === 'submit' ? dialogFormId : undefined}
          onClick={onClick}
          disabled={
            disabled ||
            (type === 'submit' && !canSubmit) ||
            isSubmitting ||
            isLoading
          }
          className="w-full p-4 rounded-full bg-action-primary font-medium neu neu-light-top neu-depth-xs neu-raised not-dark:neu-shadow-dark-lime-200 dark:neu-shadow-light-lime-600 neu-interactive text-dark disabled:bg-action-primary/50 disabled:neu-flat disabled:cursor-not-allowed flex items-center justify-center gap-2"
          {...buttonAttributes}
          {...(otherMotionProps as Record<string, unknown>)}
          style={motionStyle as CSSProperties | undefined}
        >
          {Icon && <Icon size={18} />}

          {isSubmitting || isLoading ? loadingText : label}
        </motion.button>
      )}
    </form.Subscribe>
  );
}

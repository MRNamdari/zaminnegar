'use client';

import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  createContext,
  useEffect,
  useId,
  useRef,
  useContext,
  useState,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';

const DialogFormIdContext = createContext<string | undefined>(undefined);
const DialogFooterContext = createContext<HTMLElement | null>(null);

export function useDialogFormId() {
  return useContext(DialogFormIdContext);
}

export function DialogFooter({ children }: { children: ReactNode }) {
  const footerTarget = useContext(DialogFooterContext);
  return footerTarget ? createPortal(children, footerTarget) : null;
}

export function DialogContentTransition({
  transitionKey,
  children,
}: {
  transitionKey: string | number;
  children: ReactNode;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={transitionKey}
        initial={
          prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, y: 14, scale: 0.985, filter: 'blur(4px)' }
        }
        animate={
          prefersReducedMotion
            ? { opacity: 1 }
            : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }
        }
        exit={
          prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, y: -10, scale: 0.99, filter: 'blur(3px)' }
        }
        transition={{
          duration: prefersReducedMotion ? 0.1 : 0.22,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="w-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Props for the Dialog component.
 */
export interface DialogProps {
  /**
   * Controls whether the dialog is open.
   */
  open: boolean;

  /**
   * Called whenever the native dialog is closed or requests to close.
   */
  onOpenChange: (open: boolean) => void;

  /**
   * Content rendered inside the dialog.
   */
  children: ReactNode;

  /**
   * Optional content fixed to the bottom of the dialog, outside the scroll area.
   * A render function receives the dialog's form id for external submit buttons.
   */
  footer?: ReactNode | ((formId: string) => ReactNode);

  /**
   * Optional id for the form associated with the footer.
   */
  formId?: string;

  /**
   * Accessible dialog title.
   * Automatically connected using aria-labelledby.
   */
  title?: string;

  /**
   * Accessible description of the dialog.
   * Automatically connected using aria-describedby.
   */
  description?: string;

  /**
   * Accessible name used when no title is provided.
   */
  ariaLabel?: string;

  /**
   * Additional Tailwind CSS classes applied to the dialog.
   */
  className?: string;

  /**
   * Whether to render the built-in close button.
   * @default true
   */
  showCloseButton?: boolean;

  /**
   * Whether clicking the backdrop closes the dialog.
   * @default true
   */
  closeOnBackdropClick?: boolean;

  /**
   * Whether pressing Escape closes the dialog.
   * @default true
   */
  closeOnEscape?: boolean;

  /**
   * Optional element to receive focus after the dialog opens.
   * If omitted, native browser focus behavior is used.
   */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * A responsive, accessible modal dialog built on the native HTML Dialog API.
 *
 * Features:
 * - Native modal behavior and focus trapping.
 * - Background inertness while open.
 * - Escape key handling.
 * - Optional backdrop dismissal.
 * - Native focus restoration.
 * - Mobile bottom-sheet layout.
 * - Accessible title and description.
 *
 * @example
 * ```tsx
 * <Dialog
 *   open={open}
 *   onOpenChange={setOpen}
 *   title="Delete item"
 *   description="This action cannot be undone."
 * >
 *   <p>Are you sure?</p>
 * </Dialog>
 * ```
 */
export function Dialog({
  open,
  onOpenChange,
  children,
  footer,
  formId: providedFormId,
  title,
  description,
  ariaLabel,
  className = '',
  showCloseButton = true,
  closeOnBackdropClick = false,
  closeOnEscape = true,
  initialFocusRef,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [footerTarget, setFooterTarget] = useState<HTMLElement | null>(null);
  const previousDialogHeight = useRef<number | null>(null);
  const dialogHeightAnimation = useRef<Animation | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const titleId = useId();
  const descriptionId = useId();
  const generatedFormId = useId();
  const formId = providedFormId ?? generatedFormId;

  /**
   * Synchronizes React state with the native Dialog API.
   */
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();

      initialFocusRef?.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialFocusRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const observer = new ResizeObserver(() => {
      if (!dialog.open) {
        previousDialogHeight.current = null;
        dialogHeightAnimation.current?.cancel();
        dialogHeightAnimation.current = null;
        return;
      }

      if (dialogHeightAnimation.current) return;

      const nextHeight = dialog.getBoundingClientRect().height;
      const currentHeight = previousDialogHeight.current;
      previousDialogHeight.current = nextHeight;

      if (
        prefersReducedMotion ||
        currentHeight === null ||
        Math.abs(nextHeight - currentHeight) < 1
      ) {
        return;
      }

      const animation = dialog.animate(
        [{ height: `${currentHeight}px` }, { height: `${nextHeight}px` }],
        {
          duration: 320,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
      );
      dialogHeightAnimation.current = animation;
      animation.onfinish = () => {
        if (dialogHeightAnimation.current !== animation) return;
        dialogHeightAnimation.current = null;
        previousDialogHeight.current = dialog.getBoundingClientRect().height;
      };
      animation.oncancel = () => {
        if (dialogHeightAnimation.current === animation) {
          dialogHeightAnimation.current = null;
        }
      };
    });

    observer.observe(dialog);

    return () => {
      observer.disconnect();
      dialogHeightAnimation.current?.cancel();
      dialogHeightAnimation.current = null;
    };
  }, [prefersReducedMotion]);

  /**
   * Handles the native cancel event, normally triggered by Escape.
   */
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (!closeOnEscape) {
      event.preventDefault();
      return;
    }

    onOpenChange(false);
  };

  /**
   * Synchronizes native dialog closure with React state.
   */
  const handleClose = () => {
    onOpenChange(false);
  };

  /**
   * Handles clicks directly on the dialog backdrop.
   */
  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (closeOnBackdropClick && event.target === event.currentTarget) {
      onOpenChange(false);
    }
  };

  const handleCloseClick = () => {
    onOpenChange(false);
  };

  const accessibleName = title ? undefined : ariaLabel || 'Dialog';
  const footerContent = typeof footer === 'function' ? footer(formId) : footer;

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      aria-label={accessibleName}
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleBackdropClick}
      className={`
        flex flex-col
        max-h-4/5
        ui-dialog
        m-0 mt-auto w-full max-w-none
        
        overflow-hidden
        rounded-t-2xl border-0
        bg-background p-0
        text-foreground shadow-2xl

        sm:m-auto sm:w-[calc(100%-2rem)]
        sm:max-w-lg sm:rounded-2xl sm:p-6

        focus:outline-none
        ${className}
      `}
    >
      {(title || description || showCloseButton) && (
        <header
          className="flex shrink-0 items-start justify-between gap-4
                     bg-background relative
                     border-b-10 border-b-transparent
                     after:h-10
                     after:w-full
                     after:bg-linear-to-b
                     after:from-background
                     after:from-50%
                     after:to-transparent
                     after:absolute
                     after:top-full "
          dir="rtl"
        >
          <hgroup className="min-w-0 flex-1 select-none">
            {title && (
              <h2
                id={titleId}
                className="text-lg text-foreground font-semibold"
              >
                {title}
              </h2>
            )}

            {description && (
              <p
                id={descriptionId}
                className="text-sm leading-6 text-text pt-4"
              >
                {description}
              </p>
            )}
          </hgroup>

          {showCloseButton && (
            <button
              type="button"
              onClick={handleCloseClick}
              aria-label="Close dialog"
              className="
                inline-flex size-11 shrink-0 items-center
                justify-center rounded-full
                text-foreground
                hover:text-foreground-hover
                transition-colors
                hover:bg-surface-raised-hover
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-action-primary-hover
                focus-visible:ring-offset-2
                cursor-pointer
              "
            >
              <X />
            </button>
          )}
        </header>
      )}

      <DialogFormIdContext.Provider value={formId}>
        <DialogFooterContext.Provider value={footerTarget}>
          <div className="ui-dialog-content min-h-0 flex-1 overflow-y-auto overscroll-contain pt-10 pb-10 pr-2">
            {children}
          </div>
        </DialogFooterContext.Provider>
      </DialogFormIdContext.Provider>

      <footer
        ref={setFooterTarget}
        dir="rtl"
        className="sticky bottom-0 z-10 shrink-0 px-4 py-1 empty:hidden after:absolute after:bottom-full after:h-5 after:w-full after:pointer-events-none after:bg-linear-to-t after:from-background after:from-50% after:to-transparent sm:px-0 sm:pb-0"
      >
        {footerContent}
      </footer>
    </dialog>
  );
}

import { useSelector } from '@tanstack/react-form';
import { Check, ChevronDown } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';
import { useFieldContext } from '../hooks/formContext';
import { motion, MotionProps } from 'motion/react';

interface SelectOption {
  label: string;
  value: string;
}

interface SelectFieldProps {
  motionProps?: MotionProps;
  label: string;
  placeholder?: string;
  options: SelectOption[];
  required?: boolean;
  disabled?: boolean;
}

export function SelectField({
  label,
  placeholder = 'انتخاب کنید',
  options,
  required = false,
  disabled = false,
  motionProps
}: SelectFieldProps) {
  const field = useFieldContext<string>();
  const errors = useSelector(field.store, (state) => state.meta.errors);
  const listboxId = useId();
  const rootRef = useRef<HTMLFieldSetElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const selectedIndex = options.findIndex(
    (option) => option.value === field.state.value,
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const id = useId();

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        field.handleBlur();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [field, isOpen]);

  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      optionRefs.current[activeIndex]?.focus();
    }
  }, [activeIndex, isOpen]);

  const openAt = (index: number) => {
    if (disabled || options.length === 0) return;
    setActiveIndex(index);
    setIsOpen(true);
  };

  const selectOption = (option: SelectOption) => {
    field.handleChange(option.value);
    field.handleBlur();
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openAt(
        selectedIndex >= 0
          ? selectedIndex
          : event.key === 'ArrowDown'
            ? 0
            : options.length - 1,
      );
    }
  };

  const handleOptionKeyDown = (
    event: KeyboardEvent<HTMLLIElement>,
    index: number,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectOption(options[index]);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (options.length === 0) return;
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex =
        (index + direction + options.length) % options.length;
      setActiveIndex(nextIndex);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLFieldSetElement>) => {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }

    setIsOpen(false);
    field.handleBlur();
  };

  return (
    <motion.fieldset {...motionProps} ref={rootRef} onBlur={handleBlur} className="flex w-full flex-col">
      <label htmlFor={id} className="mb-2 block text-sm text-foreground">
        {label}
        {required && <span className="text-red-400">*</span>}
      </label>

      <button
        id={id}
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={label}
        aria-required={required}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
            field.handleBlur();
          } else {
            openAt(selectedIndex >= 0 ? selectedIndex : 0);
          }
        }}
        onKeyDown={handleTriggerKeyDown}
        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg bg-surface px-2.5 py-4 text-right font-medium text-text outline-none focus-visible:ring-2 focus-visible:ring-action-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className={selectedOption ? '' : 'text-text/60'}>
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <menu
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-border bg-background p-1 text-foreground shadow-xl"
        >
          {options.map((option, index) => {
            const selected = option.value === field.state.value;

            return (
              <li
                key={option.value}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                tabIndex={-1}
                role="option"
                aria-selected={selected}
                onClick={() => selectOption(option)}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-3 text-right text-sm outline-none transition-colors hover:bg-surface-muted-hover focus-visible:bg-surface-muted-hover ${
                  selected ? 'font-medium text-primary' : ''
                }`}
              >
                <span className="flex size-4 shrink-0 items-center justify-center">
                  {selected && <Check size={15} />}
                </span>
                <span className="flex-1">{option.label}</span>
              </li>
            );
          })}
        </menu>
      )}

      {errors.length > 0 && (
        <span className="mt-2 text-xs font-medium text-action-error">
          {errors
            .map((error) =>
              typeof error === 'string' ? error : error?.message,
            )
            .join('، ')}
        </span>
      )}
    </motion.fieldset>
  );
}

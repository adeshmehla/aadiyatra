import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

interface CustomSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  variant?: 'input' | 'pill' | 'compact';
  className?: string;
  menuAlign?: 'left' | 'right';
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = 'Select option',
  icon,
  variant = 'input',
  className = '',
  menuAlign = 'left',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected = options.find(o => o.value === value);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const triggerBase =
    variant === 'pill'
      ? 'min-h-[44px] px-4 rounded-pill border border-line bg-white hover:border-text text-sm font-medium'
      : variant === 'compact'
      ? 'min-h-[36px] px-3 rounded-input border border-line bg-surface hover:bg-white hover:border-text text-xs font-medium'
      : 'w-full min-h-[48px] px-3.5 rounded-input border border-line bg-white hover:border-text text-sm sm:text-base font-medium';

  return (
    <div ref={containerRef} className={`relative ${isOpen ? 'z-50' : 'z-10'} ${className}`}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(prev => !prev)}
        className={`${triggerBase} flex items-center justify-between gap-2.5 text-text transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-text`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {icon && <span className="text-accent shrink-0">{icon}</span>}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-text-2 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-text' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-labelledby={id}
          className={`absolute ${
            menuAlign === 'right' ? 'right-0' : 'left-0'
          } top-[calc(100%+6px)] min-w-full w-max max-w-[min(320px,90vw)] max-h-64 overflow-y-auto rounded-card border border-line bg-white shadow-sh-2 py-1.5 divide-y divide-line-soft`}
        >
          {options.map(opt => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-surface transition-colors cursor-pointer ${
                  isSelected ? 'bg-accent-soft/50' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm truncate ${
                        isSelected ? 'font-semibold text-accent' : 'font-medium text-text'
                      }`}
                    >
                      {opt.label}
                    </span>
                    {opt.badge && (
                      <span className="px-2 py-0.5 rounded-pill bg-surface border border-line-soft text-xs font-medium text-text-2 shrink-0">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  {opt.description && (
                    <span className="text-xs text-text-2 block truncate mt-0.5">
                      {opt.description}
                    </span>
                  )}
                </div>

                {isSelected && <Check className="w-4 h-4 text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React from 'react';

interface SearchPillProps {
  destinationsText: string;
  dateText: string;
  travellersText: string;
  onClick: () => void;
  className?: string;
}

export const SearchPill: React.FC<SearchPillProps> = ({
  destinationsText,
  dateText,
  travellersText,
  onClick,
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-3 px-4 min-h-[44px] h-[44px] rounded-pill bg-white border border-line-soft shadow-sh-1 hover:shadow-sh-2 transition-all duration-t focus-visible:ring-2 focus-visible:ring-text cursor-pointer ${className}`}
      aria-label="Edit search parameters"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-text truncate max-w-[280px] sm:max-w-md">
        <span className="truncate">{destinationsText || 'Anywhere'}</span>
        <span className="text-line">·</span>
        <span className="text-text-2 font-normal truncate">{dateText || 'Anytime'}</span>
        <span className="text-line">·</span>
        <span className="text-text-2 font-normal truncate">{travellersText}</span>
      </div>

      <div className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center shrink-0">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>
    </button>
  );
};

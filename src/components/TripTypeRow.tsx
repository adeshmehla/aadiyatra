import React from 'react';
import { Link } from 'react-router-dom';

const TRIP_TYPES = [
  { label: 'Couple', path: '/packages?trip=couple' },
  { label: 'Family', path: '/packages?trip=family' },
  { label: 'Friends', path: '/packages?trip=group' },
  { label: 'Solo', path: '/packages?trip=adventure' },
  { label: 'School & College', path: '/packages?trip=group' },
];

export const TripTypeRow: React.FC = () => {
  return (
    <div className="container-page mt-8 mb-12 sm:mb-16">
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-sm">
        <span className="text-secondary font-medium mr-1 select-none">
          Planning something specific?
        </span>
        {TRIP_TYPES.map(item => (
          <Link
            key={item.label}
            to={item.path}
            className="chip text-text-2 hover:text-text hover:border-line transition-all duration-t shadow-sh-1"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

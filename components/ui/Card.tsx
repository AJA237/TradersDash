import React from 'react';

// Fix: Updated CardProps to extend React.HTMLAttributes<HTMLDivElement> to allow passing props like onClick.
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '', ...props }) => {
  return (
    <div {...props} className={`bg-gray-800/50 border border-gray-700/50 rounded-lg p-4 shadow-lg ${className}`}>
      {children}
    </div>
  );
};

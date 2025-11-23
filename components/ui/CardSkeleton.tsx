import React from 'react';

const CardSkeleton: React.FC = () => {
  return (
    <div className="group relative aspect-[3/4] overflow-hidden rounded-lg bg-gray-900/40 border border-gray-800">
      <div className="w-full h-full animate-pulse-bg"></div>
    </div>
  );
};

export default CardSkeleton;

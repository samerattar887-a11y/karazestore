import React from 'react';

const BranchCardSkeleton: React.FC = () => {
    return (
        <div className="relative group aspect-[9/10] overflow-hidden rounded-xl shadow-lg shadow-black/40 border border-gray-800 bg-gray-900/40">
            <div className="absolute inset-0 w-full h-1/2 animate-pulse-bg"></div>
            <div className="relative h-full flex flex-col justify-end p-6">
                <div className="h-10 w-1/2 rounded-md animate-pulse-bg mb-2"></div>
                <div className="h-5 w-3/4 rounded-md animate-pulse-bg mb-4"></div>
                <div className="h-8 w-full rounded-md animate-pulse-bg mb-4"></div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="h-12 w-full rounded-md animate-pulse-bg"></div>
                    <div className="h-12 w-full rounded-md animate-pulse-bg"></div>
                </div>
            </div>
        </div>
    );
};

export default BranchCardSkeleton;

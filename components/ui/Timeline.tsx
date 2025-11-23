import React from 'react';
import { TimelineItem } from '../../types';
import { Star } from 'lucide-react';

interface TimelineProps {
  items: TimelineItem[];
}

const Timeline: React.FC<TimelineProps> = ({ items }) => {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      {/* The central line with glow effect */}
      <div 
        className="absolute left-4 md:left-1/2 w-0.5 h-full bg-gray-800" 
        aria-hidden="true"
      >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-full bg-amber-400/20 blur-sm"></div>
      </div>


      {items.map((item, index) => (
        <div key={item.id} className="relative mb-8">
          <div className="flex items-center">
            {/* Dot */}
            <div className="absolute left-4 md:left-1/2 -translate-x-1/2 z-10">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-gray-900 border-2 border-amber-500">
                 <Star className="w-4 h-4 text-amber-400" />
                 <div className="absolute inset-0 rounded-full bg-amber-400/30 blur-md animate-pulse-subtle"></div>
              </div>
            </div>
            
            {/* Content Card container */}
            <div className={`w-full pl-12 md:pl-0 md:w-1/2 ${index % 2 === 0 ? 'md:pr-8' : 'md:pl-8 md:ml-auto'}`}>
               <div className={`p-5 rounded-lg bg-gray-900/70 backdrop-blur-sm border border-gray-800 shadow-lg animate-fade-in-quick transition-all duration-300 hover:border-amber-600/70 hover:shadow-amber-500/10 ${index % 2 === 0 ? 'md:text-right' : 'md:text-left'}`}>
                  <p className="text-amber-400 font-semibold mb-1">{item.year}</p>
                  <h3 className="text-xl font-bold text-white font-playfair">{item.title}</h3>
                  <p className="text-gray-400 mt-2 text-sm">{item.description}</p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Timeline;
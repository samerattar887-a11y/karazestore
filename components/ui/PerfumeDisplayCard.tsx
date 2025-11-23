import React, { useState, useEffect, useRef } from 'react';
import { Product } from '../../types';
import useOnScreen from '../../hooks/useOnScreen';

// Helper function to safely extract the Arabic string from a value that might be an i18n object or a plain string.
const geti18nValue = (value: any, lang: 'ar' | 'en' = 'ar'): string => {
    if (!value) return '';
    
    let processedValue = value;
    
    // Check if it's a string that looks like JSON and try to parse it
    if (typeof value === 'string' && (value.trim().startsWith('{') || value.trim().startsWith('['))) {
        try {
            processedValue = JSON.parse(value);
        } catch (e) {
            // Not valid JSON, treat as regular string
        }
    }

    if (typeof processedValue === 'string') {
        return processedValue;
    }
    
    if (typeof processedValue === 'object' && processedValue !== null) {
        if (processedValue[lang]) {
            return processedValue[lang];
        }
        // Fallback for objects without the specific lang key
        const keys = Object.keys(processedValue);
        if (keys.length > 0) return String(processedValue[keys[0]]);
    }
    
    return String(value);
}


interface PerfumeDisplayCardProps {
  product: Product;
  onClick: () => void;
}

const PerfumeDisplayCard: React.FC<PerfumeDisplayCardProps> = ({ product, onClick }) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  
  const cardRef = useRef<HTMLDivElement | null>(null);
  const isOnScreen = useOnScreen(cardRef);

  useEffect(() => {
    let interval: number | undefined;
    if (isOnScreen && !isHovering && product.images && product.images.length > 1) {
      interval = window.setInterval(() => {
        setCurrentImageIndex(prevIndex => (prevIndex + 1) % product.images.length);
      }, 1500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOnScreen, isHovering, product.id, product.images]);

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      className="group cursor-pointer flex flex-col items-center text-center transition-all duration-300"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Image container */}
      <div className="relative w-full aspect-square overflow-hidden rounded-lg shadow-lg transform transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-amber-500/20 border border-gray-800 hover:border-amber-800/80 bg-black">
        <img
          key={currentImageIndex} // Key to re-trigger animation on change
          src={product.images[currentImageIndex] || product.images[0]}
          alt={geti18nValue(product.name)}
          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110 animate-fade-in-quick"
          loading="lazy"
        />
      </div>
      
      {/* Name below image */}
      <div className="mt-4 w-full px-1">
        <h3 className="font-playfair text-xl font-bold gold-gradient-text truncate text-glow">
          {geti18nValue(product.name)}
        </h3>
      </div>
    </div>
  );
};

export default PerfumeDisplayCard;
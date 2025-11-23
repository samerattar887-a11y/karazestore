
import React, { useState, useEffect, useRef } from 'react';
import { Product, CartItem } from '../../types';
import Shine from './Shine';
import { ShoppingCart, CheckCircle } from 'lucide-react';
import useOnScreen from '../../hooks/useOnScreen';

interface ProductCardProps {
  product: Product;
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
  onBuyNow: (item: Omit<CartItem, 'id'>) => void;
  onViewDetails: () => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart, onBuyNow, onViewDetails }) => {
  const [selectedSize, setSelectedSize] = useState(
    product.sizes && product.sizes.length > 0 ? product.sizes[0] : null
  );
  const [added, setAdded] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  // Optimization states
  const cardRef = useRef<HTMLDivElement | null>(null);
  const isOnScreen = useOnScreen(cardRef);
  const [isHovering, setIsHovering] = useState(false);
  const [isPausedManually, setIsPausedManually] = useState(false);
  const pauseTimeoutRef = useRef<number | null>(null);

  // Effect to manage the automatic slider
  useEffect(() => {
    let intervalId: number | undefined;

    if (isOnScreen && !isHovering && !isPausedManually && product.images && product.images.length > 1) {
      intervalId = window.setInterval(() => {
        setCurrentImageIndex(prevIndex => (prevIndex + 1) % product.images.length);
      }, 1500);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isOnScreen, isHovering, isPausedManually, product.id, product.images]);

  // Effect to clean up the pause timeout on unmount
  useEffect(() => {
    return () => {
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
      }
    };
  }, []);

  const handleThumbnailClick = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setCurrentImageIndex(index);
    
    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }
    
    setIsPausedManually(true);
    
    pauseTimeoutRef.current = window.setTimeout(() => {
      setIsPausedManually(false);
      pauseTimeoutRef.current = null;
    }, 5000); // 5-second pause
  };


  const handleAddToCart = () => {
    if (!selectedSize) return;

    onAddToCart({
      productId: product.id,
      name: product.name,
      image: product.images[0],
      size: selectedSize.size,
      price: selectedSize.price,
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (!selectedSize) return;
    onBuyNow({
      productId: product.id,
      name: product.name,
      image: product.images[0],
      size: selectedSize.size,
      price: selectedSize.price,
      quantity: 1,
    });
  };

  const hasSizes = product.sizes && product.sizes.length > 0;

  return (
    <div 
        ref={cardRef}
        className="group bg-gray-900/40 border border-gray-800 rounded-lg shadow-lg shadow-black/30 overflow-hidden transform transition-all duration-300 hover:shadow-2xl hover:shadow-amber-400/20 hover:border-amber-900/80 hover:scale-[1.02] flex flex-col"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
    >
      <div className="relative overflow-hidden cursor-pointer" onClick={onViewDetails}>
        <img key={currentImageIndex} src={product.images[currentImageIndex]} alt={product.name} className="w-full h-72 object-cover transition-all duration-500 group-hover:scale-110 animate-fade-in-quick" />
        <Shine />
        {!product.isAvailable && (
             <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                <span className="text-white text-xl font-bold border-2 border-red-500/50 text-red-500/80 px-4 py-2 rounded-lg">غير متوفر</span>
            </div>
        )}
         {product.images && product.images.length > 1 && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-full flex justify-center items-center gap-2 p-2 bg-black/30 backdrop-blur-sm">
            {product.images.map((img, index) => (
                <button
                key={index}
                onClick={(e) => handleThumbnailClick(e, index)}
                className={`relative w-12 h-12 rounded-md overflow-hidden border-2 transition-all duration-300 ease-in-out
                    ${currentImageIndex === index ? 'border-amber-400 scale-110 shadow-lg shadow-amber-500/20' : 'border-gray-700/80 opacity-60 hover:opacity-100 hover:border-amber-400/50'}`}
                >
                    <img src={img} alt={`${product.name} thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                    {/* Active indicator with subtle animation */}
                    <div
                        className={`absolute bottom-[-2px] left-0 right-0 h-[3px] bg-amber-400 transition-transform duration-300 ease-out origin-left transform
                        ${currentImageIndex === index ? 'scale-x-100' : 'scale-x-0'}`}
                    />
                </button>
            ))}
            </div>
        )}
      </div>
      <div className="p-5 flex flex-col justify-between flex-grow">
        <div>
            <h3 className="text-2xl font-bold gold-gradient-text mb-2 cursor-pointer font-playfair" onClick={onViewDetails}>{product.name}</h3>
            <p className="text-gray-400 text-sm mb-4 h-10">{product.description}</p>
        </div>
        
        <div>
            {hasSizes && (
            <div className="my-4">
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-400 mb-2 text-center">اختر الحجم</label>
                    <div className="flex justify-center gap-2 flex-wrap">
                        {product.sizes.map(size => (
                            <button
                            key={size.size}
                            onClick={() => setSelectedSize(size)}
                            disabled={!product.isAvailable}
                            className={`px-4 py-2 text-sm rounded-md transition-all duration-300 border transform 
                                ${selectedSize?.size === size.size 
                                    ? 'gold-gradient-bg text-black border-amber-300 shadow-md shadow-amber-400/10 scale-110' 
                                    : 'bg-transparent border-gray-600 text-gray-300 hover:border-amber-600/70 hover:text-amber-300 hover:scale-105'}
                                ${!product.isAvailable ? 'cursor-not-allowed opacity-50' : ''}`}
                            >
                            {size.size}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="text-center bg-black/20 py-3 rounded-lg border border-gray-800 min-h-[78px] flex flex-col justify-center">
                    {selectedSize ? (
                        <>
                         <p className="text-sm text-gray-400">السعر</p>
                          <div key={selectedSize.price} className="animate-fade-in-quick">
                              <p className="text-2xl font-bold text-white">
                                  <span className="gold-gradient-text">{selectedSize.price.toLocaleString()}</span>
                                  <span className="text-base text-gray-400 mr-1"> دينار</span>
                              </p>
                          </div>
                        </>
                    ) : (
                        <p className="text-gray-400 flex items-center justify-center">اختر حجماً لعرض السعر</p>
                    )}
                </div>
            </div>
            )}

            <div className="relative">
                <div className="flex items-center gap-2 mt-4">
                    <button
                        onClick={handleBuyNow}
                        disabled={!product.isAvailable || !selectedSize}
                        className={`px-4 py-2 rounded-md text-sm font-semibold transition-all duration-300
                        ${!product.isAvailable || !selectedSize 
                            ? 'border border-gray-700 text-gray-500 cursor-not-allowed' 
                            : 'gold-gradient-bg text-black'
                        }`}
                    >
                        شراء الآن
                    </button>
                    <button
                        onClick={handleAddToCart}
                        disabled={!product.isAvailable || !selectedSize || added}
                        className={`flex-grow px-4 py-2 rounded-md text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2
                        ${!product.isAvailable || !selectedSize ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                        : added ? 'bg-green-600 text-white animate-button-bounce-on-add' : 'gold-gradient-bg text-black'}
                        `}
                    >
                        {added ? <><CheckCircle size={18}/> تمت الإضافة</> : <><ShoppingCart size={18}/> إضافة للسلة</>}
                    </button>
                </div>
                 {added && (
                    <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-green-600 text-white text-xs whitespace-nowrap font-bold px-3 py-1.5 rounded-full shadow-lg animate-fade-slide-down">
                        تمت الإضافة!
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;

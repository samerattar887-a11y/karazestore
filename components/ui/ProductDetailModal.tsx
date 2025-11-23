import React, { useState, useEffect } from 'react';
import { Product, CartItem } from '../../types';
import { ShoppingCart, CheckCircle, X, Plus, Minus, ArrowRight } from 'lucide-react';

interface ProductDetailModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
  onGoToCart: () => void;
  onShopMore: () => void;
  cartItemCount: number;
}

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

const ProductDetailModal: React.FC<ProductDetailModalProps> = ({ product, onClose, onAddToCart, onGoToCart, onShopMore, cartItemCount }) => {
  const [selectedSize, setSelectedSize] = useState(
    product.sizes && product.sizes.length > 0 ? product.sizes[0] : null
  );
  const [added, setAdded] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Handle escape key press to close modal
  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  const handleAddToCart = () => {
    if (!selectedSize) return;

    onAddToCart({
      productId: product.id,
      name: product.name,
      image: product.images[0],
      size: selectedSize.size,
      price: selectedSize.price,
      quantity: quantity,
    });
    setAdded(true);
    setTimeout(() => {
        setAdded(false);
        setQuantity(1); // Reset quantity after adding
    }, 2000);
  };

  const hasSizes = product.sizes && product.sizes.length > 0;
  const productName = geti18nValue(product.name);

  return (
    <div 
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in-quick" 
        onClick={onClose}
    >
        <div 
            className="bg-gray-900/80 border border-gray-800 rounded-lg shadow-2xl shadow-black/50 w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden"
            onClick={(e) => e.stopPropagation()} // Prevent closing modal when clicking inside
        >
            {/* Image Gallery */}
            <div className="relative overflow-hidden h-80 md:h-auto md:w-1/2 flex-shrink-0 group">
                 <img key={currentImageIndex} src={product.images[currentImageIndex]} alt={productName} className="w-full h-full object-cover transition-all duration-500 animate-fade-in-quick group-hover:scale-125" />
                 {!product.isAvailable && (
                     <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                        <span className="text-white text-xl font-bold border-2 border-red-500/50 text-red-500/80 px-4 py-2 rounded-lg">غير متوفر</span>
                    </div>
                )}
                 {product.images && product.images.length > 1 && (
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-full flex justify-center items-center gap-2 p-2 bg-black/20 backdrop-blur-sm">
                    {product.images.map((img, index) => (
                        <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-12 h-12 rounded-md overflow-hidden border-2 transition-all duration-300
                            ${currentImageIndex === index ? 'border-amber-400 scale-110' : 'border-transparent opacity-70 hover:opacity-100 hover:border-amber-400/50'}`}
                        >
                        <img src={img} alt={`${productName} thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                        </button>
                    ))}
                    </div>
                )}
            </div>

            {/* Product Details */}
            <div className="p-6 md:p-8 flex flex-col overflow-y-auto md:w-1/2 flex-grow">
                <div>
                    <div className="flex justify-between items-start">
                        <h2 className="text-3xl font-bold gold-gradient-text mb-2 font-playfair">{productName}</h2>
                        <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
                            <X size={28} />
                        </button>
                    </div>
                    <p className="text-gray-400 text-sm mb-6">{product.description}</p>
                </div>
                
                <div className="mt-auto">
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
                                          <span className="gold-gradient-text">{(selectedSize.price * quantity).toLocaleString()}</span>
                                          <span className="text-base text-gray-400 mr-1"> دينار</span>
                                      </p>
                                      {quantity > 1 && <p className="text-xs text-gray-500 mt-1">({selectedSize.price.toLocaleString()} للقطعة)</p>}
                                  </div>
                                </>
                            ) : (
                                <p className="text-gray-400 flex items-center justify-center">اختر حجماً لعرض السعر</p>
                            )}
                        </div>
                    </div>
                    )}
                    
                    {/* Quantity Selector */}
                    <div className="flex items-center justify-center gap-4 my-6">
                        <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="p-2 text-gray-400 hover:text-white bg-gray-700 rounded-full"><Minus size={18} /></button>
                        <span className="text-2xl font-medium w-12 text-center">{quantity}</span>
                        <button onClick={() => setQuantity(q => q + 1)} className="p-2 text-gray-400 hover:text-white bg-gray-700 rounded-full"><Plus size={18} /></button>
                    </div>

                    {/* Action Buttons */}
                    <div className="relative mt-4">
                        <button
                            onClick={handleAddToCart}
                            disabled={!product.isAvailable || !selectedSize || added}
                            className={`w-full px-4 py-3 rounded-md text-base font-semibold transition-all duration-300 flex items-center justify-center gap-2
                            ${!product.isAvailable || !selectedSize ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                            : added ? 'bg-green-600 text-white' : 'gold-gradient-bg text-black'}
                            `}
                        >
                            {added ? <><CheckCircle size={20}/> تمت الإضافة للسلة</> : <><ShoppingCart size={20}/> إضافة للسلة</>}
                        </button>
                    </div>
                    
                    {/* Post-add actions */}
                    {added && (
                        <div className="mt-4 text-center animate-fade-in-quick">
                             <p className="text-green-400 mb-4">تمت إضافة "{productName}" إلى سلتك!</p>
                             <div className="flex flex-col sm:flex-row gap-3">
                                <button onClick={onGoToCart} className="flex-1 flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2 px-4 rounded-md transition-colors">
                                    <span>الذهاب للسلة ({cartItemCount})</span> <ArrowRight size={16} />
                                </button>
                                <button onClick={onShopMore} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md transition-colors">
                                    متابعة التسوق
                                </button>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    </div>
  );
};

export default ProductDetailModal;
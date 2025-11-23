import React from 'react';
import { CartItem } from '../../types';
import { X, Plus, Minus, ShoppingCart as ShoppingCartIcon, Trash2 } from 'lucide-react';

interface CartDropdownProps {
  cart: CartItem[];
  cartTotal: number;
  onClose: () => void;
  onUpdateQuantity: (itemId: string, newQuantity: number) => void;
  onRemoveFromCart: (itemId: string) => void;
  onCheckout: () => void;
  onViewFullCart: () => void;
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

const CartDropdown: React.FC<CartDropdownProps> = ({ cart, cartTotal, onClose, onUpdateQuantity, onRemoveFromCart, onCheckout, onViewFullCart }) => {
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50" aria-modal="true" role="dialog">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in-quick" onClick={onClose} />
      
      {/* Sidebar Panel */}
      <div className="fixed top-0 right-0 h-full w-full max-w-md bg-gray-900 border-l border-amber-900/50 shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="p-4 flex justify-between items-center border-b border-gray-800 flex-shrink-0">
          <h3 className="font-bold text-xl gold-gradient-text font-playfair">
            سلة التسوق ({cartItemCount} {cartItemCount === 1 ? 'منتج' : cartItemCount === 2 ? 'منتجان' : 'منتجات'})
          </h3>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-white rounded-full hover:bg-gray-800 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Body (Item List or Empty State) */}
        {cart.length === 0 ? (
          <div className="flex-grow flex flex-col items-center justify-center text-center p-8">
            <ShoppingCartIcon size={60} className="text-gray-700 mb-4" />
            <h4 className="text-xl text-white font-semibold mb-2">سلتك تبدو فارغة</h4>
            <p className="text-gray-400 mb-6">أضف بعض العطور الرائعة لتبدأ.</p>
            <button onClick={onClose} className="btn-outline-gold">
              واصل التسوق
            </button>
          </div>
        ) : (
          <div className="flex-grow p-4 overflow-y-auto space-y-4">
            {cart.map(item => (
              <div key={item.id} className="flex gap-4 bg-black/20 p-3 rounded-lg border border-gray-800 transition-colors hover:border-gray-700">
                <img src={item.image} alt={geti18nValue(item.name)} className="w-20 h-20 rounded-md object-cover flex-shrink-0" />
                <div className="flex-grow flex flex-col justify-between overflow-hidden">
                  <div>
                    <h4 className="font-semibold text-base text-white truncate">{geti18nValue(item.name)}</h4>
                    <p className="text-sm text-gray-400">{item.size}</p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                     <p className="text-base font-bold text-amber-400">{(item.price * item.quantity).toLocaleString()} <span className="text-xs">د.ع</span></p>
                    <div className="flex items-center gap-3 bg-gray-800 border border-gray-700 rounded-full p-1">
                      <button onClick={() => onUpdateQuantity(item.id, item.quantity - 1)} className="p-1 text-gray-400 hover:text-white bg-gray-700 rounded-full transition-colors"><Minus size={14} /></button>
                      <span className="text-base font-medium w-5 text-center">{item.quantity}</span>
                      <button onClick={() => onUpdateQuantity(item.id, item.quantity + 1)} className="p-1 text-gray-400 hover:text-white bg-gray-700 rounded-full transition-colors"><Plus size={14} /></button>
                    </div>
                  </div>
                </div>
                <button onClick={() => onRemoveFromCart(item.id)} className="text-gray-500 hover:text-red-500 transition-colors self-center flex-shrink-0 p-1">
                    <Trash2 size={18}/>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-gray-800 flex-shrink-0 bg-gray-900/80 backdrop-blur-sm">
            <div className="flex justify-between items-center mb-4">
              <span className="text-gray-300 text-lg">المجموع الفرعي:</span>
              <span className="font-bold text-2xl text-amber-400">{cartTotal.toLocaleString()} <span className="text-lg">د.ع</span></span>
            </div>
            <button onClick={onCheckout} className="w-full gold-gradient-bg text-black font-bold py-3 rounded-md text-lg">
              إتمام الشراء
            </button>
            <button onClick={onViewFullCart} className="w-full text-center text-sm text-gray-400 hover:text-amber-300 mt-3 transition-colors">
              أو عرض السلة الكاملة
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartDropdown;
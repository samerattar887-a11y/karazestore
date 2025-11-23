import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
// FIX: Add ArrowLeft to lucide-react imports. - This is already done. Removing comment.
import { Home, ShoppingCart, MapPin, UserCog, LogIn, X, Menu, Package, Settings, BarChart2, UploadCloud, ArrowDown, Plus, Minus, BookOpen, Edit3, Trash2, Mail, Phone, CheckCircle, Eye, Search, Map, Bot, AlertTriangle, Info, ImageIcon, FileText, CreditCard, Download, DollarSign, PackageX, Star, CornerUpRight, ArrowRight, Facebook, Instagram, Youtube, Loader2, ArrowLeft, ArrowUp, ChevronsUpDown, Filter, Crown, Gem, Landmark, ScrollText, FlaskConical, Feather, Bell, Video, Image as ImageIconLucide, Type, MessageSquare, Printer, ShieldCheck, Copy, RefreshCw } from 'lucide-react';
// FIX: Import new types from types.ts
import { Product, Category, CartItem, Order, Branch, PaymentMethod, AboutUsContent, TimelineItem, ChatbotConfig, BrandConfig, AdminNotification, LandingPageConfig } from './types';
import { COUNTRIES, DEFAULT_BRAND_CONFIG, DEFAULT_LANDING_PAGE_CONFIG } from './constants';
import useLocalStorage from './hooks/useLocalStorage';
import Chatbot from './components/Chatbot';
import ProductDetailModal from './components/ui/ProductDetailModal';
import CartDropdown from './components/ui/CartDropdown';
import { exportOrdersToPDF, exportOrdersToXLSX } from './services/exportService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import ProductCard from './components/ui/ProductCard';
import { supabase } from './services/supabaseClient';
import { uploadFileAndGetUrl } from './services/storageService';
import SearchBar from './components/ui/SearchBar';
import Timeline from './components/ui/Timeline';
import InvoiceTemplate from './components/ui/InvoiceTemplate';
import CardSkeleton from './components/ui/CardSkeleton';
import BranchCardSkeleton from './components/ui/BranchCardSkeleton';
import LandingPage from './components/ui/LandingPage';
import PerfumeDisplayCard from './components/ui/PerfumeDisplayCard';

type Page = 'home' | 'perfumes' | 'branches' | 'about' | 'cart' | 'checkout' | 'admin' | 'privacy' | 'terms' | 'contact';
type AdminPage = 'dashboard' | 'products' | 'orders' | 'branches' | 'statement' | 'settings';
type SettingsPage = 'homepage' | 'about-us' | 'brand' | 'bot' | 'notifications' | 'landing-page';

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

const formatDisplayPhoneNumber = (phone: string): string => {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');

  // International Iraqi format: +964 7xx xxx xxxx
  if (cleaned.startsWith('964')) {
      const localPart = cleaned.substring(3);
      if (localPart.length === 10) { // e.g., 7512328287
          return `+964 ${localPart.substring(0, 3)} ${localPart.substring(3, 6)} ${localPart.substring(6)}`;
      }
      if (localPart.length === 9) { // e.g., 771234567
          return `+964 ${localPart.substring(0, 3)} ${localPart.substring(3, 6)} ${localPart.substring(6)}`;
      }
  }

  // Local Iraqi format: 07xx xxx xxxx
  if (cleaned.startsWith('07') && cleaned.length === 11) {
    return `${cleaned.substring(0, 4)} ${cleaned.substring(4, 7)} ${cleaned.substring(7)}`;
  }

  return phone; // Fallback for other formats
};

// Notification and Confirmation Components
interface NotificationMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info' | 'admin';
  onClick?: () => void;
}

const Notification: React.FC<NotificationMessage & { onDismiss: () => void }> = ({ message, type, onClick, onDismiss }) => {
    const icons = {
        success: <CheckCircle className="text-green-300" size={20} />,
        error: <AlertTriangle className="text-red-300" size={20} />,
        info: <Info className="text-blue-300" size={20} />,
        admin: <ShoppingCart className="text-amber-300" size={20} />,
    };
    const colors = {
        success: 'border-green-500/50 bg-green-900/40',
        error: 'border-red-500/50 bg-red-900/40',
        info: 'border-blue-500/50 bg-blue-900/40',
        admin: 'border-amber-500/50 bg-amber-900/40',
    };

    const handleContainerClick = (e: React.MouseEvent) => {
        if (onClick) {
            onClick();
            onDismiss(); // Dismiss on click
        }
    };

    const handleDismissClick = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent container click from firing
        onDismiss();
    };

    return (
        <div 
            className={`flex items-center w-full max-w-sm p-4 text-gray-200 bg-gray-800 rounded-lg shadow-lg border ${colors[type]} backdrop-blur-md animate-fade-in-quick ${onClick ? 'cursor-pointer hover:bg-gray-700/80' : ''}`}
            onClick={handleContainerClick}
        >
            {icons[type]}
            <div className="ml-3 text-sm font-normal">{message}</div>
            <button type="button" className="ml-auto -mx-1.5 -my-1.5 p-1.5 text-gray-400 hover:text-white rounded-lg" onClick={handleDismissClick}>
                <X size={20} />
            </button>
        </div>
    );
};

const NotificationContainer: React.FC<{ notifications: NotificationMessage[]; onDismiss: (id: number) => void }> = ({ notifications, onDismiss }) => (
    <div className="fixed top-5 right-5 z-[100] space-y-2">
        {notifications.map(n => <Notification key={n.id} {...n} onDismiss={() => onDismiss(n.id)} />)}
    </div>
);

const ConfirmationModal: React.FC<{
    isOpen: boolean;
    title?: string;
    message: string;
    confirmText?: string;
    onConfirm: () => void;
    onCancel: () => void;
}> = ({ isOpen, title = 'تأكيد الإجراء', message, confirmText = 'تأكيد', onConfirm, onCancel }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/80 z-[90] flex items-center justify-center p-4 animate-fade-in-quick">
            <div className="bg-gray-900 border border-red-800/70 rounded-lg shadow-xl w-full max-w-md text-center p-6">
                <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
                <h3 className="text-lg font-bold text-white mb-2 font-playfair">{title}</h3>
                <p className="text-gray-300 mb-6">{message}</p>
                <div className="flex justify-center gap-4">
                    <button onClick={onCancel} className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-6 rounded">إلغاء</button>
                    <button onClick={onConfirm} className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-6 rounded">{confirmText}</button>
                </div>
            </div>
        </div>
    );
};


// Admin Components defined outside App to prevent re-renders
const AdminLogin: React.FC<{ onLoginSuccess: () => void }> = ({ onLoginSuccess }) => {
    const [email, setEmail] = useState('admin@karaze.com'); // Pre-fill for convenience
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        setError(null);
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        setLoading(false);
        if (error) {
            setError(error.message);
        } else {
            // onAuthStateChange will handle setting isLoggedIn, this just navigates
            onLoginSuccess();
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-black/50">
            <div className="p-8 bg-gray-900 border border-amber-800 rounded-lg shadow-2xl shadow-black text-center w-full max-w-sm">
                <h2 className="text-3xl gold-gradient-text mb-6 font-bold font-playfair">لوحة التحكم</h2>
                <div className="space-y-4">
                     <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="البريد الإلكتروني"
                        className="w-full text-center bg-gray-800 border border-gray-600 text-white rounded-md p-2 focus:ring-amber-500 focus:border-amber-500 transition"
                    />
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setError(null); }}
                        onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                        placeholder="كلمة المرور"
                        className={`w-full text-center bg-gray-800 border ${error ? 'border-red-500' : 'border-gray-600'} text-white rounded-md p-2 focus:ring-amber-500 focus:border-amber-500 transition`}
                    />
                </div>
                 {error && <p className="text-red-500 text-sm my-4">{error === 'Invalid login credentials' ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' : error}</p>}
                <button onClick={handleLogin} disabled={loading} className="w-full gold-gradient-bg text-black font-bold py-2 px-4 rounded-md hover:shadow-lg hover:shadow-amber-500/30 transition mt-6 flex items-center justify-center disabled:opacity-70">
                    {loading ? <Loader2 className="animate-spin" /> : 'دخول'}
                </button>
            </div>
        </div>
    );
};

const ProductForm: React.FC<{ product?: Product | null, onSave: (product: Omit<Product, 'id' | 'images' | 'sizes'>, sizes: Product['sizes'], images: (string | File)[], imagesToRemove: string[]) => Promise<void>, onCancel: () => void }> = ({ product, onSave, onCancel }) => {
    // FIX: Explicitly type formData state to allow both string URLs and File objects for images.
    const [formData, setFormData] = useState<Omit<Product, 'images'> & { images: (string | File)[] }>(() => {
        const initialData = product || { id: '', name: '', category: Category.MEN, sizes: [{size: '50 مل', price: 100}], images: [], description: '', isAvailable: true };
        return { ...initialData, images: initialData.images || [] }; // Ensure images is always an array
    });
    const [isSaving, setIsSaving] = useState(false);
    
    const [imagesToRemove, setImagesToRemove] = useState<string[]>([]);
    
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
    
    const handleAddSize = () => {
        setFormData(prev => ({
            ...prev,
            sizes: [...prev.sizes, { size: '', price: 0 }]
        }));
    };
    
    const handleRemoveSize = (index: number) => {
        setFormData(prev => ({
            ...prev,
            sizes: prev.sizes.filter((_, i) => i !== index)
        }));
    };
    
    const handleSizeChange = (index: number, field: 'size' | 'price', value: string | number) => {
        const newSizes = [...formData.sizes];
        if(field === 'price') {
            newSizes[index][field] = Number(value) || 0;
        } else {
            newSizes[index][field] = value as string;
        }
        setFormData(prev => ({ ...prev, sizes: newSizes }));
    };

    const handleFileSelect = (files: FileList | null) => {
        if (files) {
            const fileArray = Array.from(files);
            setUploadingFiles(prev => [...prev, ...fileArray.map(f => f.name)]);
            setFormData(prev => ({ ...prev, images: [...prev.images, ...fileArray] }));
            setTimeout(() => {
                setUploadingFiles(prev => prev.filter(fName => !fileArray.some(f => f.name === fName)));
            }, 1000);
        }
    };
    
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFileSelect(e.target.files);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        handleFileSelect(e.dataTransfer.files);
    };

     const handleRemoveImage = (indexToRemove: number) => {
        const imageToRemove = formData.images[indexToRemove];
        if (typeof imageToRemove === 'string') {
            setImagesToRemove(prev => [...prev, imageToRemove]);
        }
        setFormData({ ...formData, images: formData.images.filter((_, index) => index !== indexToRemove) });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        const { id, images, sizes, ...productData } = formData;
        await onSave(productData, sizes, images, imagesToRemove);
        setIsSaving(false);
    };
    
    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <form onSubmit={handleSubmit} className="bg-gray-900 p-6 rounded-lg border border-amber-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <h3 className="text-2xl gold-gradient-text mb-4 font-bold font-playfair">{product ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
                 <div className="space-y-4">
                    <input type="text" placeholder="اسم المنتج" value={geti18nValue(formData.name)} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                    <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as Category})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white">
                        {Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <textarea placeholder="الوصف" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" rows={3}></textarea>
                    
                     <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                         <label className="text-gray-300 block mb-2 font-semibold">الأحجام والأسعار</label>
                         <div className="space-y-2">
                             {formData.sizes.map((size, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <input type="text" placeholder="الحجم (e.g., 50 مل)" value={size.size} onChange={e => handleSizeChange(index, 'size', e.target.value)} className="flex-1 bg-gray-700 border border-gray-600 rounded p-2 text-white" required/>
                                    <input type="number" placeholder="السعر" value={size.price} onChange={e => handleSizeChange(index, 'price', e.target.value)} className="w-28 bg-gray-700 border border-gray-600 rounded p-2 text-white" required/>
                                    <button type="button" onClick={() => handleRemoveSize(index)} className="p-2 bg-red-600/50 hover:bg-red-600 text-white rounded"><Trash2 size={16} /></button>
                                </div>
                             ))}
                         </div>
                         <button type="button" onClick={handleAddSize} className="mt-3 w-full border border-dashed border-gray-600 hover:border-amber-500 text-gray-400 hover:text-amber-400 py-2 rounded-lg transition text-sm">
                             إضافة حجم جديد
                         </button>
                    </div>

                     <div>
                        <label className="text-gray-400 block mb-2">صور المنتج</label>
                        <div className="p-3 bg-gray-800/50 rounded-lg border border-gray-700">
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-3">
                                {formData.images?.map((img, index) => {
                                    const imgSrc = typeof img === 'string' ? img : URL.createObjectURL(img);
                                    return (
                                        <div key={index} className="relative group aspect-square">
                                            <img src={imgSrc} alt={`preview ${index}`} className="w-full h-full object-cover rounded-md" />
                                            <button type="button" onClick={() => handleRemoveImage(index)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all hover:scale-125">
                                                <X size={14} />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                             {uploadingFiles.length > 0 && (
                                <div className="my-3 space-y-2">
                                    {uploadingFiles.map(fileName => (
                                        <div key={fileName}>
                                            <p className="text-xs text-gray-400 mb-1 truncate">جاري رفع: {fileName}</p>
                                            <div className="progress-bar">
                                                <div className="progress-bar-inner w-full"></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
                                onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }}
                                onDrop={handleDrop}
                                className={`group w-full border-2 border-dashed rounded-lg cursor-pointer flex flex-col items-center justify-center text-center transition-colors h-24
                                ${isDragging ? 'border-amber-500 bg-amber-900/20' : 'border-gray-600 hover:border-amber-600 hover:bg-gray-800/50'}`}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="hidden"
                                    multiple
                                />
                                <div className="text-gray-400">
                                    <UploadCloud className="mx-auto h-8 w-8 mb-1 transition-transform group-hover:scale-110" />
                                    <p className="text-xs">إضافة صور (اسحب وأفلت أو انقر)</p>
                                </div>
                            </div>
                        </div>
                    </div>

                     <div className="flex items-center">
                        <input type="checkbox" id="isAvailable" checked={formData.isAvailable} onChange={e => setFormData({...formData, isAvailable: e.target.checked})} className="w-4 h-4 text-amber-600 bg-gray-700 border-gray-600 rounded focus:ring-amber-500"/>
                        <label htmlFor="isAvailable" className="ml-2 text-sm font-medium text-gray-300">متوفر؟</label>
                    </div>
                 </div>
                <div className="mt-6 flex justify-end gap-4">
                    <button type="button" onClick={onCancel} className="bg-gray-600 text-white px-4 py-2 rounded">إلغاء</button>
                    <button type="submit" disabled={isSaving} className="gold-gradient-bg text-black px-6 py-2 rounded flex items-center gap-2">
                         {isSaving ? <> <Loader2 size={16} className="animate-spin" /> جاري الحفظ... </> : 'حفظ'}
                    </button>
                </div>
            </form>
        </div>
    );
};

const AboutUsSettings: React.FC<{
    content: AboutUsContent;
    onSave: (newContent: AboutUsContent, mainImageFile: File | null) => void;
    requestConfirmation: (message: string, onConfirm: () => void, options?: { title?: string; confirmText?: string; }) => void;
}> = ({ content, onSave, requestConfirmation }) => {
    const [formData, setFormData] = useState(content);
    const [mainImageFile, setMainImageFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    useEffect(() => {
        setFormData(content);
    }, [content]);

    const handleTimelineChange = (index: number, field: keyof Omit<TimelineItem, 'id'>, value: string) => {
        const newTimeline = [...formData.timelineItems];
        newTimeline[index] = { ...newTimeline[index], [field]: value };
        setFormData({ ...formData, timelineItems: newTimeline });
    };

    const addTimelineItem = () => {
        setFormData({
            ...formData,
            timelineItems: [
                ...formData.timelineItems,
                { id: `t${Date.now()}`, year: '', title: '', description: '' }
            ]
        });
    };

    const removeTimelineItem = (id: string) => {
        requestConfirmation('هل أنت متأكد من حذف هذه المرحلة الزمنية؟', () => {
             setFormData({
                ...formData,
                timelineItems: formData.timelineItems.filter(item => item.id !== id)
            });
        }, { confirmText: 'نعم، قم بالحذف' });
    };
    
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setMainImageFile(file);
            setFormData({ ...formData, mainImage: URL.createObjectURL(file) });
        }
    };


    const handleSave = () => {
        setIsSaving(true);
        onSave(formData, mainImageFile);
        setTimeout(() => setIsSaving(false), 2000);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl gold-gradient-text font-bold font-playfair">إدارة صفحة "من نحن"</h2>
                <button onClick={handleSave} disabled={isSaving} className={`font-bold px-6 py-2 rounded-md transition-all ${isSaving ? 'bg-green-600 text-white' : 'gold-gradient-bg text-black'}`}>
                     {isSaving ? <span className="flex items-center gap-2"><CheckCircle size={18}/> تم الحفظ!</span> : 'حفظ التغييرات'}
                </button>
            </div>
            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">العنوان الرئيسي</label>
                    <input type="text" value={formData.heading} onChange={e => setFormData({...formData, heading: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">فقرة المقدمة</label>
                    <textarea value={formData.paragraph} onChange={e => setFormData({...formData, paragraph: e.target.value})} rows={4} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white"></textarea>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">الصورة الرئيسية</label>
                    {formData.mainImage && <img src={formData.mainImage} alt="Preview" className="w-full h-48 object-cover rounded-md mb-2 border border-gray-700" />}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-100 file:text-amber-900 hover:file:bg-amber-200 cursor-pointer"/>
                     {isUploading && (
                        <div className="mt-2">
                            <p className="text-xs text-gray-400 mb-1">جاري رفع الصورة...</p>
                            <div className="progress-bar">
                                <div className="progress-bar-inner w-full"></div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800">
                <h3 className="text-xl text-amber-400 mb-4 font-playfair">الخط الزمني لتاريخ الشركة</h3>
                <div className="space-y-4">
                    {formData.timelineItems.map((item, index) => (
                        <div key={item.id} className="p-4 bg-gray-800/50 rounded-lg border border-gray-700 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <input type="text" placeholder="السنة" value={item.year} onChange={e => handleTimelineChange(index, 'year', e.target.value)} className="md:col-span-1 bg-gray-700 border border-gray-600 rounded p-2 text-white" />
                            <input type="text" placeholder="العنوان" value={item.title} onChange={e => handleTimelineChange(index, 'title', e.target.value)} className="md:col-span-2 bg-gray-700 border border-gray-600 rounded p-2 text-white" />
                            <textarea placeholder="الوصف" value={item.description} onChange={e => handleTimelineChange(index, 'description', e.target.value)} rows={2} className="md:col-span-3 bg-gray-700 border border-gray-600 rounded p-2 text-white"></textarea>
                            <button onClick={() => removeTimelineItem(item.id)} className="md:col-span-1 bg-red-600/50 hover:bg-red-600 text-white p-2 rounded flex items-center justify-center gap-2">
                                <Trash2 size={16} /> <span className="hidden lg:inline">حذف</span>
                            </button>
                        </div>
                    ))}
                </div>
                    <button onClick={addTimelineItem} className="mt-4 border border-dashed border-gray-600 hover:border-amber-500 text-gray-400 hover:text-amber-400 w-full py-2 rounded-lg transition">
                    إضافة مرحلة جديدة
                </button>
            </div>
        </div>
    );
};

const getStatusClasses = (status: Order['status']) => {
    switch (status) {
        case 'Pending': return { bg: 'bg-yellow-500/20', text: 'text-yellow-300', border: 'border-yellow-500/30' };
        case 'Shipped': return { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30' };
        case 'Delivered': return { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30' };
        case 'Canceled': return { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-500/30' };
        default: return { bg: 'bg-gray-500/20', text: 'text-gray-300', border: 'border-gray-500/30' };
    }
};

const getStatusArabic = (status: Order['status']) => {
    switch (status) {
        case 'Pending': return 'قيد الانتظار';
        case 'Shipped': return 'تم الشحن';
        case 'Delivered': return 'تم التوصيل';
        case 'Canceled': return 'ملغي';
    }
};


// FIX: Pass setOrderToPrint as an onPrint prop to fix scope issue.
const OrderDetailsModal: React.FC<{ order: Order, onClose: () => void, onStatusChange: (orderId: string, newStatus: Order['status']) => void, onPrint: (order: Order) => void }> = ({ order, onClose, onStatusChange, onPrint }) => {
    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in-quick">
            <div className="bg-gray-900 border border-amber-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="text-xl font-bold gold-gradient-text font-playfair">تفاصيل الطلب: <span className="font-mono">{order.invoiceNumber}</span></h3>
                    <div className="flex items-center gap-2">
                        <button onClick={() => onPrint(order)} className="text-gray-400 hover:text-white p-2 hover:bg-gray-700 rounded-full transition-colors" title="طباعة الفاتورة">
                            <Printer size={20}/>
                        </button>
                        <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={24}/></button>
                    </div>
                </div>
                <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Main Content */}
                    <div className="lg:col-span-3 space-y-6">
                        <div>
                            <h4 className="font-semibold text-amber-400 mb-3 text-lg border-b border-gray-700 pb-2 font-playfair">المنتجات</h4>
                            <div className="space-y-3">
                                {order.items.map(item => (
                                    <div key={item.id} className="flex items-center gap-4 bg-gray-800/50 p-3 rounded-md">
                                        <img src={item.image} alt={geti18nValue(item.name)} className="w-16 h-16 rounded-md object-cover"/>
                                        <div className="flex-grow">
                                            <p className="font-semibold">{geti18nValue(item.name)}</p>
                                            <p className="text-sm text-gray-400">{item.size} &times; {item.quantity}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold text-amber-300">{(item.price * item.quantity).toLocaleString()} <span className="text-xs">د.ع</span></p>
                                            <p className="text-xs text-gray-500">سعر الوحدة: {item.price.toLocaleString()}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    {/* Sidebar */}
                    <div className="lg:col-span-2 space-y-6">
                         <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
                             <h4 className="font-semibold text-amber-400 mb-3 text-lg font-playfair">ملخص الطلب</h4>
                             <div className="space-y-2 text-sm">
                                 <div className="flex justify-between"><span className="text-gray-400">التاريخ:</span><span>{new Date(order.date).toLocaleString('ar-IQ')}</span></div>
                                 <div className="flex justify-between"><span className="text-gray-400">الدفع:</span><span>{order.paymentMethod}</span></div>
                                 <div className="flex justify-between items-center border-t border-gray-700 pt-3 mt-3">
                                     <span className="text-lg font-bold">الإجمالي:</span>
                                     <span className="text-lg font-bold text-amber-400">{order.total.toLocaleString()} د.ع</span>
                                 </div>
                             </div>
                         </div>
                         <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
                             <h4 className="font-semibold text-amber-400 mb-3 text-lg font-playfair">العميل</h4>
                             <p><strong>{order.customerName}</strong></p>
                             <p className="text-gray-400 text-sm">{`${order.address.details}, ${order.address.state}, ${order.address.country}`}</p>
                             <p className="text-gray-400 text-sm" dir="ltr">{formatDisplayPhoneNumber(order.phone)}</p>
                         </div>
                         <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
                             <h4 className="font-semibold text-amber-400 mb-3 text-lg font-playfair">تحديث الحالة</h4>
                              <div className="grid grid-cols-2 gap-2">
                                {(['Pending', 'Shipped', 'Delivered', 'Canceled'] as Order['status'][]).map(status => {
                                    const isActive = order.status === status;
                                    const classes = getStatusClasses(status);
                                    return (
                                        <button 
                                            key={status}
                                            onClick={() => onStatusChange(order.id, status)}
                                            className={`px-3 py-2 text-sm font-semibold rounded-md transition-all duration-200 border text-center
                                                ${isActive 
                                                    ? `${classes.bg.replace('20', '50')} ${classes.text} ${classes.border.replace('30', '80')} scale-105 shadow-lg` 
                                                    : `${classes.bg} ${classes.text} ${classes.border} opacity-70 hover:opacity-100 hover:scale-105`
                                                }`
                                            }
                                        >
                                            {getStatusArabic(status)}
                                        </button>
                                    )
                                })}
                            </div>
                         </div>
                    </div>
                </div>
            </div>
        </div>
    );
};


const HomePageSettings: React.FC<{ heroImage: string; onSave: (imagePreviewUrl: string, imageFile: File | null) => void; }> = ({ heroImage, onSave }) => {
    const [image, setImage] = useState(heroImage);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);

     useEffect(() => {
        setImage(heroImage);
    }, [heroImage]);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImage(URL.createObjectURL(file));
        }
    };

    const handleSaveClick = () => {
        setIsSaving(true);
        onSave(image, imageFile);
        setTimeout(() => setIsSaving(false), 2000);
    };
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl gold-gradient-text font-bold font-playfair">إدارة الواجهة الرئيسية</h2>
                 <button onClick={handleSaveClick} disabled={isSaving} className={`font-bold px-6 py-2 rounded-md transition-all ${isSaving ? 'bg-green-600 text-white' : 'gold-gradient-bg text-black'}`}>
                     {isSaving ? <span className="flex items-center gap-2"><CheckCircle size={18}/> تم الحفظ!</span> : 'حفظ الصورة'}
                </button>
            </div>
            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4">
                <label className="block text-sm font-medium text-gray-400 mb-1">صورة الواجهة الرئيسية (Hero Image)</label>
                {image && <img src={image} alt="Preview" className="w-full h-64 object-cover rounded-md mb-2 border border-gray-700" />}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-100 file:text-amber-900 hover:file:bg-amber-200 cursor-pointer"/>
                <p className="text-xs text-gray-500">اختر صورة جديدة لتغيير الصورة الرئيسية التي تظهر في أعلى الموقع.</p>
            </div>
        </div>
    );
};

const BrandIdentitySettings: React.FC<{
    config: BrandConfig;
    onSave: (partialConfig: Partial<BrandConfig>, files: { logo?: File }) => Promise<void>;
}> = ({ config, onSave }) => {
    const [formData, setFormData] = useState(config);
    const [isSaving, setIsSaving] = useState(false);
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState(config.logoImage);

    useEffect(() => {
        setFormData(config);
        setLogoPreview(config.logoImage);
    }, [config]);
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setLogoFile(file);
            setLogoPreview(URL.createObjectURL(file));
        }
    };

    const handleLinkChange = (platform: 'facebook' | 'instagram' | 'tiktok', value: string) => {
        setFormData(prev => ({
            ...prev,
            socialLinks: { ...prev.socialLinks, [platform]: value }
        }));
    };
    
    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave({ socialLinks: formData.socialLinks }, { logo: logoFile || undefined });
            setLogoFile(null);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl gold-gradient-text font-bold font-playfair">العلامة التجارية</h2>
                <button onClick={handleSave} disabled={isSaving} className={`font-bold px-6 py-2 rounded-md transition-all ${isSaving ? 'bg-gray-600 text-white cursor-not-allowed' : 'gold-gradient-bg text-black'}`}>
                    {isSaving ? <span className="flex items-center gap-2"><Loader2 size={18} className="animate-spin"/> جاري الحفظ...</span> : 'حفظ الإعدادات'}
                </button>
            </div>
            
            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4">
                <h3 className="text-xl text-amber-400 font-playfair">شعار المتجر الرئيسي</h3>
                <div className="flex items-center gap-4">
                    {logoPreview ? <img src={logoPreview} alt="Preview" className="w-20 h-20 object-contain rounded-md p-2 bg-black/20 border border-gray-700" /> : <div className="w-20 h-20 flex items-center justify-center rounded-md bg-black/20 border border-gray-700 text-gray-500 text-xs">لا يوجد شعار</div>}
                    <input type="file" accept="image/*" onChange={handleFileChange} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-100 file:text-amber-900 hover:file:bg-amber-200 cursor-pointer"/>
                </div>
            </div>

            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4">
                 <h3 className="text-xl text-amber-400 font-playfair">روابط التواصل الاجتماعي</h3>
                 <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">Facebook</label>
                    <input type="url" placeholder="https://facebook.com/..." value={formData.socialLinks.facebook} onChange={e => handleLinkChange('facebook', e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">Instagram</label>
                    <input type="url" placeholder="https://instagram.com/..." value={formData.socialLinks.instagram} onChange={e => handleLinkChange('instagram', e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">TikTok</label>
                    <input type="url" placeholder="https://tiktok.com/..." value={formData.socialLinks.tiktok} onChange={e => handleLinkChange('tiktok', e.target.value)} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" />
                </div>
            </div>
        </div>
    );
};

const LandingPageSettings: React.FC<{
    config: LandingPageConfig;
    onSave: (newConfig: LandingPageConfig, files: { logo?: File }) => Promise<void>;
}> = ({ config, onSave }) => {
    const [formData, setFormData] = useState(config);
    const [isSaving, setIsSaving] = useState(false);
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState(config.logoImage);

    useEffect(() => {
        setFormData(config);
        setLogoPreview(config.logoImage);
    }, [config]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setLogoFile(file);
            const previewUrl = URL.createObjectURL(file);
            setLogoPreview(previewUrl);
            setFormData(prev => ({ ...prev, logoImage: previewUrl }));
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave(formData, { logo: logoFile || undefined });
            setLogoFile(null); // Reset after successful save
        } catch (error) {
            console.error("Failed to save landing page settings:", error);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl gold-gradient-text font-bold font-playfair">إعدادات صفحة الهبوط</h2>
                <button onClick={handleSave} disabled={isSaving} className={`font-bold px-6 py-2 rounded-md transition-all ${isSaving ? 'bg-gray-600 text-white cursor-not-allowed' : 'gold-gradient-bg text-black'}`}>
                    {isSaving ? <span className="flex items-center gap-2"><Loader2 size={18} className="animate-spin"/> جاري الحفظ...</span> : 'حفظ الإعدادات'}
                </button>
            </div>

            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4">
                <h3 className="text-xl text-amber-400 font-playfair">تخصيص المحتوى</h3>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">العنوان الرئيسي</label>
                    <input type="text" value={formData.title} onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">نص الزر</label>
                    <input type="text" value={formData.buttonText} onChange={e => setFormData(prev => ({ ...prev, buttonText: e.target.value }))} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">شعار صفحة الهبوط (اختياري)</label>
                    <div className="flex items-center gap-4">
                        {logoPreview ? <img src={logoPreview} alt="Preview" className="w-20 h-20 object-contain rounded-md p-2 bg-black/20 border border-gray-700" /> : <div className="w-20 h-20 flex items-center justify-center rounded-md bg-black/20 border border-gray-700 text-gray-500 text-xs">لا يوجد شعار</div>}
                        <input type="file" accept="image/*" onChange={handleFileChange} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-100 file:text-amber-900 hover:file:bg-amber-200 cursor-pointer"/>
                    </div>
                     <p className="text-xs text-gray-500 mt-2">إذا لم يتم تحديد شعار، سيتم استخدام شعار المتجر الرئيسي.</p>
                </div>
            </div>
        </div>
    );
};


const BranchForm: React.FC<{ branch?: Branch | null, onSave: (branch: Branch, imageFile: File | null) => Promise<void>, onCancel: () => void }> = ({ branch, onSave, onCancel }) => {
    const [formData, setFormData] = useState(branch || { id: '', city: '', address: '', phone: '', image: '', mapLink: ''});
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [mapLinkError, setMapLinkError] = useState('');

    const validateMapLink = (url: string) => {
        if (!url) {
            setMapLinkError('');
            return true; // Allow empty
        }
        try {
            new URL(url);
            setMapLinkError('');
            return true;
        } catch (_) {
            setMapLinkError('الرجاء إدخال رابط URL صالح.');
            return false;
        }
    };

    const handleMapLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setFormData({ ...formData, mapLink: value });
        validateMapLink(value);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setFormData({ ...formData, image: URL.createObjectURL(file) });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateMapLink(formData.mapLink)) {
            return;
        }
        setIsSaving(true);
        await onSave(formData, imageFile);
        // The parent component will handle closing the form, so we don't need to call onCancel or setIsSaving(false) here.
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <form onSubmit={handleSubmit} className="bg-gray-900 p-6 rounded-lg border border-amber-800 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                 <h3 className="text-2xl gold-gradient-text mb-4 font-bold font-playfair">{branch ? 'تعديل الفرع' : 'إضافة فرع جديد'}</h3>
                 <div className="space-y-4">
                    <input type="text" placeholder="المدينة/المنطقة" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                    <input type="text" placeholder="العنوان التفصيلي" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                    <input type="text" placeholder="رقم الهاتف" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                     <div>
                        <input
                            type="url"
                            placeholder="رابط الموقع على خرائط جوجل"
                            value={formData.mapLink}
                            onChange={handleMapLinkChange}
                            className={`w-full bg-gray-800 border rounded p-2 text-white ${mapLinkError ? 'border-red-500' : 'border-gray-600'}`}
                            required
                        />
                        {mapLinkError && <p className="text-red-500 text-xs mt-1">{mapLinkError}</p>}
                    </div>

                     <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">صورة الفرع</label>
                        {formData.image && <img src={formData.image} alt="Preview" className="w-full h-32 object-cover rounded-md mb-2 border border-gray-700" />}
                        <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-100 file:text-amber-900 hover:file:bg-amber-200 cursor-pointer"/>
                    </div>
                 </div>
                 <div className="mt-6 flex justify-end gap-4">
                    <button type="button" onClick={onCancel} className="bg-gray-600 text-white px-4 py-2 rounded">إلغاء</button>
                    <button type="submit" disabled={isSaving || !!mapLinkError} className="gold-gradient-bg text-black px-6 py-2 rounded flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                        {isSaving ? <><Loader2 size={16} className="animate-spin" /> جاري الحفظ...</> : 'حفظ'}
                    </button>
                </div>
            </form>
        </div>
    );
};

// FIX: Add requestConfirmation to props to fix 'Cannot find name' error.
const BranchesSettings: React.FC<{ branches: Branch[], onSaveBranch: (branch: Branch, imageFile: File | null) => Promise<void>, onDeleteBranch: (branchId: string) => Promise<void>, requestConfirmation: (message: string, onConfirm: () => void, options?: { title?: string; confirmText?: string; }) => void }> = ({ branches, onSaveBranch, onDeleteBranch, requestConfirmation }) => {
    const [editingBranch, setEditingBranch] = useState<Branch | null | 'new'>(null);

    const handleSave = async (branch: Branch, imageFile: File | null) => {
        await onSaveBranch(branch, imageFile);
        setEditingBranch(null);
    };

    const handleDelete = (branch: Branch) => {
         requestConfirmation(`هل أنت متأكد من حذف فرع "${branch.city}"؟`, async () => {
            await onDeleteBranch(branch.id);
        }, { confirmText: 'نعم، قم بالحذف' });
    };

    return (
        <div className="space-y-6">
            {editingBranch && <BranchForm branch={editingBranch === 'new' ? null : editingBranch} onSave={handleSave} onCancel={() => setEditingBranch(null)} />}
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold gold-gradient-text font-playfair">إدارة الفروع</h2>
                <button onClick={() => setEditingBranch('new')} className="gold-gradient-bg text-black font-bold px-4 py-2 rounded-md flex items-center gap-2"><Plus size={18}/> إضافة فرع</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {branches.map(branch => (
                <div key={branch.id} className="bg-gray-900/50 rounded-lg border border-gray-800 flex flex-col">
                    {branch.image && <img src={branch.image} alt={branch.city} className="w-full h-40 object-cover rounded-t-lg" />}
                    <div className="p-4 flex-grow flex flex-col">
                        <h3 className="text-lg text-amber-400">{branch.city}</h3>
                        <p className="text-gray-300 mt-2 flex-grow">{branch.address}</p>
                        <div className="flex items-center justify-between mt-1">
                            <p dir="ltr" className="text-gray-400 flex items-center gap-2">{formatDisplayPhoneNumber(branch.phone)} <Phone size={14}/></p>
                            <a
                                href={`https://wa.me/${branch.phone.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs text-white bg-green-600 hover:bg-green-700 p-2 rounded-full transition-colors"
                                aria-label={`Chat with ${branch.city} branch on WhatsApp`}
                            >
                                <MessageSquare size={14} />
                            </a>
                        </div>
                        <a 
                            href={branch.mapLink}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="mt-3 text-center bg-gray-700/50 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-md text-sm flex items-center justify-center gap-2"
                        >
                            <Map size={16} /> عرض على الخريطة
                        </a>
                    </div>
                     <div className="p-2 bg-gray-800/50 rounded-b-lg border-t border-gray-700 flex justify-end gap-2">
                         <button onClick={() => setEditingBranch(branch)} className="text-blue-400 hover:text-blue-300 text-sm">تعديل</button>
                         <button onClick={() => handleDelete(branch)} className="text-red-400 hover:text-red-300 text-sm">حذف</button>
                     </div>
                </div>
            ))}
            </div>
        </div>
    );
}

const BotSettings: React.FC<{
    config: ChatbotConfig,
    onSave: (newConfig: ChatbotConfig, iconFile: File | null) => void
}> = ({ config, onSave }) => {
    const [formData, setFormData] = useState(config);
    const [iconFile, setIconFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    
     useEffect(() => {
        setFormData(config);
    }, [config]);

    const handleIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setIconFile(file);
            setFormData({ ...formData, icon: URL.createObjectURL(file) });
        }
    };

    const handleSave = () => {
        setIsSaving(true);
        onSave(formData, iconFile);
        setTimeout(() => setIsSaving(false), 2000);
    };

    return (
         <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl gold-gradient-text font-bold font-playfair">إعدادات المساعد الذكي</h2>
                 <button onClick={handleSave} disabled={isSaving} className={`font-bold px-6 py-2 rounded-md transition-all ${isSaving ? 'bg-green-600 text-white' : 'gold-gradient-bg text-black'}`}>
                     {isSaving ? <span className="flex items-center gap-2"><CheckCircle size={18}/> تم الحفظ!</span> : 'حفظ الإعدادات'}
                </button>
            </div>
            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">اسم المساعد</label>
                    <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">أيقونة المساعد</label>
                    <div className="flex items-center gap-4">
                        {formData.icon && <img src={formData.icon} alt="Preview" className="w-16 h-16 object-contain rounded-full p-2 bg-black/20 border border-gray-700" />}
                        <input type="file" accept="image/*" onChange={handleIconUpload} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-100 file:text-amber-900 hover:file:bg-amber-200 cursor-pointer"/>
                    </div>
                     <p className="text-xs text-gray-500 mt-2">اختر أيقونة مخصصة للمساعد. إذا لم يتم اختيار أيقونة، سيتم استخدام شعار المتجر.</p>
                </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">شخصية المساعد (System Prompt)</label>
                    <textarea value={formData.systemPrompt} onChange={e => setFormData({...formData, systemPrompt: e.target.value})} rows={6} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white text-sm"></textarea>
                    <p className="text-xs text-gray-500 mt-1">هذا النص يحدد شخصية المساعد وكيفية تفاعله مع العملاء.</p>
                </div>
            </div>
        </div>
    );
};

const AccountStatementPage: React.FC<{ orders: Order[] }> = ({ orders }) => {
    // FIX: Add missing || operator
    const completedOrders = orders.filter(o => o.status === 'Shipped' || o.status === 'Delivered');
    const totalRevenue = completedOrders.reduce((sum, order) => sum + order.total, 0);

    const exportToPDF = () => {
        const doc = new jsPDF();
        doc.text('Account Statement', 14, 16);
        const tableColumn = ["Invoice #", "Date", "Total"];
        const tableRows: any[] = [];

        completedOrders.forEach(order => {
            const orderData = [
                order.invoiceNumber,
                new Date(order.date).toLocaleDateString('ar-IQ'),
                `${order.total.toLocaleString()} د.ع`,
            ];
            tableRows.push(orderData);
        });
        
        tableRows.push(['', 'Total', `${totalRevenue.toLocaleString()} د.ع`]);

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 20,
        });
        doc.save('account_statement.pdf');
    };

    const exportToXLSX = () => {
        const worksheetData = completedOrders.map(order => ({
            'رقم الفاتورة': order.invoiceNumber,
            'التاريخ': new Date(order.date).toLocaleDateString('ar-IQ'),
            'المبلغ': order.total,
        }));
        worksheetData.push({ 'رقم الفاتورة': 'المجموع', 'التاريخ': '', 'المبلغ': totalRevenue });

        const worksheet = XLSX.utils.json_to_sheet(worksheetData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Account Statement');
        XLSX.writeFile(workbook, 'account_statement.xlsx');
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-3xl font-bold gold-gradient-text font-playfair">كشف الحساب</h2>
                    <p className="text-gray-400 mt-1">عرض جميع الطلبات المكتملة وإجمالي الإيرادات.</p>
                </div>
                 <div className="flex gap-2">
                    <button onClick={exportToPDF} className="bg-gray-700 hover:bg-gray-600 text-white font-bold px-4 py-2 rounded-md flex items-center gap-2">
                        <FileText size={16} /> PDF
                    </button>
                    <button onClick={exportToXLSX} className="bg-gray-700 hover:bg-gray-600 text-white font-bold px-4 py-2 rounded-md flex items-center gap-2">
                        <FileText size={16} /> Excel
                    </button>
                </div>
            </div>
            <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-800 overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-400">
                    <thead className="text-xs text-gray-300 uppercase bg-gray-800/50">
                        <tr>
                            <th scope="col" className="px-6 py-3">رقم الفاتورة</th>
                            <th scope="col" className="px-6 py-3">التاريخ</th>
                            <th scope="col" className="px-6 py-3 text-right">المبلغ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {completedOrders.map(order => (
                            <tr key={order.id} className="border-b border-gray-700 hover:bg-gray-800/50">
                                <td className="px-6 py-4 font-mono text-white">{order.invoiceNumber}</td>
                                <td className="px-6 py-4">{new Date(order.date).toLocaleDateString('ar-IQ')}</td>
                                <td className="px-6 py-4 text-right font-semibold text-amber-300">{order.total.toLocaleString()} د.ع</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="font-semibold text-white bg-gray-800">
                            <td colSpan={2} className="px-6 py-3 text-base">المجموع النهائي</td>
                            <td className="px-6 py-3 text-right text-lg text-amber-400">{totalRevenue.toLocaleString()} د.ع</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
};
// Define a placeholder for initial content before it's loaded from Supabase
const INITIAL_ABOUT_US_CONTENT_PLACEHOLDER: AboutUsContent = {
  heading: 'Loading...',
  paragraph: '',
  mainImage: '',
  timelineItems: [],
};

const INITIAL_CHATBOT_CONFIG_PLACEHOLDER: ChatbotConfig = {
    name: 'المساعد الذكي',
    icon: '',
    provider: 'gemini',
    apiEndpoint: '',
    systemPrompt: ''
};

const formatOrderFromSupabase = (o: any): Order => ({
    id: o.id,
    invoiceNumber: o.invoice_display_id || `#${o.id.slice(0, 8)}`,
    customerName: o.customer_name,
    address: {
        country: o.address_country,
        state: o.address_state,
        details: o.address_details,
    },
    phone: o.phone,
    total: o.total,
    paymentMethod: o.payment_method,
    date: o.created_at,
    status: o.status,
    items: (o.order_items || []).map((oi: any) => ({
         id: oi.id,
         productId: oi.product_id,
         name: oi.product_name,
         image: oi.product_image,
         size: oi.size,
         price: oi.price,
         quantity: oi.quantity
    }))
});

const Footer: React.FC<{ brandConfig: BrandConfig, navigate: (page: Page) => void }> = ({ brandConfig, navigate }) => (
    <footer className="bg-black/50 border-t border-amber-900/50 mt-16">
       <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 text-center text-gray-400">
           <div className="flex flex-col items-center gap-4 mb-6">
               {brandConfig.logoImage && <img src={brandConfig.logoImage} alt="KARAZE Logo" className="h-16 w-auto" />}
               <p className="max-w-md">عطر الفخامة هو الذي يرافقك بخفــة وأناقــة</p>
           </div>
            <div className="flex justify-center items-center space-x-4 mb-6 text-sm">
               <a href="#privacy" onClick={(e) => { e.preventDefault(); navigate('privacy'); }} className="hover:text-amber-300 transition-colors">سياسة الخصوصية</a>
               <span className="text-gray-600">|</span>
               <a href="#terms" onClick={(e) => { e.preventDefault(); navigate('terms'); }} className="hover:text-amber-300 transition-colors">شروط الخدمة</a>
               <span className="text-gray-600">|</span>
               <a href="#contact" onClick={(e) => { e.preventDefault(); navigate('contact'); }} className="hover:text-amber-300 transition-colors">تواصل معنا</a>
           </div>
           <p className="text-sm">&copy; {new Date().getFullYear()} عطورات كرزة. جميع الحقوق محفوظة.</p>
       </div>
   </footer>
);

const Header: React.FC<{
    scrolled: boolean;
    currentPage: Page;
    brandConfig: BrandConfig;
    navigate: (page: Page) => void;
    cartItemCount: number;
    isCartOpen: boolean;
    setIsCartOpen: (isOpen: boolean) => void;
    cart: CartItem[];
    cartTotal: number;
    onUpdateQuantity: (itemId: string, newQuantity: number) => void;
    onRemoveFromCart: (itemId: string) => void;
    cartButtonRef: React.RefObject<HTMLButtonElement>;
    isMobileMenuOpen: boolean;
    setIsMobileMenuOpen: (isOpen: boolean) => void;
}> = ({ scrolled, currentPage, brandConfig, navigate, cartItemCount, isCartOpen, setIsCartOpen, cart, cartTotal, onUpdateQuantity, onRemoveFromCart, cartButtonRef, isMobileMenuOpen, setIsMobileMenuOpen }) => {
    
    const renderNavLinks = (isMobile = false) => {
        const linkClass = isMobile
            ? "flex items-center gap-3 py-3 px-4 text-lg text-gray-300 hover:bg-gray-800/50 rounded-md transition-colors duration-200 animate-slide-in-right"
            : "nav-link flex items-center gap-2";
        
        const pages: { page: Page; label: string; icon: React.ElementType }[] = [
            { page: 'home', label: 'الرئيسية', icon: Crown },
            { page: 'perfumes', label: 'العطور', icon: Gem },
            { page: 'branches', label: 'فروعنا', icon: Landmark },
            { page: 'about', label: 'من نحن', icon: ScrollText },
        ];
        return (
             <nav className={isMobile ? "flex flex-col space-y-2" : "hidden md:flex items-center space-x-10"}>
                {pages.map(({ page, label, icon: Icon }, index) => (
                     <a 
                        key={page} 
                        href={`#${page}`} 
                        onClick={(e) => { e.preventDefault(); navigate(page); }} 
                        className={`${linkClass} ${currentPage === page ? (isMobile ? 'bg-amber-900/50 text-white' : 'nav-link-active text-white') : ''}`}
                        style={isMobile ? { animationDelay: `${100 + index * 50}ms`, opacity: 0 } : {}}
                    >
                        <Icon size={isMobile ? 22 : 18} strokeWidth={currentPage === page ? 2.5 : 2} className="transition-all" />
                        <span>{label}</span>
                    </a>
                ))}
            </nav>
        );
    };

    const headerClasses = `fixed top-0 w-full z-30 transition-all duration-300 ${(scrolled || currentPage !== 'home') ? 'bg-black/80 backdrop-blur-md shadow-lg shadow-black/30' : 'bg-transparent'}`;
        
    return (
    <>
        <header className={headerClasses}>
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-20">
                    <div className="flex-shrink-0">
                        <a href="#home" onClick={(e) => { e.preventDefault(); navigate('home'); }} className="flex items-center gap-2 group">
                            {brandConfig.logoImage && <img className="h-12 w-auto transition-transform duration-300 group-hover:scale-105 hover-glow" src={brandConfig.logoImage} alt="KARAZE Logo" />}
                            <span className="text-2xl font-bold gold-gradient-text font-playfair hidden sm:block transition-all duration-300 group-hover:text-glow">KARAZE</span>
                        </a>
                    </div>
                    {renderNavLinks()}
                    <div className="flex items-center gap-3">
                        <div className="relative">
                        <button
                                ref={cartButtonRef}
                                onClick={() => currentPage === 'cart' || currentPage === 'checkout' ? navigate('perfumes') : setIsCartOpen(!isCartOpen)}
                                className="relative group cart-button w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-br from-gray-900 to-amber-900/30 border border-amber-900/50 transition-all duration-300 hover:scale-110 shadow-lg shadow-black/50 hover:shadow-amber-500/20 hover:to-amber-900/60"
                                aria-label={`Shopping cart with ${cartItemCount} items`}
                            >
                                <ShoppingCart className="h-6 w-6 text-amber-400 group-hover:text-amber-300 transition-colors" />
                                {cartItemCount > 0 && (
                                    <span className="absolute -top-1 -right-1 gold-gradient-bg text-black text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center border-2 border-gray-800 shadow-md">
                                        {cartItemCount}
                                    </span>
                                )}
                            </button>
                            {isCartOpen && <CartDropdown cart={cart} cartTotal={cartTotal} onClose={() => setIsCartOpen(false)} onUpdateQuantity={onUpdateQuantity} onRemoveFromCart={onRemoveFromCart} onCheckout={() => { setIsCartOpen(false); navigate('checkout'); }} onViewFullCart={() => { setIsCartOpen(false); navigate('cart'); }} />}
                        </div>
                        <button onClick={() => navigate('admin')} className="hidden md:flex items-center justify-center w-12 h-12 bg-black/30 backdrop-blur-sm rounded-full border-2 border-gray-700 hover:border-amber-400/70 transition-colors">
                            <UserCog className="h-6 w-6 text-gray-400"/>
                        </button>
                        <div className="md:hidden">
                            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-gray-300 hover:text-white p-2 bg-black/30 rounded-full">
                                <Menu size={28}/>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </header>
        
        {/* Mobile Menu Overlay */}
        <div
            className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-30 transition-opacity duration-300 md:hidden ${isMobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setIsMobileMenuOpen(false)}
        ></div>

        {/* Mobile Menu Panel */}
        <div
            className={`fixed top-0 right-0 h-full w-72 bg-gray-900 shadow-2xl z-40 transition-transform duration-300 ease-in-out md:hidden transform ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
        >
            <div className="p-4 border-b border-gray-800 flex justify-between items-center h-20">
                <span className="font-bold text-white">القائمة</span>
                <button onClick={() => setIsMobileMenuOpen(false)} className="text-gray-400 hover:text-white">
                    <X size={24} />
                </button>
            </div>
            <div className="p-4">
                {renderNavLinks(true)}
                 <button 
                    onClick={() => { setIsMobileMenuOpen(false); navigate('admin'); }} 
                    style={{ animationDelay: `${100 + 4 * 50}ms`, opacity: 0 }} 
                    className="animate-slide-in-right mt-4 w-full flex items-center justify-start gap-3 py-3 px-4 text-lg text-gray-300 hover:bg-gray-800/50 rounded-md transition-colors duration-200">
                    <UserCog size={22}/> لوحة التحكم
                </button>
            </div>
        </div>
    </>
)};

const HomePage: React.FC<{
    products: Product[];
    setSelectedProduct: (product: Product | null) => void;
    navigate: (page: Page) => void;
    heroImage: string;
    initialLoadComplete: boolean;
    brandConfig: BrandConfig;
}> = ({ products, setSelectedProduct, navigate, heroImage, initialLoadComplete, brandConfig }) => {
    const [activeCategory, setActiveCategory] = useState<Category>(Category.MEN);

    const categoryProducts = useMemo(() => {
        return products.filter(p => p.category === activeCategory).slice(0, 5);
    }, [products, activeCategory]);

    return (
        <main>
            {/* Hero Section */}
             <section className="relative h-screen bg-black text-white overflow-hidden">
                {heroImage && <img src={heroImage} alt="KARAZE Perfume Background" className="absolute inset-0 w-full h-full object-cover opacity-40" />}
                <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/30 to-black"></div>
                
                <div className="relative z-10 flex flex-col justify-center h-full text-center px-4 pt-20 sm:pt-0">
                    <div className="max-w-3xl mx-auto animate-hero-text">
                        <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold font-playfair gold-gradient-text" style={{ textShadow: '0 0 20px rgba(252, 211, 77, 0.4)' }}>
                           عالم الفخامة
                        </h1>
                        <button 
                            onClick={() => document.getElementById('perfume-sections')?.scrollIntoView({ behavior: 'smooth' })} 
                            className="btn-outline-gold mt-10 text-lg"
                        >
                            استكشف المجموعة
                        </button>
                    </div>
                </div>
            </section>
            
            {/* Categories Section */}
            <section id="perfume-sections" className="py-20 bg-black/20">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-center items-center gap-4 md:gap-8 mb-12 border-b border-gray-800 pb-4">
                        {(Object.values(Category)).map(cat => (
                            <button
                                key={cat}
                                onClick={() => setActiveCategory(cat)}
                                className={`px-6 py-2 text-lg font-semibold rounded-full transition-all duration-300 
                                ${activeCategory === cat ? 'gold-gradient-bg text-black' : 'text-gray-400 hover:text-white'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-10">
                        {!initialLoadComplete && products.length === 0
                            ? Array.from({ length: 5 }).map((_, i) => <CardSkeleton key={i} />)
                            : categoryProducts.map(p => (
                                <PerfumeDisplayCard key={p.id} product={p} onClick={() => setSelectedProduct(p)} />
                        ))}
                    </div>
                     <div className="text-center mt-12">
                        <button onClick={() => navigate('perfumes')} className="btn-outline-gold">
                            عرض كل العطور <ArrowLeft className="inline-block" />
                        </button>
                    </div>
                </div>
            </section>

            <Footer brandConfig={brandConfig} navigate={navigate} />
        </main>
    );
};

const PerfumesPage: React.FC<{
    products: Product[];
    setSelectedProduct: (product: Product | null) => void;
    initialLoadComplete: boolean;
    brandConfig: BrandConfig;
    navigate: (page: Page) => void;
}> = ({ products, setSelectedProduct, initialLoadComplete, brandConfig, navigate }) => {
    const [activeFilter, setActiveFilter] = useState<Category>(Category.MEN);
    const [searchQuery, setSearchQuery] = useState('');

    const filteredPerfumes = useMemo(() => {
        const lowercasedQuery = searchQuery.toLowerCase().trim();
        return products.filter(p => {
            const categoryMatch = p.category === activeFilter;
            const searchMatch = lowercasedQuery === '' ||
                                geti18nValue(p.name).toLowerCase().includes(lowercasedQuery) ||
                                (p.description && p.description.toLowerCase().includes(lowercasedQuery));
            return categoryMatch && searchMatch;
        });
    }, [products, activeFilter, searchQuery]);

    return (
        <section className="py-16">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20">
                <h2 className="text-3xl md:text-4xl font-bold text-center mb-6 gold-gradient-text font-playfair">مجموعة عطورنا</h2>
                
                <div className="mb-8">
                    <SearchBar value={searchQuery} onChange={setSearchQuery} />
                </div>
                
                <div className="flex justify-center items-center gap-2 md:gap-6 mb-12 border-b border-gray-800 pb-4 flex-wrap">
                    {(Object.values(Category)).map(cat => (
                        <button
                            key={cat}
                            onClick={() => setActiveFilter(cat)}
                            className={`px-5 py-2 text-base font-semibold rounded-full transition-all duration-300 
                            ${activeFilter === cat ? 'gold-gradient-bg text-black' : 'text-gray-400 hover:text-white'}`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {!initialLoadComplete && products.length === 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-10">
                        {Array.from({ length: 10 }).map((_, i) => <CardSkeleton key={i} />)}
                    </div>
                ) : filteredPerfumes.length > 0 ? (
                     <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-10">
                        {filteredPerfumes.map(p => (
                            <PerfumeDisplayCard key={p.id} product={p} onClick={() => setSelectedProduct(p)} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center text-gray-400 py-12">
                        <Search size={48} className="mx-auto mb-4 text-gray-600"/>
                        <h3 className="text-xl text-white">لا توجد نتائج مطابقة</h3>
                        <p className="mt-2">حاول تغيير الفلاتر أو استخدام كلمة بحث مختلفة.</p>
                    </div>
                )}
            </div>
            <Footer brandConfig={brandConfig} navigate={navigate} />
        </section>
    );
};

const BranchesPage: React.FC<{
    branches: Branch[];
    initialLoadComplete: boolean;
    brandConfig: BrandConfig;
    navigate: (page: Page) => void;
}> = ({ branches, initialLoadComplete, brandConfig, navigate }) => (
     <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 gold-gradient-text font-playfair">فروعنا</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {!initialLoadComplete && branches.length === 0
                    ? Array.from({ length: 3 }).map((_, i) => <BranchCardSkeleton key={i} />)
                    : branches.map(branch => (
                     <div key={branch.id} className="relative group aspect-[9/10] overflow-hidden rounded-xl shadow-lg shadow-black/40 border border-gray-800 transition-all duration-500 hover:shadow-amber-500/20 hover:border-amber-700/60 hover:scale-105">
                        {/* Background Image */}
                        <img src={branch.image} alt={branch.city} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                        
                        {/* Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent"></div>

                        {/* Content */}
                        <div className="relative h-full flex flex-col justify-end p-6 text-white">
                            
                            {/* Branch Name & Address */}
                            <div className="mb-4">
                                <h3 className="text-3xl font-bold gold-gradient-text font-playfair mb-1">{branch.city}</h3>
                                <p className="text-gray-300 flex items-center justify-start gap-2 text-sm">
                                    <MapPin size={14} />
                                    {branch.address}
                                </p>
                            </div>

                            {/* Phone Number */}
                            <div className="mb-4 bg-black/30 backdrop-blur-sm border border-gray-700 rounded-lg p-3">
                                 <p dir="ltr" className="text-lg font-semibold text-center text-gray-200 flex items-center justify-center gap-3">
                                    <Phone size={18} className="text-amber-400"/>
                                    {formatDisplayPhoneNumber(branch.phone)}
                                </p>
                            </div>

                            {/* Action Buttons */}
                            <div className="grid grid-cols-2 gap-3">
                                <a
                                    href={`https://wa.me/${branch.phone.replace(/\D/g, '')}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-2 text-white bg-green-600 hover:bg-green-500 font-bold py-3 px-4 rounded-md transition-colors text-sm"
                                >
                                    <MessageSquare size={16} />
                                    <span>واتساب</span>
                                </a>
                                <a 
                                    href={branch.mapLink}
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-md transition-colors text-sm"
                                >
                                     <Map size={16} />
                                    <span>الخريطة</span>
                                </a>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
        <Footer brandConfig={brandConfig} navigate={navigate} />
    </section>
);

const AboutUsPage: React.FC<{
    aboutUsContent: AboutUsContent;
    initialLoadComplete: boolean;
    brandConfig: BrandConfig;
    navigate: (page: Page) => void;
}> = ({ aboutUsContent, initialLoadComplete, brandConfig, navigate }) => (
    <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20">
            {!initialLoadComplete && !aboutUsContent.mainImage ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-20">
                    <div className="order-2 lg:order-1">
                        <div className="h-12 w-3/4 rounded-md animate-pulse-bg mb-6"></div>
                        <div className="h-5 w-full rounded-md animate-pulse-bg mb-3"></div>
                        <div className="h-5 w-full rounded-md animate-pulse-bg mb-3"></div>
                        <div className="h-5 w-5/6 rounded-md animate-pulse-bg"></div>
                    </div>
                    <div className="order-1 lg:order-2 relative p-2 border border-gray-800/50 rounded-lg">
                        <div className="aspect-video w-full rounded-lg animate-pulse-bg"></div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-20">
                    <div className="order-2 lg:order-1 animate-slide-in-right" style={{ animationDelay: '200ms', opacity: 0 }}>
                        <h2 className="text-4xl md:text-5xl font-bold gold-gradient-text font-playfair mb-6">{aboutUsContent.heading}</h2>
                        <p className="text-gray-300 leading-relaxed text-lg">{aboutUsContent.paragraph}</p>
                    </div>
                    <div className="order-1 lg:order-2 animate-fade-in-quick">
                        <div className="relative p-2 border border-amber-800/50 rounded-lg shadow-2xl shadow-black/50">
                            <img src={aboutUsContent.mainImage} alt="About Karaze Perfume" className="rounded-lg w-full" />
                            <div className="absolute -top-4 -left-4 -bottom-4 -right-4 border border-amber-500/20 rounded-lg -z-10 animate-pulse-subtle"></div>
                        </div>
                    </div>
                </div>
            )}


            {/* New "Our Vision" Section */}
            <div className="text-center my-24">
                <h3 className="text-3xl font-bold gold-gradient-text mb-12 font-playfair">رؤيتنا</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Vision Card 1: Quality */}
                    <div className="bg-gray-900/50 border border-gray-800 p-8 rounded-lg text-center transform transition-all duration-300 hover:scale-105 hover:border-amber-700/60 hover:shadow-2xl hover:shadow-amber-500/10 animate-fade-in-quick" style={{animationDelay: '100ms'}}>
                        <div className="inline-block p-4 mb-4 bg-gray-800 rounded-full border-2 border-amber-600/50">
                            <Gem size={32} className="text-amber-400" />
                        </div>
                        <h4 className="text-xl font-bold text-white mb-2 font-playfair">الجودة الفائقة</h4>
                        <p className="text-gray-400 text-sm">ننتقي أندر المكونات وأثمنها لنقدم عطوراً استثنائية تدوم.</p>
                    </div>
                    {/* Vision Card 2: Craftsmanship */}
                    <div className="bg-gray-900/50 border border-gray-800 p-8 rounded-lg text-center transform transition-all duration-300 hover:scale-105 hover:border-amber-700/60 hover:shadow-2xl hover:shadow-amber-500/10 animate-fade-in-quick" style={{animationDelay: '300ms'}}>
                        <div className="inline-block p-4 mb-4 bg-gray-800 rounded-full border-2 border-amber-600/50">
                            <FlaskConical size={32} className="text-amber-400" />
                        </div>
                        <h4 className="text-xl font-bold text-white mb-2 font-playfair">حرفية متقنة</h4>
                        <p className="text-gray-400 text-sm">كل عطر هو تحفة فنية، صُنعت بشغف ودقة على أيدي أمهر الخبراء.</p>
                    </div>
                    {/* Vision Card 3: Elegance */}
                    <div className="bg-gray-900/50 border border-gray-800 p-8 rounded-lg text-center transform transition-all duration-300 hover:scale-105 hover:border-amber-700/60 hover:shadow-2xl hover:shadow-amber-500/10 animate-fade-in-quick" style={{animationDelay: '500ms'}}>
                        <div className="inline-block p-4 mb-4 bg-gray-800 rounded-full border-2 border-amber-600/50">
                            <Feather size={32} className="text-amber-400" />
                        </div>
                        <h4 className="text-xl font-bold text-white mb-2 font-playfair">أناقة خالدة</h4>
                        <p className="text-gray-400 text-sm">نصمم عطوراً تعبر عن شخصيتك وتترك بصمة لا تُنسى.</p>
                    </div>
                </div>
            </div>

            {/* Timeline Section */}
            <div className="mt-20">
                <h3 className="text-center text-3xl font-bold gold-gradient-text mb-12 font-playfair">رحلتنا عبر الزمن</h3>
                <Timeline items={aboutUsContent.timelineItems} />
            </div>
        </div>
        <Footer brandConfig={brandConfig} navigate={navigate} />
    </section>
);

const CartPage: React.FC<{
    cart: CartItem[];
    handleUpdateQuantity: (id: string, qty: number) => void;
    handleRemoveFromCart: (id: string) => void;
    cartTotal: number;
    navigate: (page: Page) => void;
    brandConfig: BrandConfig;
}> = ({ cart, handleUpdateQuantity, handleRemoveFromCart, cartTotal, navigate, brandConfig }) => (
     <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-20">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 gold-gradient-text font-playfair">سلة التسوق</h2>
            {cart.length === 0 ? (
                <p className="text-center text-gray-400">سلتك فارغة.</p>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-gray-900/50 p-6 rounded-lg border border-gray-800">
                         <div className="space-y-4 divide-y divide-gray-800">
                            {cart.map(item => (
                                <div key={item.id} className="flex flex-col sm:flex-row justify-between items-center pt-4 first:pt-0">
                                    <div className="flex items-center w-full sm:w-auto self-start">
                                        <img src={item.image} alt={geti18nValue(item.name)} className="w-24 h-24 rounded-lg object-cover flex-shrink-0" />
                                        <div className="flex-grow mx-4">
                                            <h3 className="text-lg font-semibold text-white">{geti18nValue(item.name)}</h3>
                                            <p className="text-sm text-gray-400">{item.size}</p>
                                            <p className="text-lg font-bold text-amber-400 mt-2">{item.price.toLocaleString()} د.ع</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between w-full sm:w-auto mt-4 sm:mt-0">
                                        <div className="flex items-center gap-3">
                                            <button onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)} className="p-2 text-gray-400 hover:text-white bg-gray-700 rounded-full"><Minus size={16} /></button>
                                            <span className="text-lg font-medium w-8 text-center">{item.quantity}</span>
                                            <button onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)} className="p-2 text-gray-400 hover:text-white bg-gray-700 rounded-full"><Plus size={16} /></button>
                                        </div>
                                        <button onClick={() => handleRemoveFromCart(item.id)} className="text-red-500/70 hover:text-red-500 sm:ml-6"><Trash2 size={20}/></button>
                                    </div>
                                </div>
                            ))}
                         </div>
                    </div>
                    <div className="lg:col-span-1">
                         <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 sticky top-24">
                            <h3 className="text-xl font-bold mb-4 border-b border-gray-700 pb-3 font-playfair">ملخص الطلب</h3>
                            <div className="flex justify-between mb-2 text-gray-300">
                                <span>المجموع الفرعي</span>
                                <span>{cartTotal.toLocaleString()} د.ع</span>
                            </div>
                            <div className="flex justify-between mb-4 text-gray-300">
                                <span>الشحن</span>
                                <span>(سيتم تحديده)</span>
                            </div>
                            <div className="flex justify-between font-bold text-xl text-white border-t border-gray-700 pt-4">
                                <span>الإجمالي</span>
                                <span className="text-amber-400">{cartTotal.toLocaleString()} د.ع</span>
                            </div>
                            <button onClick={() => navigate('checkout')} className="w-full mt-6 gold-gradient-bg text-black font-bold py-3 rounded-md">
                                المتابعة للدفع
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
         <Footer brandConfig={brandConfig} navigate={navigate} />
    </section>
);

const CheckoutPage: React.FC<{
    cart: CartItem[];
    cartTotal: number;
    handlePlaceOrder: (details: Omit<Order, 'id' | 'invoiceNumber' | 'date' | 'status'>) => Promise<void>;
    navigate: (page: Page) => void;
    isLoggedIn: boolean;
    showNotification: (message: string, type: NotificationMessage['type'], onClick?: () => void) => void;
    setAdminPage: (page: AdminPage) => void;
    setSettingsPage: (page: SettingsPage) => void;
    brandConfig: BrandConfig;
    products: Product[];
}> = ({ cart, cartTotal, handlePlaceOrder, navigate, isLoggedIn, showNotification, setAdminPage, setSettingsPage, brandConfig, products }) => {
    const [formData, setFormData] = useState({
        name: '',
        country: COUNTRIES[0].name,
        state: COUNTRIES[0].states[0],
        addressDetails: '',
        phone: '',
        paymentMethod: PaymentMethod.COD,
        card: { number: '', name: '', expiry: '', cvv: '' },
    });
    const [phoneError, setPhoneError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const selectedCountry = useMemo(() => COUNTRIES.find(c => c.name === formData.country) || COUNTRIES[0], [formData.country]);

    useEffect(() => {
        const newState = selectedCountry.states && selectedCountry.states.length > 0 ? selectedCountry.states[0] : '';
        setFormData(prev => ({ ...prev, state: newState, phone: '' }));
        setPhoneError('');
    }, [formData.country]);

    const validatePhone = (phone: string) => {
        if (!selectedCountry.phoneRegex.test(phone)) {
            setPhoneError(`رقم الهاتف غير صالح. يجب أن يتبع الصيغة: ${selectedCountry.phonePlaceholder}`);
            return false;
        }
        setPhoneError('');
        return true;
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validatePhone(formData.phone)) return;
        
        setIsProcessing(true);
        try {
            if (formData.paymentMethod === PaymentMethod.VISA) {
                await new Promise(resolve => setTimeout(resolve, 2500));
            }

            const phoneToSave = selectedCountry.code === 'IQ'
                ? `0${formData.phone}`
                : `${selectedCountry.prefix}${formData.phone}`;

            await handlePlaceOrder({
                customerName: formData.name,
                address: {
                    country: formData.country,
                    state: formData.state,
                    details: formData.addressDetails,
                },
                phone: phoneToSave,
                paymentMethod: formData.paymentMethod,
                items: cart,
                total: cartTotal
            });

        } catch (err: any) {
            // FIX: Provide detailed error parsing for better user feedback and debugging.
            console.error("An unexpected error occurred during checkout:", err);

            let detailedMessage = "An unexpected error occurred.";
            if (err && typeof err.message === 'string') {
                detailedMessage = err.message;
                if (err.details) detailedMessage += ` | Details: ${err.details}`;
                if (err.hint) detailedMessage += ` | Hint: ${err.hint}`;
            } else {
                try {
                    detailedMessage = JSON.stringify(err);
                } catch {
                    detailedMessage = String(err);
                }
            }

            // Now, determine the user-facing message
            let userMessage = `فشل إتمام الطلب. الرجاء المحاولة مرة أخرى.`;

            // Specific, actionable message for the common RLS / permission issues.
            if (err && (String(err.message).includes('violates row-level security policy') || String(err.message).includes('permission denied'))) {
                userMessage = "فشل الطلب بسبب صلاحيات قاعدة البيانات. يرجى التأكد من تطبيق كود SQL الخاص بالصلاحيات في لوحة تحكم Supabase.";
                console.error("DATABASE PERMISSION ERROR:", detailedMessage); // Extra logging for admin
            } else {
                console.error("CHECKOUT ERROR:", detailedMessage);
            }
            
            showNotification(userMessage, 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    if (cart.length === 0) {
         return (
             <section className="py-16">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl pt-20 text-center">
                     <h2 className="text-3xl md:text-4xl font-bold text-center mb-6 gold-gradient-text font-playfair">إتمام عملية الشراء</h2>
                     <p className="text-gray-400">سلتك فارغة. لا يمكنك إتمام الشراء.</p>
                     <button onClick={() => navigate('perfumes')} className="btn-outline-gold mt-8">
                        العودة للتسوق
                    </button>
                </div>
                <Footer brandConfig={brandConfig} navigate={navigate} />
            </section>
         )
    }
    
    return (
        <section className="py-16">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl pt-20">
                <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 gold-gradient-text font-playfair">إتمام عملية الشراء</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4">
                        <h3 className="text-xl font-bold mb-4 font-playfair">معلومات الشحن</h3>
                        
                        <div>
                            <label className="text-sm text-gray-400 mb-1 block">الدولة</label>
                            <select value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white">
                                {COUNTRIES.map(c => <option key={c.code} value={c.name}>{c.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm text-gray-400 mb-1 block">المحافظة / الولاية</label>
                            {selectedCountry.states && selectedCountry.states.length > 0 ? (
                                <select value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white">
                                    {selectedCountry.states.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            ) : (
                                <input
                                    type="text"
                                    placeholder="المحافظة / الولاية / المنطقة"
                                    value={formData.state}
                                    onChange={e => setFormData({...formData, state: e.target.value})}
                                    className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white"
                                    required
                                />
                            )}
                        </div>
                        
                        <input type="text" placeholder="الاسم الكامل" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                         <div>
                            <label className="text-sm text-gray-400 mb-1 block">رقم الهاتف</label>
                            <div className="flex">
                                <span className="inline-flex items-center px-3 text-sm text-gray-400 bg-gray-700 border border-r-0 border-gray-600 rounded-r-md">
                                    {selectedCountry.prefix}
                                </span>
                                <input type="tel" placeholder={selectedCountry.phonePlaceholder} value={formData.phone} onChange={e => {setFormData({...formData, phone: e.target.value }); validatePhone(e.target.value);}} className="w-full bg-gray-800 border border-gray-600 rounded-l-md p-2 text-white" required/>
                            </div>
                            {phoneError && <p className="text-red-500 text-xs mt-1">{phoneError}</p>}
                        </div>
                        <textarea placeholder="العنوان التفصيلي (الشارع، رقم المبنى، أقرب نقطة دالة)" value={formData.addressDetails} onChange={e => setFormData({...formData, addressDetails: e.target.value})} className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" rows={3} required/>
                    </div>
                    <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 flex flex-col">
                         <h3 className="text-xl font-bold mb-4 font-playfair">طريقة الدفع</h3>
                         <div className="space-y-3">
                            {Object.values(PaymentMethod).map(method => (
                                <label key={method} className="flex items-center p-3 bg-gray-800/50 rounded-lg border border-gray-700 cursor-pointer has-[:checked]:border-amber-500 has-[:checked]:bg-amber-900/20">
                                    <input type="radio" name="paymentMethod" value={method} checked={formData.paymentMethod === method} onChange={e => setFormData({...formData, paymentMethod: e.target.value as PaymentMethod})} className="w-4 h-4 text-amber-600 bg-gray-700 border-gray-600 focus:ring-amber-500" />
                                    <span className="ml-3 text-sm font-medium text-gray-200">{method}</span>
                                </label>
                            ))}
                         </div>

                         {formData.paymentMethod === PaymentMethod.VISA && (
                            <div className="mt-4 space-y-3 p-4 bg-black/20 rounded-lg border border-gray-700 animate-fade-in-quick">
                                <input type="text" placeholder="رقم البطاقة" className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                                <input type="text" placeholder="الاسم على البطاقة" className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                                <div className="flex gap-3">
                                    <input type="text" placeholder="MM/YY" className="w-1/2 bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                                    <input type="text" placeholder="CVV" className="w-1/2 bg-gray-800 border border-gray-600 rounded p-2 text-white" required/>
                                </div>
                            </div>
                         )}

                         <div className="mt-auto pt-6 border-t border-gray-700">
                            <div className="flex justify-between font-bold text-xl text-white">
                                <span>المبلغ الإجمالي:</span>
                                <span className="text-amber-400">{cartTotal.toLocaleString()} د.ع</span>
                            </div>
                        </div>
                         <button type="submit" disabled={isProcessing} className="w-full mt-6 gold-gradient-bg text-black font-bold py-3 rounded-md flex items-center justify-center disabled:opacity-50">
                            {isProcessing ? (
                                <>
                                    <Loader2 className="animate-spin mr-2" size={20}/>
                                    جاري معالجة الدفع...
                                </>
                            ) : (
                                'تأكيد الطلب'
                            )}
                        </button>
                    </div>
                </form>
            </div>
            <Footer brandConfig={brandConfig} navigate={navigate} />
        </section>
    )
};

const GenericPage: React.FC<{title: string, children: React.ReactNode, brandConfig: BrandConfig, navigate: (page: Page) => void}> = ({ title, children, brandConfig, navigate }) => (
    <>
        <main className="py-16">
             <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-gray-300 pt-20">
                <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 gold-gradient-text font-playfair">{title}</h2>
                <div className="space-y-6 bg-gray-900/50 p-8 rounded-lg border border-gray-800">
                    {children}
                </div>
             </div>
        </main>
        <Footer brandConfig={brandConfig} navigate={navigate} />
    </>
);

const PrivacyPolicyPage: React.FC<{ brandConfig: BrandConfig, navigate: (page: Page) => void }> = ({ brandConfig, navigate }) => (
    <GenericPage title="سياسة الخصوصية" brandConfig={brandConfig} navigate={navigate}>
        <h3 className="text-xl text-amber-400 font-bold font-playfair">مقدمة</h3>
        <p>نحن في "عطورات كرزة" نحترم خصوصيتك ونلتزم بحمايتها. توضح سياسة الخصوصية هذه كيفية جمعنا واستخدامنا وحمايتنا لمعلوماتك الشخصية.</p>

        <h3 className="text-xl text-amber-400 font-bold font-playfair">المعلومات التي نجمعها</h3>
        <p>قد نجمع معلومات شخصية منك مثل اسمك وعنوانك وبريدك الإلكتروني ورقم هاتفك عند قيامك بإنشاء حساب أو تقديم طلب أو التواصل معنا.</p>

        <h3 className="text-xl text-amber-400 font-bold font-playfair">كيف نستخدم معلوماتك</h3>
        <p>نستخدم معلوماتك لمعالجة طلباتك، وتقديم خدمة العملاء، وتحسين منتجاتنا وخدماتنا، وإرسال عروض ترويجية إليك إذا وافقت على ذلك.</p>

         <h3 className="text-xl text-amber-400 font-bold font-playfair">مشاركة معلوماتك</h3>
        <p>نحن لا نبيع أو نؤجر معلوماتك الشخصية لأطراف ثالثة. قد نشارك معلوماتك مع شركاء الشحن الموثوقين لتوصيل طلبك.</p>
    </GenericPage>
);

const TermsOfServicePage: React.FC<{ brandConfig: BrandConfig, navigate: (page: Page) => void }> = ({ brandConfig, navigate }) => (
    <GenericPage title="شروط الخدمة" brandConfig={brandConfig} navigate={navigate}>
        <h3 className="text-xl text-amber-400 font-bold font-playfair">1. قبول الشروط</h3>
        <p>باستخدامك لموقعنا، فإنك توافق على الالتزام بشروط الخدمة هذه. إذا كنت لا توافق على هذه الشروط، يرجى عدم استخدام الموقع.</p>

        <h3 className="text-xl text-amber-400 font-bold font-playfair">2. المنتجات والأسعار</h3>
        <p>جميع الأسعار معروضة بالدينار العراقي. نحتفظ بالحق في تغيير الأسعار في أي وقت دون إشعار مسبق. نحاول عرض ألوان المنتجات وصورها بدقة، لكن لا يمكننا ضمان أن شاشتك ستعرض الألوان بشكل صحيح.</p>

        <h3 className="text-xl text-amber-400 font-bold font-playfair">3. الطلبات والدفع</h3>
        <p>نحتفظ بالحق في رفض أي طلب تقدمه. في حالة قيامنا بتغيير أو إلغاء طلب، قد نحاول إعلامك عن طريق الاتصال بالبريد الإلكتروني أو رقم الهاتف المقدم وقت الطلب.</p>
    </GenericPage>
);

const ContactUsPage: React.FC<{ brandConfig: BrandConfig, navigate: (page: Page) => void }> = ({ brandConfig, navigate }) => (
    <>
        <main className="py-16">
             <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-center pt-20">
                <h2 className="text-3xl md:text-4xl font-bold mb-4 gold-gradient-text font-playfair">تواصل معنا</h2>
                <p className="text-lg text-gray-300 mb-12">يسعدنا دائمًا سماع آرائكم والإجابة على استفساراتكم.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-gray-900/50 p-8 rounded-lg border border-gray-800">
                        <Mail className="mx-auto h-12 w-12 text-amber-400 mb-4" />
                        <h3 className="text-xl font-bold text-white mb-2 font-playfair">البريد الإلكتروني</h3>
                        <p className="text-gray-400">للاستفسارات العامة ودعم العملاء</p>
                        <a href="mailto:info@karaze.com" className="text-amber-300 hover:text-amber-200 mt-2 inline-block">info@karaze.com</a>
                    </div>
                     <div className="bg-gray-900/50 p-8 rounded-lg border border-gray-800">
                        <Phone className="mx-auto h-12 w-12 text-amber-400 mb-4" />
                        <h3 className="text-xl font-bold text-white mb-2 font-playfair">الهاتف</h3>
                        <p className="text-gray-400">للتواصل المباشر خلال ساعات العمل</p>
                        <a href="tel:+9647501234567" className="text-amber-300 hover:text-amber-200 mt-2 inline-block" dir="ltr">+964 750 123 4567</a>
                    </div>
                </div>
                 <div className="mt-12 bg-gray-900/50 p-8 rounded-lg border border-gray-800">
                    <h3 className="text-2xl font-bold text-white mb-6 font-playfair">تابعنا على</h3>
                    <div className="flex justify-center gap-8">
                        {brandConfig.socialLinks.facebook && (
                            <a href={brandConfig.socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="text-gray-400 bg-gray-800/50 border-2 border-gray-700/80 rounded-full p-4 transition-all duration-300 hover:scale-110 hover:border-amber-400/60 hover:shadow-lg hover:shadow-amber-400/10 hover:text-amber-300">
                                <Facebook size={32} />
                            </a>
                        )}
                        {brandConfig.socialLinks.instagram && (
                            <a href={brandConfig.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="text-gray-400 bg-gray-800/50 border-2 border-gray-700/80 rounded-full p-4 transition-all duration-300 hover:scale-110 hover:border-amber-400/60 hover:shadow-lg hover:shadow-amber-400/10 hover:text-amber-300">
                                <Instagram size={32} />
                            </a>
                        )}
                        {brandConfig.socialLinks.tiktok && (
                            <a href={brandConfig.socialLinks.tiktok} target="_blank" rel="noopener noreferrer" className="text-gray-400 bg-gray-800/50 border-2 border-gray-700/80 rounded-full p-4 transition-all duration-300 hover:scale-110 hover:border-amber-400/60 hover:shadow-lg hover:shadow-amber-400/10 hover:text-amber-300">
                                <Youtube size={32} />
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </main>
        <Footer brandConfig={brandConfig} navigate={navigate} />
    </>
);

// --- NEW NOTIFICATION BELL COMPONENT ---
const NotificationBell: React.FC<{
    isOpen: boolean;
    onToggle: () => void;
    count: number;
    notifications: AdminNotification[];
    onNavigate: (page: AdminPage, orderId?: string) => void;
}> = ({ isOpen, onToggle, count, notifications, onNavigate }) => {
    return (
        <div className="relative">
            <button onClick={onToggle} className="relative p-2 text-gray-400 hover:text-white transition-colors">
                <Bell size={22} />
                {count > 0 && (
                    <span className="absolute top-0 right-0 block h-4 w-4 rounded-full bg-red-600 text-white text-[10px] text-center leading-4 animate-pulse">
                        {count}
                    </span>
                )}
            </button>
            {isOpen && (
                <div className="absolute left-0 mt-2 w-80 bg-gray-900 border border-amber-800/70 rounded-lg shadow-2xl z-50 animate-fade-in-quick">
                    <div className="p-3 font-bold text-white border-b border-gray-800">الإشعارات</div>
                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length > 0 ? (
                            notifications.map(n => (
                            <div key={n.id} onClick={() => onNavigate('orders')} className={`p-3 text-sm border-b border-gray-800 last:border-b-0 hover:bg-gray-800 cursor-pointer ${!n.is_read ? 'bg-amber-900/20' : ''}`}>
                                    <p className="text-gray-200">{n.message}</p>
                                    <p className="text-xs text-gray-500 mt-1">{new Date(n.created_at).toLocaleString('ar-IQ')}</p>
                                </div>
                            ))
                        ) : (
                            <p className="p-4 text-sm text-gray-400 text-center">لا توجد إشعارات.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
// --- END NOTIFICATION BELL COMPONENT ---

const NotificationSettings: React.FC<{
    showNotification: (message: string, type: NotificationMessage['type']) => void;
    brandConfig: BrandConfig;
}> = ({ showNotification, brandConfig }) => {
    // FIX: Use window.Notification to avoid conflict with the Notification component.
    const [permission, setPermission] = useState(window.Notification.permission);

    const requestPerm = async () => {
        // FIX: Use window.Notification to avoid conflict with the Notification component.
        const result = await window.Notification.requestPermission();
        setPermission(result);
        if (result === 'granted') {
            showNotification('تم تفعيل إشعارات سطح المكتب بنجاح!', 'success');
            // Show a test notification
            // FIX: Use window.Notification to avoid conflict with the Notification component.
            new window.Notification('KARAZE Perfume', { body: 'الإشعارات مفعلة الآن.', icon: brandConfig.logoImage || undefined });
        } else {
            showNotification('لم يتم منح إذن الإشعارات.', 'info');
        }
    };

    const getStatusInfo = () => {
        switch(permission) {
            case 'granted': return { text: 'مفعلة', color: 'text-green-400', desc: 'ستتلقى إشعارات فورية بالطلبات الجديدة مباشرة على سطح مكتبك.' };
            case 'denied': return { text: 'محظورة', color: 'text-red-400', desc: 'لقد قمت بحظر الإشعارات. يرجى تفعيلها من إعدادات المتصفح.' };
            default: return { text: 'غير مفعلة', color: 'text-yellow-400', desc: 'انقر على الزر أدناه لتفعيل الإشعارات الفورية.' };
        }
    };

    const statusInfo = getStatusInfo();

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl gold-gradient-text font-bold font-playfair">إعدادات الإشعارات</h2>
            </div>
            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 space-y-4 text-center">
                <h3 className="text-xl text-white font-playfair">إشعارات سطح المكتب</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                    ابق على اطلاع دائم بكل طلب جديد فور وصوله من خلال تفعيل الإشعارات الفورية على جهازك.
                </p>
                <div className="my-4">
                    <span className="text-gray-300">الحالة الحالية: </span>
                    <span className={`font-bold ${statusInfo.color}`}>{statusInfo.text}</span>
                    <p className="text-sm text-gray-500 mt-1">{statusInfo.desc}</p>
                </div>
                {permission !== 'granted' && (
                    <button 
                        onClick={requestPerm} 
                        disabled={permission === 'denied'}
                        className="gold-gradient-bg text-black font-bold px-6 py-2 rounded-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {permission === 'denied' ? 'تم حظر الإذن' : 'تفعيل الإشعارات'}
                    </button>
                )}
            </div>
        </div>
    );
};

type AdminDashboardProps = {
    navigate: (page: Page) => void;
    handleLogout: () => void;
    brandConfig: BrandConfig;
    adminNotifications: AdminNotification[];
    unreadNotifCount: number;
    handleMarkNotificationsAsRead: () => void;
    orders: Order[];
    products: Product[];
    branches: Branch[];
    aboutUsContent: AboutUsContent;
    heroImage: string;
    chatbotConfig: ChatbotConfig;
    landingPageConfig: LandingPageConfig;
    editingProduct: Product | 'new' | null;
    setEditingProduct: (p: Product | 'new' | null) => void;
    handleSaveProduct: (productData: Omit<Product, 'id' | 'images' | 'sizes'>, sizes: Product['sizes'], images: (string | File)[], imagesToRemove: string[]) => Promise<void>;
    handleDeleteProduct: (id: string) => void;
    selectedOrder: Order | null;
    setSelectedOrder: (o: Order | null) => void;
    handleOrderStatusChange: (orderId: string, newStatus: Order['status']) => void;
    setOrderToPrint: (o: Order | null) => void;
    handleRefreshOrders: () => Promise<boolean>;
    handleSaveBranch: (branch: Branch, imageFile: File | null) => Promise<void>;
    handleDeleteBranch: (branchId: string) => Promise<void>;
    requestConfirmation: (message: string, onConfirm: () => void, options?: { title?: string; confirmText?: string; }) => void;
    handleSaveHeroImage: (imagePreviewUrl: string, imageFile: File | null) => void;
    handleSaveAboutUs: (newContent: AboutUsContent, mainImageFile: File | null) => void;
    handleSaveBrandConfig: (partialConfig: Partial<BrandConfig>, files: { logo?: File }) => Promise<void>;
    handleSaveLandingPageConfig: (newConfig: LandingPageConfig, files: { logo?: File }) => Promise<void>;
    handleSaveBotSettings: (newConfig: ChatbotConfig, iconFile: File | null) => void;
    showNotification: (message: string, type: NotificationMessage['type']) => void;
    adminPage: AdminPage;
    setAdminPage: (page: AdminPage) => void;
    settingsPage: SettingsPage;
    setSettingsPage: (page: SettingsPage) => void;
};

const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
    const {
        navigate, handleLogout, brandConfig, adminNotifications, unreadNotifCount, handleMarkNotificationsAsRead,
        orders, products, branches, aboutUsContent, heroImage, chatbotConfig, landingPageConfig,
        editingProduct, setEditingProduct, handleSaveProduct, handleDeleteProduct,
        selectedOrder, setSelectedOrder, handleOrderStatusChange, setOrderToPrint, handleRefreshOrders,
        handleSaveBranch, handleDeleteBranch, requestConfirmation,
        handleSaveHeroImage, handleSaveAboutUs, handleSaveBrandConfig, handleSaveLandingPageConfig,
        handleSaveBotSettings, showNotification,
        adminPage, setAdminPage, settingsPage, setSettingsPage
    } = props;

    const [isMobileAdminMenuOpen, setIsMobileAdminMenuOpen] = useState(false);
    const [isNotificationBellOpen, setIsNotificationBellOpen] = useState(false);
    
    // FIX: Lift hooks from renderAdminPage to the top level to prevent conditional hook calls.
    const [productSearch, setProductSearch] = useState('');
    const [orderFilter, setOrderFilter] = useState<Order['status'] | 'All'>('All');
    const [lastUpdated, setLastUpdated] = useState(new Date());
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [timeAgo, setTimeAgo] = useState('الآن');

    const refreshOrders = useCallback(async () => {
        setIsRefreshing(true);
        const success = await handleRefreshOrders();
        if (success) {
            setLastUpdated(new Date());
        }
        setIsRefreshing(false);
    }, [handleRefreshOrders]);

    useEffect(() => {
        if (adminPage === 'orders') {
            const intervalId = setInterval(refreshOrders, 30000); // 30 seconds
            return () => clearInterval(intervalId);
        }
    }, [adminPage, refreshOrders]);

    useEffect(() => {
        if (adminPage === 'orders') {
            const updateTimer = setInterval(() => {
                const seconds = Math.round((Date.now() - lastUpdated.getTime()) / 1000);
                if (seconds < 60) {
                    setTimeAgo("الآن");
                } else {
                    const minutes = Math.floor(seconds / 60);
                    setTimeAgo(`منذ ${minutes} ${minutes === 1 ? 'دقيقة' : 'دقائق'}`);
                }
            }, 5000);
            return () => clearInterval(updateTimer);
        }
    }, [adminPage, lastUpdated]);

    const adminPageTitles: { [key in AdminPage]: string } = {
        dashboard: 'لوحة القيادة',
        products: 'إدارة المنتجات',
        orders: 'إدارة الطلبات',
        branches: 'إدارة الفروع',
        statement: 'كشف الحساب',
        settings: 'الإعدادات',
    };

    const handleAdminNav = (page: AdminPage) => {
        setAdminPage(page);
        setIsMobileAdminMenuOpen(false);
        setIsNotificationBellOpen(false); // Close notifications when navigating
    };

    const handleToggleNotifications = () => {
        if (!isNotificationBellOpen) {
            handleMarkNotificationsAsRead();
        }
        setIsNotificationBellOpen(!isNotificationBellOpen);
    };
    
    const stats = {
        totalRevenue: orders.filter(o => o.status === 'Delivered').reduce((sum, o) => sum + o.total, 0),
        pendingOrders: orders.filter(o => o.status === 'Pending').length,
        totalProducts: products.length,
        monthlySales: orders.filter(o => new Date(o.date).getMonth() === new Date().getMonth() && (o.status === 'Delivered' || o.status === 'Shipped')).reduce((sum, o) => sum + o.total, 0)
    };
    
    // Components for the new dashboard design
    const PageHeader: React.FC<{ title: string, children?: React.ReactNode }> = ({ title, children }) => (
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
            <h1 className="text-3xl font-bold text-white">{title}</h1>
            <div className="flex items-center gap-2">{children}</div>
        </div>
    );

    const StatCard: React.FC<{title: string, value: string | number, icon: React.ReactNode, change?: number}> = ({ title, value, icon, change }) => (
        <div className="bg-gray-900/50 p-5 rounded-lg border border-gray-800 hover:border-amber-700/60 transition-colors duration-300 flex items-start justify-between">
            <div>
                <p className="text-gray-400 text-sm font-medium mb-2">{title}</p>
                <p className="text-2xl font-bold text-white">{value}</p>
                {change !== undefined && (
                    <div className={`mt-1 flex items-center text-xs ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {change >= 0 ? <ArrowUp size={12} className="mr-1" /> : <ArrowDown size={12} className="mr-1" />}
                        {Math.abs(change)}% عن الشهر الماضي
                    </div>
                )}
            </div>
             <div className="p-3 bg-gray-800 rounded-full">
                {icon}
            </div>
        </div>
    );
    
    const SalesChart: React.FC<{ orders: Order[] }> = ({ orders }) => {
        const salesData = useMemo(() => {
            const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
            const data = Array(7).fill(0).map((_, i) => {
                const d = new Date();
                d.setDate(d.getDate() - i);
                return { day: days[d.getDay()], total: 0 };
            }).reverse();
    
            const last7Days = new Date();
            last7Days.setDate(last7Days.getDate() - 7);
    
            orders.forEach(order => {
                const orderDate = new Date(order.date);
                if (orderDate > last7Days && (order.status === 'Delivered' || order.status === 'Shipped')) {
                    const dayIndex = data.findIndex(d => d.day === days[orderDate.getDay()]);
                    if (dayIndex !== -1) {
                        data[dayIndex].total += order.total;
                    }
                }
            });
            
            const maxVal = Math.max(...data.map(d => d.total));
            return {
                labels: data.map(d => d.day),
                values: data.map(d => ({
                    amount: d.total,
                    height: maxVal > 0 ? (d.total / maxVal) * 100 : 0
                }))
            };
        }, [orders]);
    
        return (
            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800 h-full flex flex-col">
                <h3 className="text-lg font-semibold text-white mb-4">مبيعات آخر 7 أيام</h3>
                <div className="flex-grow flex items-end justify-between gap-2 pt-4">
                    {salesData.values.map((val, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                            <div className="relative flex-grow w-full flex items-end justify-center">
                                <div 
                                    className="chart-bar animate-bar-grow" 
                                    style={{ height: `${val.height}%`, animationDelay: `${i * 50}ms` }}
                                ></div>
                                <div className="absolute -top-7 right-1/2 translate-x-1/2 text-xs bg-gray-700 text-white px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    {val.amount.toLocaleString()} د.ع
                                </div>
                            </div>
                            <span className="text-xs text-gray-400">{salesData.labels[i]}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const OrderStatusPieChart: React.FC<{ orders: Order[] }> = ({ orders }) => {
        const statusCounts = useMemo(() => {
            const counts: { [key in Order['status']]: number } = { Pending: 0, Shipped: 0, Delivered: 0, Canceled: 0 };
            orders.forEach(o => counts[o.status]++);
            return counts;
        }, [orders]);

        const totalOrders = orders.length;

        const chartData = [
            { status: 'Pending', color: '#f59e0b' }, // amber-500
            { status: 'Shipped', color: '#3b82f6' }, // blue-500
            { status: 'Delivered', color: '#22c55e' }, // green-500
            { status: 'Canceled', color: '#ef4444' } // red-500
        ];

        const conicGradient = useMemo(() => {
            if (totalOrders === 0) return 'rgb(55 65 81)'; // gray-700
            let gradient = '';
            let currentPercentage = 0;
            chartData.forEach(({ status, color }) => {
                const percentage = (statusCounts[status as Order['status']] / totalOrders) * 100;
                if (percentage > 0) {
                    gradient += `, ${color} ${currentPercentage}% ${currentPercentage + percentage}%`;
                    currentPercentage += percentage;
                }
            });
            return `conic-gradient(${gradient.substring(2)})`;
        }, [statusCounts, totalOrders]);

        return (
            <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800">
                <h3 className="text-lg font-semibold text-white mb-4">توزيع الطلبات</h3>
                <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="relative">
                        <div className="pie-chart" style={{ '--chart-colors': conicGradient } as React.CSSProperties}></div>
                         <div className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white">{totalOrders}</div>
                    </div>
                    <div className="flex-grow space-y-2">
                        {chartData.map(({ status, color }) => (
                            <div key={status} className="flex items-center justify-between text-sm">
                                <div className="flex items-center">
                                    <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: color }}></span>
                                    <span className="text-gray-300">{getStatusArabic(status as Order['status'])}</span>
                                </div>
                                <span className="font-semibold text-white">{statusCounts[status as Order['status']]}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };
    
    const DashboardPage = () => {
        const recentOrders = orders.slice(0, 5);
        return (
             <div className="space-y-8">
                <PageHeader title="مرحباً بعودتك، مدير!">
                    <button onClick={() => setEditingProduct('new')} className="gold-gradient-bg text-black text-sm font-bold px-4 py-2 rounded-lg flex items-center gap-2 transition">
                       <Plus size={16}/> إضافة منتج جديد
                    </button>
                </PageHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                   <StatCard title="إجمالي الإيرادات" value={`${stats.totalRevenue.toLocaleString()} د.ع`} icon={<DollarSign size={24} className="text-green-400"/>} change={5.2} />
                   <StatCard title="مبيعات هذا الشهر" value={`${stats.monthlySales.toLocaleString()} د.ع`} icon={<BarChart2 size={24} className="text-blue-400"/>} />
                   <StatCard title="طلبات قيد الانتظار" value={stats.pendingOrders} icon={<ShoppingCart size={24} className="text-yellow-400"/>} />
                   <StatCard title="إجمالي المنتجات" value={stats.totalProducts} icon={<Package size={24} className="text-purple-400"/>} />
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    <div className="lg:col-span-3">
                        <SalesChart orders={orders} />
                    </div>
                    <div className="lg:col-span-2 space-y-6">
                       <OrderStatusPieChart orders={orders} />
                    </div>
                </div>

                <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-800">
                     <h3 className="text-lg font-semibold text-white mb-4">أحدث الطلبات</h3>
                     <div className="overflow-x-auto">
                        <table className="admin-table">
                             <thead className="bg-transparent">
                                 <tr>
                                     <th className="px-4 py-2">العميل</th>
                                     <th className="px-4 py-2">التاريخ</th>
                                     <th className="px-4 py-2">الحالة</th>
                                     <th className="px-4 py-2 text-left">الإجمالي</th>
                                 </tr>
                             </thead>
                             <tbody>
                                {recentOrders.map(order => (
                                    <tr key={order.id} className="no-hover">
                                        <td className="px-4 py-3">
                                             <p className="font-semibold text-gray-200">{order.customerName}</p>
                                             <p className="text-xs text-gray-500 font-mono">{order.invoiceNumber}</p>
                                        </td>
                                         <td className="px-4 py-3">{new Date(order.date).toLocaleDateString('ar-IQ')}</td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusClasses(order.status).bg} ${getStatusClasses(order.status).text}`}>
                                                {getStatusArabic(order.status)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-left font-bold text-amber-300">{order.total.toLocaleString()} د.ع</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                     </div>
                </div>
             </div>
        );
    };

    const renderAdminPage = () => {
        switch (adminPage) {
            case 'products':
                const filteredProducts = products.filter(p => geti18nValue(p.name).toLowerCase().includes(productSearch.toLowerCase()));
                return (
                    <div className="space-y-6">
                        {editingProduct && <ProductForm product={editingProduct === 'new' ? null : editingProduct} onSave={handleSaveProduct} onCancel={() => setEditingProduct(null)} />}
                        <PageHeader title="المنتجات">
                            <div className="relative">
                                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
                                <input 
                                    type="text" 
                                    placeholder="بحث عن منتج..."
                                    value={productSearch}
                                    onChange={(e) => setProductSearch(e.target.value)}
                                    className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg pl-10 pr-3 py-2 w-48 focus:ring-amber-500 focus:border-amber-500"
                                />
                            </div>
                            <button onClick={() => setEditingProduct('new')} className="gold-gradient-bg text-black font-bold px-4 py-2 rounded-lg flex items-center gap-2 text-sm"><Plus size={16}/> إضافة منتج</button>
                        </PageHeader>
                        <div className="bg-gray-900/50 rounded-lg border border-gray-800 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>المنتج</th>
                                            <th>الصنف</th>
                                            <th>الحالة</th>
                                            <th>السعر</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredProducts.map(p => (
                                            <tr key={p.id}>
                                                <td>
                                                    <div className="flex items-center gap-3">
                                                        <img src={p.images[0]} alt={geti18nValue(p.name)} className="w-10 h-10 rounded-md object-cover"/>
                                                        <span className="font-medium text-white">{geti18nValue(p.name)}</span>
                                                    </div>
                                                </td>
                                                <td>{p.category}</td>
                                                <td>
                                                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${p.isAvailable ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>{p.isAvailable ? 'متوفر' : 'غير متوفر'}</span>
                                                </td>
                                                <td className="font-mono">{p.sizes[0]?.price.toLocaleString()} د.ع</td>
                                                <td className="text-left">
                                                    <button onClick={() => setEditingProduct(p)} className="p-2 text-gray-400 hover:text-blue-400"><Edit3 size={16} /></button>
                                                    <button onClick={() => handleDeleteProduct(p.id)} className="p-2 text-gray-400 hover:text-red-400"><Trash2 size={16} /></button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                );
            case 'orders':
                const filteredOrders = orders.filter(o => orderFilter === 'All' || o.status === orderFilter);
                 return (
                    <div className="space-y-6">
                        {/* FIX: Pass the setOrderToPrint state setter to the OrderDetailsModal component. */}
                         {selectedOrder && <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} onStatusChange={handleOrderStatusChange} onPrint={setOrderToPrint} />}
                        <PageHeader title="الطلبات">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2 text-xs text-gray-400">
                                    <span>آخر تحديث: {timeAgo}</span>
                                </div>
                                <button onClick={refreshOrders} disabled={isRefreshing} className="p-1.5 text-gray-300 hover:text-white rounded-full bg-gray-800/50 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-wait" title="تحديث">
                                    <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
                                </button>
                                <div className="flex items-center gap-1 bg-gray-800 p-1 rounded-lg">
                                    {(['All', 'Pending', 'Shipped', 'Delivered', 'Canceled'] as const).map(status => (
                                        <button 
                                            key={status} 
                                            onClick={() => setOrderFilter(status)}
                                            className={`px-3 py-1 text-sm font-semibold rounded-md transition ${orderFilter === status ? 'bg-amber-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}
                                        >
                                            {status === 'All' ? 'الكل' : getStatusArabic(status)}
                                        </button>
                                    ))}
                                </div>
                                <button onClick={() => exportOrdersToXLSX(orders)} className="bg-gray-700 hover:bg-gray-600 text-white font-semibold px-4 py-2 rounded-lg flex items-center gap-2 text-sm"><Download size={16}/> تصدير</button>
                            </div>
                        </PageHeader>
                         <div className="bg-gray-900/50 rounded-lg border border-gray-800 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>الفاتورة</th>
                                            <th>العميل</th>
                                            <th>التاريخ</th>
                                            <th>الإجمالي</th>
                                            <th>الحالة</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredOrders.map(order => (
                                            <tr key={order.id}>
                                                <td className="font-mono text-white">{order.invoiceNumber}</td>
                                                <td>{order.customerName}</td>
                                                <td>{new Date(order.date).toLocaleDateString('ar-IQ')}</td>
                                                <td className="text-amber-300 font-semibold">{order.total.toLocaleString()} د.ع</td>
                                                <td>
                                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusClasses(order.status).bg} ${getStatusClasses(order.status).text}`}>
                                                        {getStatusArabic(order.status)}
                                                    </span>
                                                </td>
                                                 <td className="text-left">
                                                    <button onClick={() => setSelectedOrder(order)} className="p-2 text-gray-400 hover:text-blue-400"><Eye size={16} /></button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                );
            case 'branches':
                return <BranchesSettings branches={branches} onSaveBranch={handleSaveBranch} onDeleteBranch={handleDeleteBranch} requestConfirmation={requestConfirmation} />;
            case 'statement':
                // FIX: Pass orders prop to AccountStatementPage
                return <AccountStatementPage orders={orders} />;
            case 'settings':
                return (
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        <div className="lg:col-span-1">
                             <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-800 sticky top-24">
                                 <h3 className="text-lg font-semibold text-amber-400 mb-4 font-playfair">أقسام الإعدادات</h3>
                                 <nav className="flex flex-col space-y-2">
                                     {[
                                         {id: 'homepage', label: 'الواجهة الرئيسية', icon: Home},
                                         {id: 'about-us', label: 'من نحن', icon: BookOpen},
                                         {id: 'brand', label: 'العلامة التجارية', icon: ImageIcon},
                                         {id: 'landing-page', label: 'صفحة الهبوط', icon: Video},
                                         {id: 'bot', label: 'المساعد الذكي', icon: Bot},
                                         {id: 'notifications', label: 'الإشعارات', icon: Bell},
                                     ].map(item => (
                                         <button
                                            key={item.id}
                                            onClick={() => setSettingsPage(item.id as SettingsPage)}
                                            className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors w-full text-right ${settingsPage === item.id ? 'bg-amber-900/40 text-amber-300' : 'text-gray-300 hover:bg-gray-800'}`}>
                                             <item.icon size={18}/>
                                             {item.label}
                                         </button>
                                     ))}
                                 </nav>
                             </div>
                        </div>
                         <div className="lg:col-span-3">
                            {settingsPage === 'homepage' && <HomePageSettings heroImage={heroImage} onSave={handleSaveHeroImage} />}
                            {settingsPage === 'about-us' && <AboutUsSettings content={aboutUsContent} onSave={handleSaveAboutUs} requestConfirmation={requestConfirmation} />}
                            {settingsPage === 'brand' && <BrandIdentitySettings config={brandConfig} onSave={(partial, files) => handleSaveBrandConfig(partial, { logo: files.logo })} />}
                            {settingsPage === 'landing-page' && <LandingPageSettings config={landingPageConfig} onSave={handleSaveLandingPageConfig} />}
                            {settingsPage === 'bot' && <BotSettings config={chatbotConfig} onSave={handleSaveBotSettings} />}
                            {settingsPage === 'notifications' && <NotificationSettings showNotification={showNotification} brandConfig={brandConfig} />}
                        </div>
                    </div>
                );
            case 'dashboard':
            default:
                return <DashboardPage />;
        }
    };

    const SidebarContent = () => (
         <div className="flex flex-col h-full bg-gray-900">
            <div className="flex items-center gap-2 mb-8 px-4 h-20 border-b border-gray-800">
                {brandConfig.logoImage && <img className="h-10 w-auto" src={brandConfig.logoImage} alt="KARAZE Logo" />}
                <span className="text-xl font-bold gold-gradient-text font-playfair">لوحة التحكم</span>
            </div>
            <nav className="space-y-1.5 flex-grow px-4">
                 {[
                    {id: 'dashboard', label: 'لوحة القيادة', icon: BarChart2},
                    {id: 'products', label: 'المنتجات', icon: Package},
                    {id: 'orders', label: 'الطلبات', icon: ShoppingCart},
                    {id: 'branches', label: 'الفروع', icon: MapPin},
                    {id: 'statement', label: 'كشف الحساب', icon: CreditCard},
                    {id: 'settings', label: 'الإعدادات', icon: Settings},
                ].map(item => (
                     <button
                        key={item.id}
                        onClick={() => handleAdminNav(item.id as AdminPage)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-lg transition-colors relative ${adminPage === item.id ? 'bg-amber-900/40 text-amber-300' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}
                    >
                        <item.icon size={20} />
                        {item.label}
                    </button>
                ))}
            </nav>
            <div className="p-4 mt-4 border-t border-gray-800">
                <button onClick={() => navigate('home')} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 rounded-lg mb-2">
                    <Home size={20}/> العودة للمتجر
                </button>
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400 hover:bg-red-900/30 rounded-lg">
                    <LogIn size={20} style={{ transform: 'rotate(180deg)' }}/> تسجيل الخروج
                </button>
            </div>
        </div>
    );


    return (
        <div className="admin-bg min-h-screen text-gray-200">
            <div className="flex">
                {/* Sidebar for desktop (sticky) */}
                <aside className="h-screen w-64 flex-col hidden lg:flex lg:sticky top-0 border-l border-gray-800">
                    <SidebarContent />
                </aside>
                
                 {/* Mobile slide-in menu with backdrop */}
                <div className={`lg:hidden fixed inset-0 z-40 ${isMobileAdminMenuOpen ? 'block' : 'hidden'}`}>
                     <div className="absolute inset-0 bg-black/60" onClick={() => setIsMobileAdminMenuOpen(false)}></div>
                     <aside className="absolute right-0 top-0 bottom-0 w-64 bg-gray-900 border-l border-gray-800 transition-transform duration-300 ease-in-out transform flex flex-col"
                            style={{ transform: isMobileAdminMenuOpen ? 'translateX(0)' : 'translateX(100%)' }}>
                        <SidebarContent />
                    </aside>
                </div>

                <main className="flex-1 min-w-0">
                     {/* Header for all sizes */}
                     <header className="sticky top-0 z-30 bg-gray-900/80 backdrop-blur-md p-4 flex justify-between items-center border-b border-gray-800">
                         <div className="flex items-center gap-4">
                             <button onClick={() => setIsMobileAdminMenuOpen(true)} className="lg:hidden text-gray-300 p-2">
                                <Menu size={24} />
                            </button>
                            <h2 className="text-xl font-bold text-white font-playfair hidden sm:block">
                                {adminPageTitles[adminPage]}
                            </h2>
                         </div>
                        <NotificationBell
                            isOpen={isNotificationBellOpen}
                            onToggle={handleToggleNotifications}
                            count={unreadNotifCount}
                            notifications={adminNotifications}
                            onNavigate={handleAdminNav}
                         />
                    </header>

                     {/* Page Content */}
                    <div className="p-4 sm:p-6 lg:p-8">
                        {renderAdminPage()}
                    </div>
                </main>
            </div>
        </div>
    );
};


const App: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [cart, setCart] = useLocalStorage<CartItem[]>('cart', []);
    const [orders, setOrders] = useState<Order[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [aboutUsContent, setAboutUsContent] = useState<AboutUsContent>(INITIAL_ABOUT_US_CONTENT_PLACEHOLDER);
    const [heroImage, setHeroImage] = useState<string>('');
    const [brandConfig, setBrandConfig] = useState<BrandConfig>(DEFAULT_BRAND_CONFIG);
    const [chatbotConfig, setChatbotConfig] = useState<ChatbotConfig>(INITIAL_CHATBOT_CONFIG_PLACEHOLDER);
    const [landingPageConfig, setLandingPageConfig] = useState<LandingPageConfig>(DEFAULT_LANDING_PAGE_CONFIG);
    
    const [initialLoadComplete, setInitialLoadComplete] = useState(false);
    const [minTimePassed, setMinTimePassed] = useState(false);
    const [appVisible, setAppVisible] = useState(false);
    
    const [currentPage, setCurrentPage] = useState<Page>('home');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [authChecked, setAuthChecked] = useState(false);
    
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [editingProduct, setEditingProduct] = useState<Product | null | 'new'>(null);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    const [uiNotifications, setUiNotifications] = useState<NotificationMessage[]>([]);
    const notificationIdCounter = useRef(0);
    
    const [confirmation, setConfirmation] = useState<{
        isOpen: boolean;
        message: string;
        onConfirm: () => void;
        title?: string;
        confirmText?: string;
    }>({ isOpen: false, message: '', onConfirm: () => {} });

    // --- NEW NOTIFICATION STATES ---
    const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    // --- END NEW NOTIFICATION STATES ---

    const [orderToPrint, setOrderToPrint] = useState<Order | null>(null);
    
    const cartButtonRef = useRef<HTMLButtonElement>(null);
    const [cartAnimationTrigger, setCartAnimationTrigger] = useState(0);

    const [scrolled, setScrolled] = useState(false);

    // State for Admin panel navigation, lifted up to fix conditional hook error
    const [adminPage, setAdminPage] = useState<AdminPage>('dashboard');
    const [settingsPage, setSettingsPage] = useState<SettingsPage>('brand');

    useEffect(() => {
        // Fix scroll restoration issue where browser jumps to previous position
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            setMinTimePassed(true);
        }, 2500); // Minimum display time for landing page
        return () => clearTimeout(timer);
    }, []);

    const shouldExitLanding = initialLoadComplete && minTimePassed;

    useEffect(() => {
        if (shouldExitLanding) {
            const timer = setTimeout(() => {
                setAppVisible(true);
            }, 800); // Fade-out animation duration
            return () => clearTimeout(timer);
        }
    }, [shouldExitLanding]);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
        };
        window.addEventListener('scroll', handleScroll);
        // Clean up
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Printing logic
    useEffect(() => {
        const handleAfterPrint = () => {
            setOrderToPrint(null);
        };

        window.addEventListener('afterprint', handleAfterPrint);
        
        if (orderToPrint) {
            window.print();
        }

        return () => {
            window.removeEventListener('afterprint', handleAfterPrint);
        };
    }, [orderToPrint]);

    const showNotification = useCallback((message: string, type: NotificationMessage['type'], onClick?: () => void) => {
        const id = notificationIdCounter.current++;
        setUiNotifications(prev => [...prev, { id, message, type, onClick }]);
        setTimeout(() => {
            setUiNotifications(prev => prev.filter(n => n.id !== id));
        }, 5000);
    }, []);

    const requestConfirmation = (message: string, onConfirm: () => void, options: { title?: string; confirmText?: string; } = {}) => {
        setConfirmation({
            isOpen: true,
            message,
            onConfirm: () => {
                onConfirm();
                setConfirmation({ isOpen: false, message: '', onConfirm: () => {} });
            },
            ...options
        });
    };
    
    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            setIsLoggedIn(!!session);
            setAuthChecked(true);
        });

        supabase.auth.getSession().then(({ data: { session } }) => {
            setIsLoggedIn(!!session);
            setAuthChecked(true);
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);


    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                // Fetch Products with sizes
                const { data: productsData, error: productsError } = await supabase
                    .from('products')
                    .select(`*, product_sizes(size, price)`);
                if (productsError) throw productsError;
                const formattedProducts = productsData.map((p: any) => ({
                    id: p.id,
                    name: p.name,
                    category: p.category,
                    description: p.description,
                    isAvailable: p.is_available, // Map is_available
                    images: p.images || [],
                    sizes: (p.product_sizes || []).map((ps: any) => ({ size: ps.size, price: ps.price }))
                }));
                setProducts(formattedProducts);
                
                // Fetch Orders with items
                const { data: ordersData, error: ordersError } = await supabase
                    .from('orders')
                    .select(`*, order_items(*)`)
                    .order('created_at', { ascending: false });
                if(ordersError) throw ordersError;
                const formattedOrders = ordersData.map(formatOrderFromSupabase);
                setOrders(formattedOrders);

                // Fetch Branches
                const { data: branchesData, error: branchesError } = await supabase.from('branches').select('*');
                if (branchesError) throw branchesError;
                const formattedBranches = branchesData.map(b => ({
                    id: b.id,
                    city: b.city,
                    address: b.address,
                    phone: b.phone,
                    image: b.image,
                    mapLink: b.map_link, // Map from db to component state
                }));
                setBranches(formattedBranches);

                // Fetch Settings (assuming one row with id 1)
                const { data: settingsData, error: settingsError } = await supabase.from('settings').select('*').eq('id', 1).single();
                if(settingsError) {
                    console.warn("Could not fetch settings. Using defaults.", settingsError);
                }
                if (settingsData) {
                    setAboutUsContent(settingsData.about_us_content || INITIAL_ABOUT_US_CONTENT_PLACEHOLDER);
                    setHeroImage(settingsData.hero_image || '');
                    setBrandConfig(settingsData.brand_config || DEFAULT_BRAND_CONFIG);
                    setChatbotConfig(settingsData.chatbot_config || INITIAL_CHATBOT_CONFIG_PLACEHOLDER);
                    setLandingPageConfig(settingsData.landing_page_config || DEFAULT_LANDING_PAGE_CONFIG);
                }
                
                // NEW: Fetch Notifications for Admin
                if (isLoggedIn) {
                    const { data: notifsData, error: notifsError } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(20);
                    if (notifsData) {
                        setAdminNotifications(notifsData);
                        setUnreadNotifCount(notifsData.filter(n => !n.is_read).length);
                    }
                }


            } catch (error: any) {
                console.error("Error fetching initial data:", error);
                showNotification(`فشل تحميل البيانات: ${error.message}`, 'error');
            } finally {
                setInitialLoadComplete(true);
            }
        };
        fetchInitialData();
    }, [isLoggedIn, showNotification]);

    // Realtime listener for new orders (for admin)
    useEffect(() => {
        if (!isLoggedIn) return;

        const ordersChannel = supabase
            .channel('new-orders-notifications')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'orders' },
                async (payload) => {
                    const newOrder = payload.new as any;
                    // This notification is for the UI popup
                    showNotification(
                        `طلب جديد من ${newOrder.customer_name}!`,
                        'admin',
                        () => { navigate('admin'); }
                    );

                    // Native Browser Notification
                    // FIX: Use window.Notification to avoid conflict with the Notification component.
                    if (window.Notification.permission === 'granted') {
                        const notification = new window.Notification('طلب جديد في كرزة!', {
                            body: `تم استلام طلب جديد من ${newOrder.customer_name}.`,
                            icon: brandConfig.logoImage || undefined,
                            badge: brandConfig.logoImage || undefined,
                            tag: newOrder.id
                        });
                        notification.onclick = () => {
                            window.focus();
                            navigate('admin');
                        };
                    }

                    // Fetch the full order details and add to state
                     try {
                        const { data: orderData, error } = await supabase
                            .from('orders')
                            .select(`*, order_items(*)`)
                            .eq('id', newOrder.id)
                            .single();
                        if (error) throw error;
                        if (orderData) {
                            const formattedOrder = formatOrderFromSupabase(orderData);
                            setOrders(prev => [formattedOrder, ...prev]);
                        }
                    } catch (error) {
                        console.error("Failed to fetch new order details in realtime:", error);
                    }
                }
            )
            .subscribe();

        // NEW: Realtime listener for the bell notifications
        const notificationsChannel = supabase
            .channel('admin-notifications')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'notifications' },
                (payload) => {
                    const newNotif = payload.new as AdminNotification;
                    setAdminNotifications(prev => [newNotif, ...prev]);
                    setUnreadNotifCount(prev => prev + 1);
                    audioRef.current?.play().catch(e => console.error("Audio play failed:", e));
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(ordersChannel);
            supabase.removeChannel(notificationsChannel);
        };
    }, [isLoggedIn, brandConfig.logoImage, showNotification]);

    useEffect(() => {
        if (cartAnimationTrigger > 0) {
            const button = cartButtonRef.current;
            if (button) {
                button.classList.add('animate-cart-bounce');
                const timer = setTimeout(() => {
                    button.classList.remove('animate-cart-bounce');
                }, 600); // Duration of the animation
                return () => clearTimeout(timer);
            }
        }
    }, [cartAnimationTrigger]);

    const handleLogout = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            showNotification(`فشل تسجيل الخروج: ${error.message}`, 'error');
        } else {
            setCurrentPage('home');
            showNotification('تم تسجيل الخروج.', 'info');
        }
    };

    const handleAddToCart = (item: Omit<CartItem, 'id'>) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(i => i.productId === item.productId && i.size === item.size);
            if (existingItem) {
                return prevCart.map(i => i.id === existingItem.id ? { ...i, quantity: i.quantity + item.quantity } : i);
            } else {
                return [...prevCart, { ...item, id: `${item.productId}-${item.size}-${Date.now()}` }];
            }
        });
        showNotification(`${geti18nValue(item.name)} (${item.quantity}) أضيف إلى السلة.`, 'success');
        setCartAnimationTrigger(prev => prev + 1);
    };

    const handleBuyNow = (item: Omit<CartItem, 'id'>) => {
        handleAddToCart(item);
        navigate('checkout');
    };
    
    const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
        if (newQuantity < 1) {
            handleRemoveFromCart(itemId);
        } else {
            setCart(prevCart => prevCart.map(item => item.id === itemId ? { ...item, quantity: newQuantity } : item));
        }
    };
    
    const handleRemoveFromCart = (itemId: string) => {
        setCart(prevCart => prevCart.filter(item => item.id !== itemId));
    };

    const handlePlaceOrder = async (orderDetails: Omit<Order, 'id' | 'invoiceNumber' | 'date' | 'status'>) => {
        let displayId = '';
        try {
            const { data: nextSequence, error: rpcError } = await supabase.rpc('get_next_invoice_sequence');
            if (rpcError) {
                console.warn("RPC call failed, falling back to timestamp-based invoice ID.", rpcError);
                const timestamp = Date.now().toString();
                displayId = `K-${timestamp.substring(timestamp.length - 8)}`;
            } else {
                displayId = `karaze2025${String(nextSequence).padStart(4, '0')}`;
            }
        } catch (e) {
            const timestamp = Date.now().toString();
            displayId = `K-${timestamp.substring(timestamp.length - 8)}`;
        }

        const { data: orderData, error: orderError } = await supabase
            .from('orders')
            .insert({
                customer_name: orderDetails.customerName,
                address_country: orderDetails.address.country,
                address_state: orderDetails.address.state,
                address_details: orderDetails.address.details,
                phone: orderDetails.phone,
                total: orderDetails.total,
                payment_method: orderDetails.paymentMethod,
                status: 'Pending',
                invoice_display_id: displayId,
            })
            .select()
            .single();

        if (orderError) {
            console.error('Order insertion error:', JSON.stringify(orderError, null, 2));
            throw orderError;
        }

        const newOrderId = orderData.id;
        
        const itemsToInsert = orderDetails.items.map(item => {
             const originalProduct = products.find(p => p.id === item.productId);
             const productNameSource = originalProduct ? originalProduct.name : item.name;
             
             const arabicName = geti18nValue(productNameSource, 'ar');
             const finalProductNameObject = { ar: arabicName || 'اسم المنتج غير متوفر' };

             return {
                order_id: newOrderId,
                product_id: item.productId,
                product_name: finalProductNameObject,
                product_image: item.image,
                size: item.size,
                price: item.price,
                quantity: item.quantity,
             };
        });

        const { error: itemsError } = await supabase.from('order_items').insert(itemsToInsert);

        if (itemsError) {
            console.error('Order items insertion error:', JSON.stringify(itemsError, null, 2));
            // Attempt to roll back the order creation
            await supabase.from('orders').delete().eq('id', newOrderId);
            throw itemsError;
        }
        
        // This notification is for the admin panel, not the user.
        await supabase.from('notifications').insert({
            message: `طلب جديد من ${orderDetails.customerName}`,
            link_to: `/admin/orders`
        });

        // Actions to perform on successful order
        setCart([]);
        navigate('home');
        showNotification(`تم استلام طلبك بنجاح! رقم الفاتورة: ${displayId}`, 'success');
        handleRefreshOrders();
    };
    
    const handleSaveProduct = async (
        productData: Omit<Product, 'id' | 'images' | 'sizes'>,
        sizes: Product['sizes'],
        images: (string | File)[],
        imagesToRemove: string[]
    ) => {
        const isNewProduct = !editingProduct || editingProduct === 'new';
    
        try {
            // 1. Upload new images (File objects) to storage
            const uploadPromises = images
                .filter((img): img is File => img instanceof File)
                .map(file => uploadFileAndGetUrl(file, 'site_assets', 'products'));
    
            const newImageUrls = await Promise.all(uploadPromises);
            
            // 2. Combine with existing image URLs
            const existingImageUrls = images.filter((img): img is string => typeof img === 'string');
            const finalImageUrls = [...existingImageUrls, ...newImageUrls];
    
            // TODO: Handle deleting images from storage in `imagesToRemove` array
            
            // FIX: Map isAvailable to is_available for Supabase
            const { isAvailable, name, ...restOfProductData } = productData;
            const productDataForSupabase = {
                ...restOfProductData,
                name: typeof name === 'string' ? { ar: name } : name, // Ensure name is i18n object
                is_available: isAvailable,
                images: finalImageUrls
            };
    
            if (isNewProduct) {
                // Insert new product
                const { data: newProdData, error: prodError } = await supabase.from('products').insert(productDataForSupabase).select().single();
                if (prodError) throw prodError;
    
                const newProductId = newProdData.id;
                const sizesToInsert = sizes.map(s => ({ product_id: newProductId, ...s }));
                const { error: sizeError } = await supabase.from('product_sizes').insert(sizesToInsert);
                if (sizeError) throw sizeError;
    
                const newProduct: Product = { id: newProductId, ...productData, sizes, images: finalImageUrls };
                setProducts(prev => [...prev, newProduct]);
                showNotification('تمت إضافة المنتج بنجاح.', 'success');
    
            } else { // Update existing product
                 const productId = (editingProduct as Product).id;
                 const { error: prodError } = await supabase.from('products').update(productDataForSupabase).eq('id', productId);
                 if (prodError) throw prodError;
    
                // Easiest way to update sizes is to delete all and re-insert
                const { error: deleteSizeError } = await supabase.from('product_sizes').delete().eq('product_id', productId);
                if (deleteSizeError) throw deleteSizeError;
    
                const sizesToInsert = sizes.map(s => ({ product_id: productId, ...s }));
                const { error: sizeError } = await supabase.from('product_sizes').insert(sizesToInsert);
                if (sizeError) throw sizeError;
    
                const updatedProduct: Product = { id: productId, ...productData, sizes, images: finalImageUrls };
                setProducts(prev => prev.map(p => p.id === productId ? updatedProduct : p));
                showNotification('تم تحديث المنتج بنجاح.', 'success');
            }
             setEditingProduct(null);
        } catch (error: any) {
            console.error("Error saving product:", error);
            showNotification(`فشل حفظ المنتج: ${error.message}`, 'error');
        }
    };


    const handleDeleteProduct = (productId: string) => {
        requestConfirmation(
            'هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع عن هذا الإجراء.',
            async () => {
                const { error } = await supabase.from('products').delete().eq('id', productId);
                if (error) {
                    showNotification(`فشل حذف المنتج: ${error.message}`, 'error');
                    console.error(error);
                } else {
                    setProducts(prev => prev.filter(p => p.id !== productId));
                    showNotification('تم حذف المنتج.', 'success');
                }
            },
            { title: 'تأكيد حذف المنتج', confirmText: 'نعم، قم بالحذف' }
        );
    };

    const handleSaveBranch = async (branch: Branch, imageFile: File | null) => {
        try {
            let finalImageUrl = branch.image;
    
            if (imageFile) {
                finalImageUrl = await uploadFileAndGetUrl(imageFile, 'site_assets', 'branches');
            }
    
            const { id, ...branchData } = branch;
            const dataToUpsert = {
                city: branchData.city,
                address: branchData.address,
                phone: branchData.phone,
                map_link: branchData.mapLink,
                image: finalImageUrl,
            };
    
            if (id && id !== '') { // Update
                const { data, error } = await supabase.from('branches').update(dataToUpsert).eq('id', id).select().single();
                if (error) throw error;
                const updatedBranch = { ...data, mapLink: data.map_link, image: data.image || '' };
                setBranches(prev => prev.map(b => b.id === id ? updatedBranch : b));
                showNotification('تم تحديث الفرع بنجاح.', 'success');
            } else { // Create
                const { data, error } = await supabase.from('branches').insert(dataToUpsert).select().single();
                if (error) throw error;
                const newBranch = { ...data, mapLink: data.map_link, image: data.image || '' };
                setBranches(prev => [...prev, newBranch]);
                showNotification('تمت إضافة الفرع بنجاح.', 'success');
            }
        } catch (error: any) {
            console.error("Error saving branch:", error);
            showNotification(`فشل حفظ الفرع: ${error.message}`, 'error');
        }
    };

    const handleDeleteBranch = async (branchId: string) => {
        const { error } = await supabase.from('branches').delete().eq('id', branchId);
        if (error) {
            showNotification(`فشل حذف الفرع: ${error.message}`, 'error');
            console.error(error);
        } else {
            setBranches(prev => prev.filter(b => b.id !== branchId));
            showNotification('تم حذف الفرع.', 'success');
        }
    };
    
    const saveSettings = async (updates: any) => {
        const { data, error } = await supabase.from('settings').update(updates).eq('id', 1).select().single();
        
        if (error) {
            console.error('Error updating settings:', error);
            const errorMessage = error.details || error.message || 'An unknown database error occurred.';
            throw new Error(errorMessage);
        }
        if (!data) {
            throw new Error('No data returned after update. This might indicate a permissions issue (RLS).');
        }
        return data;
    };

    const handleSaveAboutUs = async (newContent: AboutUsContent, mainImageFile: File | null) => {
        try {
            let finalContent = { ...newContent };
            if (mainImageFile) {
                const imageUrl = await uploadFileAndGetUrl(mainImageFile, 'site_assets', 'about-us');
                finalContent.mainImage = imageUrl;
            }
            const updatedSettings = await saveSettings({ about_us_content: finalContent });
            setAboutUsContent(updatedSettings.about_us_content || finalContent);
            showNotification('تم تحديث صفحة "من نحن" بنجاح.', 'success');
        } catch (error: any) {
            showNotification(`فشل حفظ الإعدادات: ${error.message}`, 'error');
        }
    };
    
    const handleSaveHeroImage = async (imagePreviewUrl: string, imageFile: File | null) => {
        try {
            let finalImageUrl = heroImage;
            if (imageFile) {
                finalImageUrl = await uploadFileAndGetUrl(imageFile, 'site_assets', 'homepage');
            } else {
                finalImageUrl = imagePreviewUrl; 
            }
            const updatedSettings = await saveSettings({ hero_image: finalImageUrl });
            setHeroImage(updatedSettings.hero_image || finalImageUrl);
            showNotification('تم تحديث صورة الواجهة الرئيسية.', 'success');
        } catch (error: any) {
            showNotification(`فشل حفظ الإعدادات: ${error.message}`, 'error');
        }
    };

    const handleSaveBrandConfig = async (
        partialConfig: Partial<BrandConfig>, 
        files: { logo?: File }
    ) => {
        try {
            const currentConfig = brandConfig;
            let updatedFields: Partial<BrandConfig> = { ...partialConfig };
    
            if (files.logo) {
                updatedFields.logoImage = await uploadFileAndGetUrl(files.logo, 'site_assets', 'brand');
            }
            
            const finalConfig = {
                ...currentConfig,
                ...updatedFields,
                socialLinks: {
                    ...currentConfig.socialLinks,
                    ...(partialConfig.socialLinks || {})
                }
            };
            
            const updatedSettings = await saveSettings({ brand_config: finalConfig });
            setBrandConfig(updatedSettings.brand_config || finalConfig);
            showNotification('تم تحديث الإعدادات بنجاح.', 'success');
        } catch (error: any) {
            showNotification(`فشل حفظ الإعدادات: ${error.message}`, 'error');
            throw error;
        }
    };
    
    const handleSaveLandingPageConfig = async (
        newConfig: LandingPageConfig,
        files: { logo?: File }
    ) => {
        try {
            let finalConfig = { ...newConfig };
            if (files.logo) {
                finalConfig.logoImage = await uploadFileAndGetUrl(files.logo, 'site_assets', 'landing-page');
            }
            const updatedSettings = await saveSettings({ landing_page_config: finalConfig });
            setLandingPageConfig(updatedSettings.landing_page_config || finalConfig);
            showNotification('تم تحديث إعدادات صفحة الهبوط بنجاح.', 'success');
        } catch (error: any) {
            showNotification(`فشل حفظ الإعدادات: ${error.message}`, 'error');
            throw error; // Re-throw for the component to handle saving state
        }
    };

    const handleSaveBotSettings = async (newConfig: ChatbotConfig, iconFile: File | null) => {
        try {
            let finalConfig = { ...newConfig };
            if (iconFile) {
                finalConfig.icon = await uploadFileAndGetUrl(iconFile, 'site_assets', 'chatbot');
            }
            const updatedSettings = await saveSettings({ chatbot_config: finalConfig });
            setChatbotConfig(updatedSettings.chatbot_config || finalConfig);
            showNotification('تم تحديث إعدادات المساعد الذكي بنجاح.', 'success');
        } catch (error: any) {
            showNotification(`فشل حفظ الإعدادات: ${error.message}`, 'error');
        }
    };

    const handleOrderStatusChange = async (orderId: string, newStatus: Order['status']) => {
        const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
        if (error) {
            showNotification(`فشل تحديث حالة الطلب: ${error.message}`, 'error');
            console.error(error);
        } else {
            setOrders(prevOrders => prevOrders.map(order => order.id === orderId ? { ...order, status: newStatus } : order));
            const orderToUpdate = orders.find(o => o.id === orderId);
            const displayId = orderToUpdate ? orderToUpdate.invoiceNumber : `#${orderId.slice(0,8)}`;
            showNotification(`تم تحديث حالة الطلب ${displayId} إلى "${getStatusArabic(newStatus)}".`, 'info');
            setSelectedOrder(prev => prev ? { ...prev, status: newStatus } : null);
        }
    };
    
    // --- NEW HANDLERS ---
    const handleMarkNotificationsAsRead = async () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        if (unreadNotifCount === 0) return;

        const unreadIds = adminNotifications.filter(n => !n.is_read).map(n => n.id);
        setUnreadNotifCount(0);
        setAdminNotifications(prev => prev.map(n => ({ ...n, is_read: true })));

        const { error } = await supabase.from('notifications').update({ is_read: true }).in('id', unreadIds);
        if (error) {
            console.error("Failed to mark notifications as read:", error);
            // Revert optimistic update on failure
            setUnreadNotifCount(unreadIds.length);
            setAdminNotifications(prev => prev.map(n => unreadIds.includes(n.id) ? { ...n, is_read: false } : n));
        }
    };
    
    const handleRefreshOrders = useCallback(async () => {
        try {
            const { data: ordersData, error: ordersError } = await supabase
                .from('orders')
                .select(`*, order_items(*)`)
                .order('created_at', { ascending: false });
            if(ordersError) throw ordersError;
            const formattedOrders = ordersData.map(formatOrderFromSupabase);
            setOrders(formattedOrders);
            return true; // Indicate success
        } catch (error: any) {
            console.error("Error refreshing orders:", error);
            showNotification(`فشل تحديث الطلبات: ${error.message}`, "error");
            return false; // Indicate failure
        }
    }, [showNotification]);
    // --- END NEW HANDLERS ---


    const handleGoToCart = () => {
        setSelectedProduct(null); // Close modal
        navigate('cart');
    };

    const handleShopMore = () => {
        setSelectedProduct(null); // Close modal
        navigate('perfumes');
    };


    const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
    const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

    const navigate = (page: Page) => {
        setCurrentPage(page);
        setIsMobileMenuOpen(false);
        window.scrollTo(0, 0);
    };
    
    if (!authChecked) {
        return null;
    }
    
    const renderPage = () => {
        if (!isLoggedIn && currentPage === 'admin') {
            return <AdminLogin onLoginSuccess={() => { setCurrentPage('admin'); showNotification('تم تسجيل الدخول بنجاح.', 'success'); }} />;
        }
        if (isLoggedIn && currentPage === 'admin') {
            return <AdminDashboard 
                navigate={navigate}
                handleLogout={handleLogout}
                brandConfig={brandConfig}
                adminNotifications={adminNotifications}
                unreadNotifCount={unreadNotifCount}
                handleMarkNotificationsAsRead={handleMarkNotificationsAsRead}
                orders={orders}
                products={products}
                branches={branches}
                aboutUsContent={aboutUsContent}
                heroImage={heroImage}
                chatbotConfig={chatbotConfig}
                landingPageConfig={landingPageConfig}
                editingProduct={editingProduct}
                setEditingProduct={setEditingProduct}
                handleSaveProduct={handleSaveProduct}
                handleDeleteProduct={handleDeleteProduct}
                selectedOrder={selectedOrder}
                setSelectedOrder={setSelectedOrder}
                handleOrderStatusChange={handleOrderStatusChange}
                setOrderToPrint={setOrderToPrint}
                handleRefreshOrders={handleRefreshOrders}
                handleSaveBranch={handleSaveBranch}
                handleDeleteBranch={handleDeleteBranch}
                requestConfirmation={requestConfirmation}
                handleSaveHeroImage={handleSaveHeroImage}
                handleSaveAboutUs={handleSaveAboutUs}
                handleSaveBrandConfig={handleSaveBrandConfig}
                handleSaveLandingPageConfig={handleSaveLandingPageConfig}
                handleSaveBotSettings={handleSaveBotSettings}
                showNotification={showNotification}
                adminPage={adminPage}
                setAdminPage={setAdminPage}
                settingsPage={settingsPage}
                setSettingsPage={setSettingsPage}
            />;
        }
        
        switch (currentPage) {
            case 'home':
                return <HomePage products={products} setSelectedProduct={setSelectedProduct} navigate={navigate} heroImage={heroImage} initialLoadComplete={initialLoadComplete} brandConfig={brandConfig}/>
            case 'perfumes':
                return <PerfumesPage products={products} setSelectedProduct={setSelectedProduct} initialLoadComplete={initialLoadComplete} brandConfig={brandConfig} navigate={navigate} />;
            case 'branches':
                return <BranchesPage branches={branches} initialLoadComplete={initialLoadComplete} brandConfig={brandConfig} navigate={navigate} />;
            case 'about':
                return <AboutUsPage aboutUsContent={aboutUsContent} initialLoadComplete={initialLoadComplete} brandConfig={brandConfig} navigate={navigate} />;
            case 'cart':
                return <CartPage cart={cart} handleUpdateQuantity={handleUpdateQuantity} handleRemoveFromCart={handleRemoveFromCart} cartTotal={cartTotal} navigate={navigate} brandConfig={brandConfig} />;
            case 'checkout':
                return <CheckoutPage cart={cart} cartTotal={cartTotal} handlePlaceOrder={handlePlaceOrder} navigate={navigate} isLoggedIn={isLoggedIn} showNotification={showNotification} setAdminPage={setAdminPage} setSettingsPage={setSettingsPage} brandConfig={brandConfig} products={products} />;
            case 'privacy':
                return <PrivacyPolicyPage brandConfig={brandConfig} navigate={navigate} />;
            case 'terms':
                return <TermsOfServicePage brandConfig={brandConfig} navigate={navigate} />;
            case 'contact':
                return <ContactUsPage brandConfig={brandConfig} navigate={navigate} />;
            default:
                return <HomePage products={products} setSelectedProduct={setSelectedProduct} navigate={navigate} heroImage={heroImage} initialLoadComplete={initialLoadComplete} brandConfig={brandConfig}/>;
        }
    };
    
    const showLoadingScreen = !appVisible;

    if (showLoadingScreen) {
        return <LandingPage isExiting={shouldExitLanding} config={landingPageConfig} fallbackLogo={brandConfig.logoImage || ''} />;
    }
    
    return (
        <>
            {orderToPrint && <InvoiceTemplate order={orderToPrint} brandConfig={brandConfig} />}
            {/* Audio element for notifications */}
            <audio ref={audioRef} src="data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU2LjQwLjEwMQAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAA//uQZAU/AAAGtAAAAANIAAAAQ3JlYXRlZCB3aXRoIExhdmYzLjQuMQAAAAAAAP/7gGQADpAAAAG8AAAATGF2YzU2LjYwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//sQxAAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/80AAMAddkY/0UAD/8..."/>
            {currentPage !== 'admin' && <Header 
                scrolled={scrolled}
                currentPage={currentPage}
                brandConfig={brandConfig}
                navigate={navigate}
                cartItemCount={cartItemCount}
                isCartOpen={isCartOpen}
                setIsCartOpen={setIsCartOpen}
                cart={cart}
                cartTotal={cartTotal}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveFromCart={handleRemoveFromCart}
                cartButtonRef={cartButtonRef}
                isMobileMenuOpen={isMobileMenuOpen}
                setIsMobileMenuOpen={setIsMobileMenuOpen}
            />}
            {renderPage()}
            {currentPage !== 'admin' && <Chatbot chatbotConfig={chatbotConfig} logoImage={brandConfig.logoImage} />}
            {selectedProduct && <ProductDetailModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={handleAddToCart} onGoToCart={handleGoToCart} onShopMore={handleShopMore} cartItemCount={cartItemCount} />}
            <NotificationContainer notifications={uiNotifications} onDismiss={(id) => setUiNotifications(prev => prev.filter(n => n.id !== id))} />
            <ConfirmationModal 
                isOpen={confirmation.isOpen}
                title={confirmation.title}
                message={confirmation.message}
                confirmText={confirmation.confirmText}
                onConfirm={confirmation.onConfirm}
                onCancel={() => setConfirmation({ isOpen: false, message: '', onConfirm: () => {} })}
            />
        </>
    );
};

export default App;
import React from 'react';
import { Order, BrandConfig } from '../../types';

interface InvoiceTemplateProps {
    order: Order;
    brandConfig: BrandConfig;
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

const InvoiceTemplate: React.FC<InvoiceTemplateProps> = ({ order, brandConfig }) => {
    const subtotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
        <div id="invoice-container" className="bg-white text-gray-800 font-sans p-10">
            <div className="max-w-4xl mx-auto" style={{ fontFamily: "'Tajawal', sans-serif" }}>
                {/* Header */}
                <header className="flex justify-between items-start pb-6 border-b-2 border-gray-200">
                    <div className="flex items-center gap-4">
                        {brandConfig.logoImage && <img src={brandConfig.logoImage} alt="Logo" className="w-20 h-20 object-contain" />}
                        <div>
                            <h1 className="text-3xl font-bold" style={{ color: '#c7a158' }}>KARAZE Perfume</h1>
                            <p className="text-gray-500 text-sm">عطر الفخامة</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <h2 className="text-4xl font-bold uppercase text-gray-700">فاتورة</h2>
                        <p className="text-gray-500 mt-2">رقم: {order.invoiceNumber}</p>
                        <p className="text-gray-500">التاريخ: {new Date(order.date).toLocaleDateString('ar-IQ')}</p>
                    </div>
                </header>

                {/* Customer Details */}
                <section className="my-8">
                    <h3 className="text-sm font-bold uppercase text-gray-500 mb-2">فاتورة إلى:</h3>
                    <div className="text-gray-700">
                        <p className="font-bold text-lg">{order.customerName}</p>
                        <p>{`${order.address.details}, ${order.address.state}`}</p>
                        <p>{order.address.country}</p>
                        <p dir="ltr" className="text-left">{order.phone}</p>
                    </div>
                </section>

                {/* Items Table */}
                <section>
                    <table className="w-full text-right">
                        <thead style={{ backgroundColor: '#f9fafb' }} className="border-b-2 border-gray-200">
                            <tr>
                                <th className="p-3 font-bold uppercase text-gray-600 text-sm">#</th>
                                <th className="p-3 font-bold uppercase text-gray-600 text-sm">المنتج</th>
                                <th className="p-3 font-bold uppercase text-gray-600 text-sm">الحجم</th>
                                <th className="p-3 font-bold uppercase text-gray-600 text-sm">الكمية</th>
                                <th className="p-3 font-bold uppercase text-gray-600 text-sm">سعر الوحدة</th>
                                <th className="p-3 font-bold uppercase text-gray-600 text-sm text-left">الإجمالي</th>
                            </tr>
                        </thead>
                        <tbody>
                            {order.items.map((item, index) => (
                                <tr key={item.id} className="border-b" style={{ borderColor: '#f3f4f6' }}>
                                    <td className="p-3 text-gray-600">{index + 1}</td>
                                    <td className="p-3 font-semibold">{geti18nValue(item.name)}</td>
                                    <td className="p-3 text-gray-600">{item.size}</td>
                                    <td className="p-3 text-gray-600">{item.quantity}</td>
                                    <td className="p-3 text-gray-600">{item.price.toLocaleString()} د.ع</td>
                                    <td className="p-3 font-semibold text-left">{(item.price * item.quantity).toLocaleString()} د.ع</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                {/* Totals Section */}
                <section className="mt-8 flex justify-end">
                    <div className="w-full max-w-xs text-right">
                        <div className="flex justify-between py-2 border-b border-gray-200">
                            <span className="text-gray-600">المجموع الفرعي:</span>
                            <span className="font-semibold">{subtotal.toLocaleString()} د.ع</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-gray-200">
                            <span className="text-gray-600">الشحن:</span>
                            <span className="font-semibold">متضمن</span>
                        </div>
                        <div className="flex justify-between items-center py-3 mt-2 text-xl font-bold" style={{ backgroundColor: '#fef9c3' }}>
                            <span className="px-2" style={{ color: '#713f12' }}>الإجمالي:</span>
                            <span className="px-2" style={{ color: '#713f12' }}>{order.total.toLocaleString()} د.ع</span>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="mt-12 text-center text-gray-500 text-sm border-t-2 border-gray-200 pt-6">
                    <p>شكراً لتعاملكم معنا!</p>
                    <p>إذا كانت لديك أي أسئلة حول هذه الفاتورة, يرجى التواصل معنا.</p>
                </footer>
            </div>
        </div>
    );
};

export default InvoiceTemplate;
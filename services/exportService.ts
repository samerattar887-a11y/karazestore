

import { Order } from '../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export const exportOrdersToPDF = (orders: Order[]) => {
  const doc = new jsPDF();
  
  doc.text('Order Report', 14, 16);
  
  const tableColumn = ["Invoice #", "Date", "Customer", "Phone", "Total", "Payment", "Status"];
  const tableRows: any[] = [];

  orders.forEach(order => {
    const orderData = [
      order.invoiceNumber,
      order.date,
      order.customerName,
      order.phone,
      `IQD ${order.total.toLocaleString()}`,
      order.paymentMethod,
      order.status,
    ];
    tableRows.push(orderData);
  });

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 20,
  });
  
  doc.save('orders.pdf');
};


export const exportOrdersToXLSX = (orders: Order[]) => {
  const worksheetData = orders.map(order => ({
    'رقم الفاتورة': order.invoiceNumber,
    'التاريخ': order.date,
    'اسم العميل': order.customerName,
    'العنوان': `${order.address.details}, ${order.address.state}, ${order.address.country}`,
    'رقم الهاتف': order.phone,
    'طريقة الدفع': order.paymentMethod,
    'الحالة': order.status,
    'المجموع': order.total,
    'المنتجات': order.items.map(item => `${item.name} (${item.size}) x${item.quantity}`).join(', '),
  }));

  const worksheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Orders');
  XLSX.writeFile(workbook, 'orders.xlsx');
};
import { useState } from 'react';
import { Printer, Receipt, X } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  type Order,
} from '../types';
import { formatJalaliDateTime, formatToman, toPersianDigits } from '../utils/format';

interface InvoiceModalProps {
  order: Order | null;
  onClose: () => void;
  onNewInvoice?: () => void;
}

export function InvoiceModal({ order, onClose, onNewInvoice }: InvoiceModalProps) {
  const [printMode, setPrintMode] = useState<'a4' | 'thermal'>('a4');

  if (!order) return null;

  const handlePrint = (mode: 'a4' | 'thermal') => {
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden my-6 flex flex-col max-h-[92vh] theme-surface"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar (hidden during print) */}
        <div className="no-print px-5 py-4 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-heading)]">
            <Receipt className="w-4 h-4" />
            <span>پیش‌نمایش فاکتور رسمی</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[var(--bg-surface)] rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setPrintMode('a4')}
                className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                  printMode === 'a4'
                    ? 'bg-[var(--bg-card)] text-[var(--text-heading)] font-semibold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                قالب A4
              </button>
              <button
                type="button"
                onClick={() => setPrintMode('thermal')}
                className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                  printMode === 'thermal'
                    ? 'bg-[var(--bg-card)] text-[var(--text-heading)] font-semibold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                فیش حرارتی
              </button>
            </div>

            <button
              type="button"
              onClick={() => handlePrint(printMode)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-xs font-medium hover:bg-[var(--brand-olive-hover)] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              چاپ / ذخیره PDF
            </button>

            {onNewInvoice && (
              <button
                type="button"
                onClick={onNewInvoice}
                className="px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] text-[var(--text-heading)] text-xs font-medium hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                فاکتور جدید
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Paper — ALWAYS white & dark ink even in Dark Mode */}
        <div className="p-6 sm:p-8 overflow-y-auto bg-[var(--bg-canvas)]/70">
          <article
            className={`print-invoice-root mx-auto bg-white text-[#292722] rounded-xl border border-[#E5DED2] shadow-sm transition-all ${
              printMode === 'thermal'
                ? 'thermal-mode max-w-[320px] p-4 text-xs'
                : 'a4-mode max-w-[700px] p-6 sm:p-8 text-sm'
            }`}
          >
            {/* Header */}
            <header className="text-center pb-5 border-b border-dashed border-[#CFC5B4]">
              <h1 className={`${printMode === 'thermal' ? 'text-lg' : 'text-2xl'} font-bold text-[#3D3027]`}>
                کافه {order.cafeSnapshot.cafeName || 'دورهمی'}
              </h1>
              <p className="text-xs text-[#6E655A] mt-1">فاکتور فروش رسمی</p>
              <div className="mt-3 text-[11px] text-[#5A5046] space-y-0.5">
                {order.cafeSnapshot.address && <p>{order.cafeSnapshot.address}</p>}
                {order.cafeSnapshot.phone && (
                  <p dir="ltr" className="tabular-nums-fa">
                    {order.cafeSnapshot.phone}
                  </p>
                )}
              </div>
            </header>

            {/* Metadata Grid */}
            <section
              className={`py-4 border-b border-dashed border-[#CFC5B4] grid gap-y-2 gap-x-4 text-xs ${
                printMode === 'thermal' ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              <div className="flex justify-between">
                <span className="text-[#6E655A]">شماره فاکتور:</span>
                <span className="font-semibold tabular-nums-fa" dir="ltr">
                  {toPersianDigits(order.invoiceNumber)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E655A]">تاریخ و ساعت:</span>
                <span className="tabular-nums-fa">{formatJalaliDateTime(order.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E655A]">نام مشتری:</span>
                <span className="font-medium">{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E655A]">نوع سفارش:</span>
                <span>
                  {ORDER_TYPE_LABELS[order.orderType]}
                  {order.orderType === 'dine_in' && order.tableNumber
                    ? ` · میز ${toPersianDigits(order.tableNumber)}`
                    : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E655A]">وضعیت سفارش:</span>
                <span className="font-medium">{ORDER_STATUS_LABELS[order.status]}</span>
              </div>
            </section>

            {/* Line Items Table */}
            <section className="py-4 border-b border-dashed border-[#CFC5B4]">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#EAE3D5] text-[11px] text-[#6E655A]">
                    <th className="py-2 font-medium">نام محصول</th>
                    <th className="py-2 font-medium text-center w-12">تعداد</th>
                    {printMode === 'a4' && (
                      <th className="py-2 font-medium text-left">قیمت واحد</th>
                    )}
                    <th className="py-2 font-medium text-left">مبلغ ردیف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F1E9]">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pl-2 align-top">
                        <div className="font-medium text-[#292722]">{item.productName}</div>
                        {(item.sizeLabel || item.addons.length > 0 || item.note) && (
                          <div className="text-[11px] text-[#6E655A] mt-0.5 space-y-0.5">
                            {item.sizeLabel && <div>اندازه: {item.sizeLabel}</div>}
                            {item.addons.length > 0 && (
                              <div>
                                افزودنی: {item.addons.map((a) => a.label).join('، ')}
                              </div>
                            )}
                            {item.note && <div>یادداشت: {item.note}</div>}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 text-center align-top tabular-nums-fa">
                        {toPersianDigits(item.quantity)}
                      </td>
                      {printMode === 'a4' && (
                        <td className="py-2.5 text-left align-top tabular-nums-fa whitespace-nowrap">
                          {formatToman(item.unitPrice, false)}
                        </td>
                      )}
                      <td className="py-2.5 text-left align-top font-medium tabular-nums-fa whitespace-nowrap">
                        {formatToman(item.rowTotal, false)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[10px] text-[#6E655A] mt-2 text-left">مبالغ به تومان</p>
            </section>

            {/* Totals Summary */}
            <section className="py-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6E655A]">جمع جزء محصولات</span>
                <span className="tabular-nums-fa">{formatToman(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-[#334536]">
                  <span>
                    تخفیف
                    {order.discountType === 'percent'
                      ? ` (${toPersianDigits(order.discountValue)}٪)`
                      : ''}
                  </span>
                  <span className="tabular-nums-fa">− {formatToman(order.discountAmount)}</span>
                </div>
              )}
              {order.taxEnabled && order.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#6E655A]">
                    مالیات ({toPersianDigits(order.taxPercent)}٪)
                  </span>
                  <span className="tabular-nums-fa">+ {formatToman(order.taxAmount)}</span>
                </div>
              )}
              {order.serviceChargeEnabled && order.serviceChargeAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#6E655A]">هزینه خدمات</span>
                  <span className="tabular-nums-fa">
                    + {formatToman(order.serviceChargeAmount)}
                  </span>
                </div>
              )}

              <div className="pt-3 mt-2 border-t-2 border-[#3D3027] flex justify-between items-center text-base font-bold text-[#3D3027]">
                <span>مبلغ قابل پرداخت</span>
                <span className="tabular-nums-fa">{formatToman(order.totalAmount)}</span>
              </div>
            </section>

            {order.notes && (
              <section className="py-3 border-t border-dashed border-[#CFC5B4] text-xs">
                <span className="font-semibold text-[#3D3027]">توضیحات سفارش: </span>
                <span className="text-[#5A5046]">{order.notes}</span>
              </section>
            )}

            <footer className="pt-4 mt-2 border-t border-dashed border-[#CFC5B4] text-center text-[11px] text-[#6E655A]">
              <p>{order.cafeSnapshot.invoiceFooterNote}</p>
              <p className="mt-1">{order.cafeSnapshot.workingHours}</p>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}

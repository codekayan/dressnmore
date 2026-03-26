import type { TSalesInvoice } from "@/api/v2/sales/sales.types";

const HEADER_BG = "#5170ff";
const HEADER_DARK = "#3f5ae0";

function formatDate(s: string): string {
  if (!s) return "-";
  try {
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  } catch {
    return s;
  }
}

function formatMoney(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

type Props = {
  invoice: TSalesInvoice;
  logoUrl?: string;
};

export function SalesInvoicePrint({ invoice, logoUrl = "/dressnmore-logo.jpg" }: Props) {
  const invoiceDate = invoice.created_at
    ? formatDate(invoice.created_at)
    : formatDate(new Date().toISOString());
  const printDate = formatDate(new Date().toISOString());
  const printTime = new Date().toLocaleTimeString("en", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const items = invoice.items ?? [];

  return (
    <article
      dir="rtl"
      lang="ar"
      className="invoice-print-root w-full max-w-[148mm] min-h-[198mm] flex flex-col bg-white text-gray-800 text-[10px] leading-snug"
      style={{ fontFamily: "'Segoe UI', 'Cairo', Arial, sans-serif" }}
      itemScope
      itemType="https://schema.org/Invoice"
    >
      <meta itemProp="name" content={`فاتورة بيع - ${invoice.invoice_number}`} />
      <meta itemProp="dateCreated" content={invoice.created_at} />

      <div
        className="invoice-print-top-date w-full px-2 pb-0.5 text-left text-[8px] text-gray-600"
        dir="ltr"
      >
        تاريخ الطباعة: {printDate} - {printTime}
      </div>

      <header
        className="invoice-print-header w-full py-1.5 mb-1 text-white rounded-b shadow-sm"
        style={{ backgroundColor: HEADER_BG }}
        role="banner"
      >
        <div className="invoice-print-header-inner flex items-center justify-between gap-2 w-full px-2 min-h-8">
          <div className="invoice-print-header-right text-right shrink-0 space-y-0.5 text-[9px]">
            <div className="flex items-baseline justify-end gap-1 flex-wrap">
              <span className="invoice-header-label font-medium text-white/95">
                رقم الفاتورة:{" "}
              </span>
              <span
                className="invoice-header-label font-bold text-white"
                itemProp="identifier"
                style={{
                  fontVariantNumeric: "tabular-nums",
                  fontFamily: "'Segoe UI', Arial, sans-serif",
                }}
              >
                {invoice.invoice_number}
              </span>
            </div>
            <div className="invoice-header-line text-[8px] font-normal text-white/95">
              العميل: <span className="font-semibold">{invoice.client_name}</span>
            </div>
            <div className="invoice-header-line text-[8px] font-normal text-white/95">
              التاريخ: <span className="font-semibold">{invoiceDate}</span>
            </div>
            {invoice.employee_name && (
              <div className="invoice-header-line text-[8px] font-normal text-white/95">
                الموظف: <span className="font-semibold">{invoice.employee_name}</span>
              </div>
            )}
          </div>
          <div className="invoice-print-header-logo shrink-0 w-10 h-10 flex items-center justify-center rounded-full overflow-hidden bg-white shadow-md ring-2 ring-white/80">
            <img
              src={logoUrl}
              alt="شعار الشركة"
              className="invoice-logo-img w-full h-full object-cover"
              itemProp="image"
            />
          </div>
        </div>
      </header>

      <main className="invoice-print-content flex-1 flex flex-col w-full px-2 pb-1 min-h-0 overflow-hidden">
        <section className="invoice-print-section mb-1">
          <h2 className="invoice-print-section-title text-[9px] font-bold text-gray-600 uppercase tracking-wider mb-0.5 pb-0.5 border-b border-gray-200">
            تفاصيل المنتجات
          </h2>
          <table
            className="invoice-print-table invoice-print-table-items w-full border-collapse overflow-hidden rounded border border-gray-200"
            style={{ tableLayout: "fixed" }}
          >
            <colgroup>
              <col style={{ width: "8%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "24%" }} />
            </colgroup>
            <thead>
              <tr className="invoice-print-thead-row" style={{ backgroundColor: HEADER_DARK }}>
                <th
                  scope="col"
                  className="invoice-print-th py-1 px-1 text-center font-bold text-white text-[8px]"
                >
                  الرقم
                </th>
                <th
                  scope="col"
                  className="invoice-print-th py-1 px-1 text-center font-bold text-white text-[8px]"
                >
                  كود المنتج
                </th>
                <th
                  scope="col"
                  className="invoice-print-th py-1 px-1 text-center font-bold text-white text-[8px]"
                >
                  الكمية
                </th>
                <th
                  scope="col"
                  className="invoice-print-th py-1 px-1 text-center font-bold text-white text-[8px]"
                >
                  سعر الوحدة
                </th>
                <th
                  scope="col"
                  className="invoice-print-th py-1 px-1 text-center font-bold text-white text-[8px]"
                >
                  الخصم
                </th>
                <th
                  scope="col"
                  className="invoice-print-th py-1 px-1 text-center font-bold text-white text-[8px]"
                >
                  الإجمالي
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length > 0 ? (
                items.map((item, index) => (
                  <tr
                    key={item.id}
                    className={
                      index % 2 === 0 ? "invoice-print-row-even bg-gray-50/50" : "bg-white"
                    }
                    itemScope
                    itemType="https://schema.org/Product"
                  >
                    <td
                      className="invoice-print-td invoice-print-td-center border-b border-gray-100 py-1 px-1 text-center text-[9px] font-medium"
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontFamily: "'Segoe UI', Arial, sans-serif",
                      }}
                    >
                      {index + 1}
                    </td>
                    <td className="invoice-print-td invoice-print-td-center border-b border-gray-100 py-1 px-1 text-center text-[9px] font-normal font-mono">
                      {item.product_code || "-"}
                    </td>
                    <td
                      className="invoice-print-td invoice-print-td-center border-b border-gray-100 py-1 px-1 text-center text-[9px] font-normal"
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontFamily: "'Segoe UI', Arial, sans-serif",
                      }}
                    >
                      {item.quantity}
                    </td>
                    <td
                      className="invoice-print-td invoice-print-td-center border-b border-gray-100 py-1 px-1 text-center text-[9px] font-semibold"
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontFamily: "'Segoe UI', Arial, sans-serif",
                      }}
                    >
                      {formatMoney(item.unit_price)}
                    </td>
                    <td
                      className="invoice-print-td invoice-print-td-center border-b border-gray-100 py-1 px-1 text-center text-[9px] font-semibold"
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontFamily: "'Segoe UI', Arial, sans-serif",
                      }}
                    >
                      {formatMoney(item.discount ?? 0)}
                    </td>
                    <td
                      className="invoice-print-td invoice-print-td-center border-b border-gray-100 py-1 px-1 text-center text-[9px] font-semibold"
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontFamily: "'Segoe UI', Arial, sans-serif",
                      }}
                    >
                      {formatMoney(item.total)} ج.م
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="invoice-print-td invoice-print-td-center py-2 px-2 text-center text-gray-500 text-[9px] font-normal"
                  >
                    لا توجد عناصر
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="invoice-print-section mb-1">
          <h2 className="invoice-print-section-title text-[9px] font-bold text-gray-600 uppercase tracking-wider mb-0.5 pb-0.5 border-b border-gray-200">
            ملخص الفاتورة
          </h2>
          <table className="invoice-print-table w-full border-collapse overflow-hidden rounded border border-gray-200">
            <tbody>
              <tr className="bg-gray-50/80">
                <th
                  scope="row"
                  className="invoice-print-td border-b border-gray-100 py-1 px-2 text-gray-700 font-semibold text-[9px] text-right"
                  style={{ width: "40%" }}
                >
                  الإجمالي
                </th>
                <td
                  className="invoice-print-td border-b border-gray-100 py-1 px-2 text-gray-900 font-semibold text-[9px]"
                  style={{
                    fontVariantNumeric: "tabular-nums",
                    fontFamily: "'Segoe UI', Arial, sans-serif",
                  }}
                >
                  {formatMoney(invoice.total_amount)} ج.م
                </td>
              </tr>
              <tr className="bg-white">
                <th
                  scope="row"
                  className="invoice-print-td border-b border-gray-100 py-1 px-2 text-gray-700 font-semibold text-[9px] text-right"
                  style={{ width: "40%" }}
                >
                  المدفوع
                </th>
                <td
                  className="invoice-print-td border-b border-gray-100 py-1 px-2 text-emerald-700 font-semibold text-[9px]"
                  style={{
                    fontVariantNumeric: "tabular-nums",
                    fontFamily: "'Segoe UI', Arial, sans-serif",
                  }}
                >
                  {formatMoney(invoice.total_paid)} ج.م
                </td>
              </tr>
              <tr className="bg-gray-50/80">
                <th
                  scope="row"
                  className="invoice-print-td border-b border-gray-100 py-1 px-2 text-gray-700 font-semibold text-[9px] text-right"
                  style={{ width: "40%" }}
                >
                  المتبقي
                </th>
                <td
                  className="invoice-print-td border-b border-gray-100 py-1 px-2 text-amber-700 font-semibold text-[9px]"
                  style={{
                    fontVariantNumeric: "tabular-nums",
                    fontFamily: "'Segoe UI', Arial, sans-serif",
                  }}
                >
                  {formatMoney(invoice.total_remaining)} ج.م
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="invoice-print-signature mt-auto pt-2">
          <div className="invoice-print-signature-box text-right space-y-1 text-[9px] text-gray-700">
            <span className="font-semibold">توقيع العميل</span>
            <div className="invoice-print-signature-line h-6 border-b border-gray-400 w-24 ms-auto" />
          </div>
        </section>
      </main>

      <footer
        className="invoice-print-footer w-full py-1 px-2 text-center text-white rounded-t text-[8px] font-semibold shrink-0"
        style={{ backgroundColor: HEADER_BG }}
      >
        فاتورة بيع — {invoice.invoice_number}
      </footer>
    </article>
  );
}

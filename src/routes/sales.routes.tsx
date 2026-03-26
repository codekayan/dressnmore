import { Navigate, Outlet, Route } from "react-router";
import SalesInvoicesList from "@/pages/sales/SalesInvoicesList";
import SalesChooseClient from "@/pages/sales/SalesChooseClient";
import SalesChooseProducts from "@/pages/sales/SalesChooseProducts";
import SalesCreateInvoice from "@/pages/sales/SalesCreateInvoice";
import SalesInvoiceDetails from "@/pages/sales/SalesInvoiceDetails";
import SalesReports from "@/pages/sales/SalesReports";
import EditSalesInvoice from "@/pages/sales/EditSalesInvoice";

export const salesRoutes = () => (
    <Route path="sales" element={<Outlet />}>
    <Route index element={<Navigate to="/sales/invoices" replace />} />
    <Route path="choose-client" element={<SalesChooseClient />} />
    <Route path="choose-products" element={<SalesChooseProducts />} />
    <Route path="create-invoice" element={<SalesCreateInvoice />} />
    <Route path="invoices" element={<SalesInvoicesList />} />
    <Route path="invoices/:id" element={<SalesInvoiceDetails />} />
    <Route path="invoices/:id/edit" element={<EditSalesInvoice />} />
    <Route path="invoices/:id/payment" element={<SalesInvoiceDetails />} />
    <Route path="reports" element={<SalesReports />} />
    <Route path="reports/daily" element={<SalesReports />} />
    <Route path="reports/products" element={<SalesReports />} />
    <Route path="reports/by-employee" element={<SalesReports />} />
  </Route>
);

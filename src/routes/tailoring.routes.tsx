import { Navigate, Outlet, Route } from "react-router";
import TailoringInvoicesList from "@/pages/tailoring/TailoringInvoicesList";
import TailoringOrdersList from "@/pages/tailoring/TailoringOrdersList";
import TailoringOrderDetails from "@/pages/tailoring/TailoringOrderDetails";
import TailoringInvoiceDetails from "@/pages/tailoring/TailoringInvoiceDetails";
import TailoringChooseClient from "@/pages/tailoring/TailoringChooseClient";
import TailoringReports from "@/pages/tailoring/TailoringReports";
import EditTailoringMeasurements from "@/pages/tailoring/EditTailoringMeasurements";

export const tailoringRoutes = () => (
  <Route path="tailoring" element={<Outlet />}>
    <Route index element={<Navigate to="/tailoring/invoices" replace />} />
    <Route path="choose-client" element={<TailoringChooseClient />} />
    <Route path="piece-details" element={<Navigate to="/tailoring/choose-client" replace />} />
    <Route path="create-invoice" element={<Navigate to="/tailoring/choose-client" replace />} />
    <Route path="invoices" element={<TailoringInvoicesList />} />
    <Route path="invoices/:id" element={<TailoringInvoiceDetails />} />
    <Route path="invoices/:id/edit" element={<TailoringInvoiceDetails />} />
    <Route
      path="invoices/:id/print"
      element={<Navigate to="/tailoring/invoices" replace />}
    />
    <Route path="orders" element={<TailoringOrdersList />} />
    <Route path="orders/:id" element={<TailoringOrderDetails />} />
    <Route
      path="orders/:id/change-status"
      element={<TailoringOrderDetails />}
    />
    <Route
      path="orders/:id/edit-measurements"
      element={<EditTailoringMeasurements />}
    />
    <Route path="reports" element={<TailoringReports />} />
  </Route>
);

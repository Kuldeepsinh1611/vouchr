import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import BusinessSetup from "./pages/BusinessSetup";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/customers/Customers";
import Invoices from "./pages/invoices/Invoices";

import ProtectedRoute from "./components/ProtectedRoute";
import BusinessSetupGuard from "./components/BusinessSetupGuard";
import DashboardLayout from "./layouts/DashboardLayout";
import Products from "./pages/products/Products";
import CreateInvoice from "./pages/invoices/CreateInvoice";
import InvoiceDetail from "./pages/invoices/InvoiceDetail";
import Settings from "./pages/Settings";
import PayPalCallback from "./pages/PayPalCallback";
import PayInvoice from "./pages/PayInvoice";
import { ToastProvider } from "./components/ToastContext";

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/pay/:token" element={<PayInvoice />} />

          {/* Business Setup */}
          <Route
            path="/business-setup"
            element={
              <ProtectedRoute>
                <BusinessSetup />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings/paypal/callback"
            element={
              <ProtectedRoute>
                <PayPalCallback />
              </ProtectedRoute>
            }
          />

          {/* Application */}
          <Route
            element={
              <ProtectedRoute>
                <BusinessSetupGuard>
                  <DashboardLayout />
                </BusinessSetupGuard>
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/products" element={<Products />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/invoices/create" element={<CreateInvoice />} />
            <Route path="/invoices/:id/edit" element={<CreateInvoice />} />
            <Route path="/invoices/:id" element={<InvoiceDetail />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
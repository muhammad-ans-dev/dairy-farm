/**
 * App.jsx — Main application router
 *   1. Public pages (Home, About, Contact)
 *   2. Customer auth pages (/shop, /favorites, /orders, /profile)
 *   3. Admin panel (/admin/*) — completely isolated with separate auth
 */
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';

// Layouts
import PublicLayout from './components/layout/PublicLayout';
import AdminLayout from './components/layout/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminProtectedRoute from './components/AdminProtectedRoute';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Lazy Loaded Pages
// Public Pages
const Home = lazy(() => import('./pages/public/Home'));
const About = lazy(() => import('./pages/public/About'));
const Contact = lazy(() => import('./pages/public/Contact'));
const CookiePolicy = lazy(() => import('./pages/public/CookiePolicy'));
const PublicProductDetail = lazy(() => import('./pages/public/PublicProductDetail'));
const PublicCart = lazy(() => import('./pages/public/PublicCart'));
const Favorites = lazy(() => import('./pages/public/Favorites'));
const PublicHelp = lazy(() => import('./pages/public/PublicHelp'));
const PublicShop = lazy(() => import('./pages/public/PublicShop'));

// Auth Pages
const Login = lazy(() => import('./pages/auth/Login'));
const Signup = lazy(() => import('./pages/auth/Signup'));
const AdminLogin = lazy(() => import('./pages/auth/AdminLogin'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const VerifyOtp = lazy(() => import('./pages/auth/VerifyOtp'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const ChangePassword = lazy(() => import('./pages/auth/ChangePassword'));

// Admin Dashboards
const OwnerDashboard = lazy(() => import('./pages/dashboards/OwnerDashboard'));
const ManagerDashboard = lazy(() => import('./pages/dashboards/ManagerDashboard'));

// Animals
const AnimalList = lazy(() => import('./pages/animals/AnimalList'));
const AddAnimal = lazy(() => import('./pages/animals/AddAnimal'));
const EditAnimal = lazy(() => import('./pages/animals/EditAnimal'));
const AnimalProfile = lazy(() => import('./pages/animals/AnimalProfile'));
const MilkProductionEntry = lazy(() => import('./pages/animals/MilkProductionEntry'));
const HealthRecordList = lazy(() => import('./pages/animals/HealthRecordList'));
const AddHealthRecord = lazy(() => import('./pages/animals/AddHealthRecord'));
const EditHealthRecord = lazy(() => import('./pages/animals/EditHealthRecord'));
const VaccinationList = lazy(() => import('./pages/animals/VaccinationList'));
const AddVaccination = lazy(() => import('./pages/animals/AddVaccination'));
const EditVaccination = lazy(() => import('./pages/animals/EditVaccination'));

// Inventory
const InventoryList = lazy(() => import('./pages/inventory/InventoryList'));
const AddInventory = lazy(() => import('./pages/inventory/AddInventory'));
const EditInventory = lazy(() => import('./pages/inventory/EditInventory'));
const StockIn = lazy(() => import('./pages/inventory/StockIn'));
const StockOut = lazy(() => import('./pages/inventory/StockOut'));
const InventoryMovements = lazy(() => import('./pages/inventory/InventoryMovements'));

// Sales
const PurchaseAnimal = lazy(() => import('./pages/sales/PurchaseAnimal'));
const SellAnimal = lazy(() => import('./pages/sales/SellAnimal'));
const TransactionHistory = lazy(() => import('./pages/sales/TransactionHistory'));

// Expenses
const ExpenseList = lazy(() => import('./pages/expenses/ExpenseList'));
const AddExpense = lazy(() => import('./pages/expenses/AddExpense'));
const EditExpense = lazy(() => import('./pages/expenses/EditExpense'));
const ExpenseReports = lazy(() => import('./pages/expenses/ExpenseReports'));

// Orders
const PlaceOrder = lazy(() => import('./pages/orders/PlaceOrder'));
const OrderHistory = lazy(() => import('./pages/orders/OrderHistory'));
const OrderDetail = lazy(() => import('./pages/orders/OrderDetail'));
const Reviews = lazy(() => import('./pages/orders/Reviews'));
const PaymentList = lazy(() => import('./pages/payments/PaymentList'));

// Users
const UserList = lazy(() => import('./pages/users/UserList'));
const AddUser = lazy(() => import('./pages/users/AddUser'));
const EditUser = lazy(() => import('./pages/users/EditUser'));

// Vendors
const VendorList = lazy(() => import('./pages/vendors/VendorList'));
const AddVendor = lazy(() => import('./pages/vendors/AddVendor'));
const EditVendor = lazy(() => import('./pages/vendors/EditVendor'));
const VendorProfile = lazy(() => import('./pages/vendors/VendorProfile'));

// Reports
const SalesReports = lazy(() => import('./pages/reports/SalesReports'));
const ProfitLossReports = lazy(() => import('./pages/reports/ProfitLossReports'));
const MilkProductionReports = lazy(() => import('./pages/reports/MilkProductionReports'));
const FinancialReports = lazy(() => import('./pages/reports/FinancialReports'));
const VendorReports = lazy(() => import('./pages/reports/VendorReports'));
const InventoryReports = lazy(() => import('./pages/reports/InventoryReports'));
const OrderReports = lazy(() => import('./pages/reports/OrderReports'));
const PaymentReports = lazy(() => import('./pages/reports/PaymentReports'));
const DeliveryReports = lazy(() => import('./pages/reports/DeliveryReports'));
const BranchReports = lazy(() => import('./pages/reports/BranchReports'));
const SalaryReports = lazy(() => import('./pages/reports/SalaryReports'));
const AttendanceReports = lazy(() => import('./pages/reports/AttendanceReports'));
const EmployeeReports = lazy(() => import('./pages/reports/EmployeeReports'));

// Products — Owner & Manager
const ProductList = lazy(() => import('./pages/products/ProductList'));
const AddProduct = lazy(() => import('./pages/products/AddProduct'));
const EditProduct = lazy(() => import('./pages/products/EditProduct'));

// Deliveries
const DeliveryList = lazy(() => import('./pages/deliveries/DeliveryList'));
const AddDelivery = lazy(() => import('./pages/deliveries/AddDelivery'));
const EditDelivery = lazy(() => import('./pages/deliveries/EditDelivery'));

// Branches
const BranchList = lazy(() => import('./pages/branches/BranchList'));
const AddBranch = lazy(() => import('./pages/branches/AddBranch'));
const EditBranch = lazy(() => import('./pages/branches/EditBranch'));

// Attendance
const AttendanceList = lazy(() => import('./pages/attendance/AttendanceList'));
const AddAttendance = lazy(() => import('./pages/attendance/AddAttendance'));
const EditAttendance = lazy(() => import('./pages/attendance/EditAttendance'));

// Employees
const EmployeeList = lazy(() => import('./pages/employees/EmployeeList'));
const AddEmployee = lazy(() => import('./pages/employees/AddEmployee'));
const EditEmployee = lazy(() => import('./pages/employees/EditEmployee'));
const EmployeeProfile = lazy(() => import('./pages/employees/EmployeeProfile'));

// Salary
const SalaryList = lazy(() => import('./pages/salary/SalaryList'));
const AddSalary = lazy(() => import('./pages/salary/AddSalary'));
const EditSalary = lazy(() => import('./pages/salary/EditSalary'));

// Profile
const CustomerProfile = lazy(() => import('./pages/profile/CustomerProfile'));

// Admin — Contact Messages
const ContactMessages = lazy(() => import('./pages/admin/ContactMessages'));
const WebsiteContent = lazy(() => import('./pages/admin/WebsiteContent'));

// Support
const HelpCenter = lazy(() => import('./pages/support/HelpCenter'));

/**
 * AdminDashboardRouter — Renders the correct dashboard based on admin role
 */
const AdminDashboardRouter = () => {
  const { adminUser } = useAuth();
  switch (adminUser?.role) {
    case 'owner': return <OwnerDashboard />;
    case 'manager': return <ManagerDashboard />;
    default: return <OwnerDashboard />;
  }
};

const App = () => {
  return (
    <Suspense fallback={<LoadingSpinner fullPage />}>
      <Routes>
        {/* ─── Public Pages with PublicNavbar + Footer ─── */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cookies" element={<CookiePolicy />} />
          <Route path="/shop" element={<PublicShop />} />
          <Route path="/shop/cart" element={<PublicCart />} />
          <Route path="/shop/:id" element={<PublicProductDetail />} />
          <Route path="/help" element={<PublicHelp />} />
          <Route path="/support" element={<PublicHelp />} />

          {/* ─── Protected Customer Pages (inside PublicLayout) ─── */}
          <Route element={<ProtectedRoute />}>
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/checkout" element={<PlaceOrder />} />
            <Route path="/orders/history" element={<OrderHistory />} />
            <Route path="/orders/history/:id" element={<OrderDetail />} />
            <Route path="/orders/reviews" element={<Reviews />} />
            <Route path="/profile" element={<CustomerProfile />} />
            <Route path="/change-password" element={<ChangePassword />} />
            <Route path="/support/help" element={<HelpCenter />} />
          </Route>
        </Route>

        {/* Auth routes (standalone, no navbar/footer) */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* ═══════════════════════════════════════════════════════════
             ADMIN PANEL — Completely isolated, separate auth session
             All routes under /admin/* with AdminProtectedRoute
           ═══════════════════════════════════════════════════════════ */}
        <Route
          element={
            <AdminProtectedRoute>
              <AdminLayout />
            </AdminProtectedRoute>
          }
        >
          {/* Admin Dashboard — role-based */}
          <Route path="/admin/dashboard" element={<AdminDashboardRouter />} />

          {/* Animals — Owner & Manager */}
          <Route path="/admin/animals" element={<AnimalList />} />
          <Route path="/admin/animals/add" element={<AddAnimal />} />
          <Route path="/admin/animals/edit/:id" element={<EditAnimal />} />
          <Route path="/admin/animals/:id" element={<AnimalProfile />} />
          <Route path="/admin/animals/milk-production" element={<MilkProductionEntry />} />
          <Route path="/admin/animals/health-records" element={<HealthRecordList />} />
          <Route path="/admin/animals/health-records/add" element={<AddHealthRecord />} />
          <Route path="/admin/animals/health-records/edit/:id" element={<EditHealthRecord />} />
          <Route path="/admin/animals/vaccinations" element={<VaccinationList />} />
          <Route path="/admin/animals/vaccinations/add" element={<AddVaccination />} />
          <Route path="/admin/animals/vaccinations/edit/:id" element={<EditVaccination />} />

          {/* Inventory — Owner & Manager */}
          <Route path="/admin/inventory" element={<InventoryList />} />
          <Route path="/admin/inventory/add" element={<AddInventory />} />
          <Route path="/admin/inventory/stock-in" element={<StockIn />} />
          <Route path="/admin/inventory/stock-out" element={<StockOut />} />
          <Route path="/admin/inventory/history" element={<InventoryMovements />} />
          <Route path="/admin/inventory/edit/:id" element={<EditInventory />} />

          {/* Sales — Owner & Manager */}
          <Route path="/admin/sales/purchase" element={<PurchaseAnimal />} />
          <Route path="/admin/sales/sell" element={<SellAnimal />} />
          <Route path="/admin/sales/transactions" element={<TransactionHistory />} />

          {/* Expenses — Owner & Manager */}
          <Route path="/admin/expenses" element={<ExpenseList />} />
          <Route path="/admin/expenses/add" element={<AddExpense />} />
          <Route path="/admin/expenses/edit/:id" element={<EditExpense />} />
          <Route path="/admin/expenses/reports" element={<ExpenseReports />} />

          {/* Orders Management — Owner & Manager (view-only, no cart) */}
          <Route path="/admin/orders/history" element={<OrderHistory />} />
          <Route path="/admin/orders/history/:id" element={<OrderDetail />} />
          <Route path="/admin/orders/reviews" element={<Reviews />} />
          <Route path="/admin/payments" element={<PaymentList />} />

          {/* Users — Owner (manager can view list) */}
          <Route path="/admin/users" element={<UserList />} />
          <Route path="/admin/users/add" element={<AddUser />} />
          <Route path="/admin/users/edit/:id" element={<EditUser />} />

          {/* Vendors — Owner & Manager */}
          <Route path="/admin/vendors" element={<VendorList />} />
          <Route path="/admin/vendors/add" element={<AddVendor />} />
          <Route path="/admin/vendors/edit/:id" element={<EditVendor />} />
          <Route path="/admin/vendors/:id" element={<VendorProfile />} />

          {/* Reports — Owner & Manager */}
          <Route path="/admin/reports/sales" element={<SalesReports />} />
          <Route path="/admin/reports/expenses" element={<ExpenseReports />} />
          <Route path="/admin/reports/vendors" element={<VendorReports />} />
          <Route path="/admin/reports/inventory" element={<InventoryReports />} />
          <Route path="/admin/reports/orders" element={<OrderReports />} />
          <Route path="/admin/reports/payments" element={<PaymentReports />} />
          <Route path="/admin/reports/deliveries" element={<DeliveryReports />} />
          <Route path="/admin/reports/profit-loss" element={<ProfitLossReports />} />
          <Route path="/admin/reports/milk-production" element={<MilkProductionReports />} />
          <Route path="/admin/reports/financial" element={<FinancialReports />} />
          <Route path="/admin/reports/branches" element={<BranchReports />} />
          <Route path="/admin/reports/salary" element={<SalaryReports />} />
          <Route path="/admin/reports/attendance" element={<AttendanceReports />} />
          <Route path="/admin/reports/employees" element={<EmployeeReports />} />

          {/* Products — Owner & Manager */}
          <Route path="/admin/products" element={<ProductList />} />
          <Route path="/admin/products/add" element={<AddProduct />} />
          <Route path="/admin/products/edit/:id" element={<EditProduct />} />

          {/* Deliveries — Owner & Manager */}
          <Route path="/admin/deliveries" element={<DeliveryList />} />
          <Route path="/admin/deliveries/add" element={<AddDelivery />} />
          <Route path="/admin/deliveries/edit/:id" element={<EditDelivery />} />

          {/* Branches — Owner */}
          <Route path="/admin/branches" element={<BranchList />} />
          <Route path="/admin/branches/add" element={<AddBranch />} />
          <Route path="/admin/branches/edit/:id" element={<EditBranch />} />

          {/* Attendance — Owner & Manager */}
          <Route path="/admin/attendance" element={<AttendanceList />} />
          <Route path="/admin/attendance/add" element={<AddAttendance />} />
          <Route path="/admin/attendance/edit/:id" element={<EditAttendance />} />

          {/* Employees — Owner & Manager */}
          <Route path="/admin/employees" element={<EmployeeList />} />
          <Route path="/admin/employees/add" element={<AddEmployee />} />
          <Route path="/admin/employees/edit/:id" element={<EditEmployee />} />
          <Route path="/admin/employees/:id" element={<EmployeeProfile />} />

          {/* Salary — Owner & Manager */}
          <Route path="/admin/salary" element={<SalaryList />} />
          <Route path="/admin/salary/add" element={<AddSalary />} />
          <Route path="/admin/salary/edit/:id" element={<EditSalary />} />

          {/* Inquiries — Owner & Manager */}
          <Route path="/admin/inquiries" element={<ContactMessages />} />

          {/* Website Content — Owner */}
          <Route path="/admin/website-content" element={<WebsiteContent />} />

          {/* Change Password — All admin roles */}
          <Route path="/admin/change-password" element={<ChangePassword />} />
        </Route>

        {/* Catch all — redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default App;

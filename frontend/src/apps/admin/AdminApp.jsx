import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import AdminProtectedRoute from '../../components/AdminProtectedRoute';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';

const AdminLogin = lazy(() => import('../../pages/auth/AdminLogin'));
const ChangePassword = lazy(() => import('../../pages/auth/ChangePassword'));

const OwnerDashboard = lazy(() => import('../../pages/dashboards/OwnerDashboard'));
const ManagerDashboard = lazy(() => import('../../pages/dashboards/ManagerDashboard'));

const AnimalList = lazy(() => import('../../pages/animals/AnimalList'));
const AddAnimal = lazy(() => import('../../pages/animals/AddAnimal'));
const EditAnimal = lazy(() => import('../../pages/animals/EditAnimal'));
const AnimalProfile = lazy(() => import('../../pages/animals/AnimalProfile'));
const MilkProductionEntry = lazy(() => import('../../pages/animals/MilkProductionEntry'));
const HealthRecordList = lazy(() => import('../../pages/animals/HealthRecordList'));
const AddHealthRecord = lazy(() => import('../../pages/animals/AddHealthRecord'));
const EditHealthRecord = lazy(() => import('../../pages/animals/EditHealthRecord'));
const VaccinationList = lazy(() => import('../../pages/animals/VaccinationList'));
const AddVaccination = lazy(() => import('../../pages/animals/AddVaccination'));
const EditVaccination = lazy(() => import('../../pages/animals/EditVaccination'));

const InventoryList = lazy(() => import('../../pages/inventory/InventoryList'));
const AddInventory = lazy(() => import('../../pages/inventory/AddInventory'));
const EditInventory = lazy(() => import('../../pages/inventory/EditInventory'));
const StockIn = lazy(() => import('../../pages/inventory/StockIn'));
const StockOut = lazy(() => import('../../pages/inventory/StockOut'));
const InventoryMovements = lazy(() => import('../../pages/inventory/InventoryMovements'));

const PurchaseAnimal = lazy(() => import('../../pages/sales/PurchaseAnimal'));
const SellAnimal = lazy(() => import('../../pages/sales/SellAnimal'));
const TransactionHistory = lazy(() => import('../../pages/sales/TransactionHistory'));

const ExpenseList = lazy(() => import('../../pages/expenses/ExpenseList'));
const AddExpense = lazy(() => import('../../pages/expenses/AddExpense'));
const EditExpense = lazy(() => import('../../pages/expenses/EditExpense'));
const ExpenseReports = lazy(() => import('../../pages/expenses/ExpenseReports'));

const OrderHistory = lazy(() => import('../../pages/orders/OrderHistory'));
const OrderDetail = lazy(() => import('../../pages/orders/OrderDetail'));
const Reviews = lazy(() => import('../../pages/orders/Reviews'));
const PaymentList = lazy(() => import('../../pages/payments/PaymentList'));

const UserList = lazy(() => import('../../pages/users/UserList'));
const AddUser = lazy(() => import('../../pages/users/AddUser'));
const EditUser = lazy(() => import('../../pages/users/EditUser'));

const VendorList = lazy(() => import('../../pages/vendors/VendorList'));
const AddVendor = lazy(() => import('../../pages/vendors/AddVendor'));
const EditVendor = lazy(() => import('../../pages/vendors/EditVendor'));
const VendorProfile = lazy(() => import('../../pages/vendors/VendorProfile'));

const SalesReports = lazy(() => import('../../pages/reports/SalesReports'));
const ProfitLossReports = lazy(() => import('../../pages/reports/ProfitLossReports'));
const MilkProductionReports = lazy(() => import('../../pages/reports/MilkProductionReports'));
const FinancialReports = lazy(() => import('../../pages/reports/FinancialReports'));
const VendorReports = lazy(() => import('../../pages/reports/VendorReports'));
const InventoryReports = lazy(() => import('../../pages/reports/InventoryReports'));
const OrderReports = lazy(() => import('../../pages/reports/OrderReports'));
const PaymentReports = lazy(() => import('../../pages/reports/PaymentReports'));
const DeliveryReports = lazy(() => import('../../pages/reports/DeliveryReports'));
const BranchReports = lazy(() => import('../../pages/reports/BranchReports'));
const SalaryReports = lazy(() => import('../../pages/reports/SalaryReports'));
const AttendanceReports = lazy(() => import('../../pages/reports/AttendanceReports'));
const EmployeeReports = lazy(() => import('../../pages/reports/EmployeeReports'));

const ProductList = lazy(() => import('../../pages/products/ProductList'));
const AddProduct = lazy(() => import('../../pages/products/AddProduct'));
const EditProduct = lazy(() => import('../../pages/products/EditProduct'));

const DeliveryList = lazy(() => import('../../pages/deliveries/DeliveryList'));
const AddDelivery = lazy(() => import('../../pages/deliveries/AddDelivery'));
const EditDelivery = lazy(() => import('../../pages/deliveries/EditDelivery'));

const BranchList = lazy(() => import('../../pages/branches/BranchList'));
const AddBranch = lazy(() => import('../../pages/branches/AddBranch'));
const EditBranch = lazy(() => import('../../pages/branches/EditBranch'));

const AttendanceList = lazy(() => import('../../pages/attendance/AttendanceList'));
const AddAttendance = lazy(() => import('../../pages/attendance/AddAttendance'));
const EditAttendance = lazy(() => import('../../pages/attendance/EditAttendance'));

const EmployeeList = lazy(() => import('../../pages/employees/EmployeeList'));
const AddEmployee = lazy(() => import('../../pages/employees/AddEmployee'));
const EditEmployee = lazy(() => import('../../pages/employees/EditEmployee'));
const EmployeeProfile = lazy(() => import('../../pages/employees/EmployeeProfile'));

const SalaryList = lazy(() => import('../../pages/salary/SalaryList'));
const AddSalary = lazy(() => import('../../pages/salary/AddSalary'));
const EditSalary = lazy(() => import('../../pages/salary/EditSalary'));

const ContactMessages = lazy(() => import('../../pages/admin/ContactMessages'));
const WebsiteContent = lazy(() => import('../../pages/admin/WebsiteContent'));

const AdminDashboardRouter = () => {
  const { adminUser } = useAuth();

  switch (adminUser?.role) {
    case 'manager':
      return <ManagerDashboard />;
    case 'owner':
    default:
      return <OwnerDashboard />;
  }
};

const AdminApp = () => (
  <Suspense fallback={<LoadingSpinner fullPage />}>
    <Routes>
      <Route path="/" element={<Navigate to="/admin/login" replace />} />
      <Route path="/login" element={<Navigate to="/admin/login" replace />} />
      <Route path="/signup" element={<Navigate to="/admin/login" replace />} />
      <Route path="/forgot-password" element={<Navigate to="/admin/login" replace />} />
      <Route path="/verify-otp" element={<Navigate to="/admin/login" replace />} />
      <Route path="/reset-password" element={<Navigate to="/admin/login" replace />} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route
        element={
          <AdminProtectedRoute>
            <AdminLayout />
          </AdminProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboardRouter />} />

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

        <Route path="/admin/inventory" element={<InventoryList />} />
        <Route path="/admin/inventory/add" element={<AddInventory />} />
        <Route path="/admin/inventory/stock-in" element={<StockIn />} />
        <Route path="/admin/inventory/stock-out" element={<StockOut />} />
        <Route path="/admin/inventory/history" element={<InventoryMovements />} />
        <Route path="/admin/inventory/edit/:id" element={<EditInventory />} />

        <Route path="/admin/sales/purchase" element={<PurchaseAnimal />} />
        <Route path="/admin/sales/sell" element={<SellAnimal />} />
        <Route path="/admin/sales/transactions" element={<TransactionHistory />} />

        <Route path="/admin/expenses" element={<ExpenseList />} />
        <Route path="/admin/expenses/add" element={<AddExpense />} />
        <Route path="/admin/expenses/edit/:id" element={<EditExpense />} />
        <Route path="/admin/expenses/reports" element={<ExpenseReports />} />

        <Route path="/admin/orders/history" element={<OrderHistory />} />
        <Route path="/admin/orders/history/:id" element={<OrderDetail />} />
        <Route path="/admin/orders/reviews" element={<Reviews />} />
        <Route path="/admin/payments" element={<PaymentList />} />

        <Route path="/admin/users" element={<UserList />} />
        <Route path="/admin/users/add" element={<AddUser />} />
        <Route path="/admin/users/edit/:id" element={<EditUser />} />

        <Route path="/admin/vendors" element={<VendorList />} />
        <Route path="/admin/vendors/add" element={<AddVendor />} />
        <Route path="/admin/vendors/edit/:id" element={<EditVendor />} />
        <Route path="/admin/vendors/:id" element={<VendorProfile />} />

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

        <Route path="/admin/products" element={<ProductList />} />
        <Route path="/admin/products/add" element={<AddProduct />} />
        <Route path="/admin/products/edit/:id" element={<EditProduct />} />

        <Route path="/admin/deliveries" element={<DeliveryList />} />
        <Route path="/admin/deliveries/add" element={<AddDelivery />} />
        <Route path="/admin/deliveries/edit/:id" element={<EditDelivery />} />

        <Route path="/admin/branches" element={<BranchList />} />
        <Route path="/admin/branches/add" element={<AddBranch />} />
        <Route path="/admin/branches/edit/:id" element={<EditBranch />} />

        <Route path="/admin/attendance" element={<AttendanceList />} />
        <Route path="/admin/attendance/add" element={<AddAttendance />} />
        <Route path="/admin/attendance/edit/:id" element={<EditAttendance />} />

        <Route path="/admin/employees" element={<EmployeeList />} />
        <Route path="/admin/employees/add" element={<AddEmployee />} />
        <Route path="/admin/employees/edit/:id" element={<EditEmployee />} />
        <Route path="/admin/employees/:id" element={<EmployeeProfile />} />

        <Route path="/admin/salary" element={<SalaryList />} />
        <Route path="/admin/salary/add" element={<AddSalary />} />
        <Route path="/admin/salary/edit/:id" element={<EditSalary />} />

        <Route path="/admin/inquiries" element={<ContactMessages />} />
        <Route path="/admin/website-content" element={<WebsiteContent />} />
        <Route path="/admin/change-password" element={<ChangePassword />} />
      </Route>

      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  </Suspense>
);

export default AdminApp;

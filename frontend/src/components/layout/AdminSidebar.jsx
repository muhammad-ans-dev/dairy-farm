/**
 * AdminSidebar — Professional sidebar for admin panel with SVG icons
 * All paths prefixed with /admin/, reads adminUser from AuthContext
 * Mobile responsive with overlay drawer
 */
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { assetImages } from '../../utils/assetImages';

/* ── SVG Icon Components ── */
const Icons = {
  dashboard: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
    </svg>
  ),
  animals: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
    </svg>
  ),
  inventory: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  ),
  sales: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  expenses: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
    </svg>
  ),
  orders: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
    </svg>
  ),
  payments: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.5A2.5 2.5 0 015.5 6h13A2.5 2.5 0 0121 8.5v7a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 15.5v-7z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 14h3m3 0h2" />
    </svg>
  ),
  products: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
    </svg>
  ),
  users: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  ),
  vendors: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  reports: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  branches: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  deliveries: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
    </svg>
  ),
  employees: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
    </svg>
  ),
  attendance: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  salary: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  ),
  inquiries: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  content: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h7l2 2h5a2 2 0 012 2v10a2 2 0 01-2 2z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 11h8M8 15h5" />
    </svg>
  ),
};

// Admin menu configuration
const adminMenuConfig = {
  dashboard: { label: 'Dashboard', path: '/admin/dashboard', iconKey: 'dashboard' },
  animals: {
    label: 'Animals', iconKey: 'animals',
    children: [
      { label: 'Animal List', path: '/admin/animals' },
      { label: 'Add Animal', path: '/admin/animals/add' },
      { label: 'Milk Production', path: '/admin/animals/milk-production' },
      { label: 'Health Records', path: '/admin/animals/health-records' },
      { label: 'Vaccinations', path: '/admin/animals/vaccinations' },
    ],
  },
  inventory: {
    label: 'Inventory', iconKey: 'inventory',
    children: [
      { label: 'Inventory List', path: '/admin/inventory' },
      { label: 'Add Item', path: '/admin/inventory/add' },
      { label: 'Stock In', path: '/admin/inventory/stock-in' },
      { label: 'Stock Out', path: '/admin/inventory/stock-out' },
      { label: 'History', path: '/admin/inventory/history' },
    ],
  },
  sales: {
    label: 'Sales', iconKey: 'sales',
    children: [
      { label: 'Purchase Animal', path: '/admin/sales/purchase' },
      { label: 'Sell Animal', path: '/admin/sales/sell' },
      { label: 'Transactions', path: '/admin/sales/transactions' },
    ],
  },
  expenses: {
    label: 'Expenses', iconKey: 'expenses',
    children: [
      { label: 'Expense List', path: '/admin/expenses' },
      { label: 'Add Expense', path: '/admin/expenses/add' },
      { label: 'Reports', path: '/admin/expenses/reports' },
    ],
  },
  orderManagement: {
    label: 'Orders', iconKey: 'orders',
    children: [
      { label: 'All Orders', path: '/admin/orders/history' },
      { label: 'Customer Reviews', path: '/admin/orders/reviews' },
    ],
  },
  payments: { label: 'Payments', path: '/admin/payments', iconKey: 'payments' },
  products: {
    label: 'Products', iconKey: 'products',
    children: [
      { label: 'All Products', path: '/admin/products' },
      { label: 'Add Product', path: '/admin/products/add' },
    ],
  },
  users: {
    label: 'Users', iconKey: 'users',
    children: [
      { label: 'User List', path: '/admin/users' },
      { label: 'Add User', path: '/admin/users/add' },
    ],
  },
  vendors: {
    label: 'Vendors', iconKey: 'vendors',
    children: [
      { label: 'Vendor List', path: '/admin/vendors' },
      { label: 'Add Vendor', path: '/admin/vendors/add' },
    ],
  },
  reports: {
    label: 'Reports', iconKey: 'reports',
    children: [
      { label: 'Sales Reports', path: '/admin/reports/sales' },
      { label: 'Expense Reports', path: '/admin/reports/expenses' },
      { label: 'Vendor Payables', path: '/admin/reports/vendors' },
      { label: 'Inventory Value', path: '/admin/reports/inventory' },
      { label: 'Order Operations', path: '/admin/reports/orders' },
      { label: 'Payment Review', path: '/admin/reports/payments' },
      { label: 'Delivery Performance', path: '/admin/reports/deliveries' },
      { label: 'Profit & Loss', path: '/admin/reports/profit-loss' },
      { label: 'Milk Production', path: '/admin/reports/milk-production' },
      { label: 'Financial Summary', path: '/admin/reports/financial' },
      { label: 'Branch Performance', path: '/admin/reports/branches' },
      { label: 'Salary Reports', path: '/admin/reports/salary' },
      { label: 'Attendance Reports', path: '/admin/reports/attendance' },
      { label: 'Employee Reports', path: '/admin/reports/employees' },
    ],
  },
  branches: {
    label: 'Branches', iconKey: 'branches',
    children: [
      { label: 'Branch List', path: '/admin/branches' },
      { label: 'Add Branch', path: '/admin/branches/add' },
    ],
  },
  deliveries: {
    label: 'Deliveries', iconKey: 'deliveries',
    children: [
      { label: 'All Deliveries', path: '/admin/deliveries' },
      { label: 'Add Delivery', path: '/admin/deliveries/add' },
    ],
  },
  employees: {
    label: 'Employees', iconKey: 'employees',
    children: [
      { label: 'All Employees', path: '/admin/employees' },
      { label: 'Add Employee', path: '/admin/employees/add' },
    ],
  },
  attendance: {
    label: 'Attendance', iconKey: 'attendance',
    children: [
      { label: 'Records', path: '/admin/attendance' },
      { label: 'Mark Attendance', path: '/admin/attendance/add' },
    ],
  },
  salary: {
    label: 'Salaries', iconKey: 'salary',
    children: [
      { label: 'Salary Records', path: '/admin/salary' },
      { label: 'Add Salary', path: '/admin/salary/add', roles: ['owner'] },
    ],
  },
  content: { label: 'Website Content', path: '/admin/website-content', iconKey: 'content' },
  inquiries: { label: 'Inquiries', path: '/admin/inquiries', iconKey: 'inquiries' },
};

const adminSections = {
  owner: [
    'dashboard', 'animals', 'inventory', 'sales', 'expenses',
    'orderManagement', 'payments', 'products', 'users', 'vendors', 'reports',
    'branches', 'deliveries', 'employees', 'attendance', 'salary', 'content', 'inquiries',
  ],
  manager: [
    'dashboard', 'animals', 'inventory', 'sales', 'expenses',
    'orderManagement', 'payments', 'products', 'vendors',
    'reports', 'deliveries', 'employees', 'attendance', 'salary', 'inquiries',
  ],
};

const AdminSidebar = ({ collapsed, mobileOpen, onMobileClose }) => {
  const { adminUser, adminLogout } = useAuth();
  const navigate = useNavigate();
  const [expandedMenus, setExpandedMenus] = useState({});

  const sections = adminSections[adminUser?.role] || [];

  const toggleMenu = (key) => {
    setExpandedMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogout = () => {
    adminLogout();
    navigate('/admin/login');
  };

  const handleNavClick = () => {
    // Close mobile drawer on navigation
    if (mobileOpen && onMobileClose) onMobileClose();
  };

  const sidebarContent = (
    <>
      {/* Logo + Admin Badge */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-slate-700/40 shrink-0">
        <div className="w-9 h-9 rounded-xl overflow-hidden shadow-lg shrink-0 ring-2 ring-amber-500/30">
          <img src={assetImages.logo} alt="Abdullah Dairy Farm" className="w-full h-full object-cover" />
        </div>
        {(!collapsed || mobileOpen) && (
          <div className="overflow-hidden flex-1">
            <h1 className="text-sm font-bold text-white truncate">Admin Panel</h1>
            <p className="text-[10px] text-amber-400 truncate font-semibold flex items-center gap-1">
              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              Secure Access
            </p>
          </div>
        )}
        {/* Mobile close button */}
        {mobileOpen && (
          <button onClick={onMobileClose} className="ml-auto p-1.5 rounded-lg hover:bg-slate-700/50 text-slate-400 md:hidden">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5 hide-scrollbar">
        {sections.map((sectionKey) => {
          const menu = adminMenuConfig[sectionKey];
          if (!menu) return null;
          const icon = Icons[menu.iconKey];
          const showLabel = !collapsed || mobileOpen;

          // Single link
          if (menu.path) {
            return (
              <NavLink
                key={sectionKey}
                to={menu.path}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${isActive
                    ? 'bg-gradient-to-r from-amber-600/20 to-orange-600/10 text-amber-400 font-semibold'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                  }`
                }
              >
                <span className="shrink-0 opacity-80">{icon}</span>
                {showLabel && <span className="truncate">{menu.label}</span>}
              </NavLink>
            );
          }

          // Expandable menu
          const isExpanded = expandedMenus[sectionKey];
          return (
            <div key={sectionKey}>
              <button
                onClick={() => toggleMenu(sectionKey)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all"
              >
                <span className="shrink-0 opacity-80">{icon}</span>
                {showLabel && (
                  <>
                    <span className="flex-1 text-left truncate">{menu.label}</span>
                    <svg className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
              {showLabel && isExpanded && (
                <div className="ml-5 pl-3 border-l border-slate-700/50 space-y-0.5 mt-0.5 mb-1">
                  {menu.children.filter((child) => !child.roles || child.roles.includes(adminUser?.role)).map((child) => (
                    <NavLink
                      key={child.path}
                      to={child.path}
                      onClick={handleNavClick}
                      className={({ isActive }) =>
                        `block px-3 py-2 rounded-lg text-xs transition-all ${isActive
                          ? 'text-amber-400 font-semibold bg-amber-600/10'
                          : 'text-slate-400 hover:text-white hover:bg-slate-700/30'
                        }`
                      }
                    >
                      {child.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer — Logout only */}
      <div className="shrink-0 border-t border-slate-700/40 p-3">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
        >
          <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {(!collapsed || mobileOpen) && <span>Logout</span>}
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex fixed left-0 top-0 h-full bg-gradient-to-b from-slate-900 via-[#0d1526] to-[#080f1d] text-white sidebar-transition z-40 flex-col ${collapsed ? 'w-[4.5rem]' : 'w-64'}`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onMobileClose} />
          {/* Drawer */}
          <aside className="absolute left-0 top-0 h-full w-72 bg-gradient-to-b from-slate-900 via-[#0d1526] to-[#080f1d] text-white flex flex-col shadow-2xl animate-slide-in-left">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

export default AdminSidebar;

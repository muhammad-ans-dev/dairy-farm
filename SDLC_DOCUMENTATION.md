# Dairy Farm Management System — SDLC Documentation
## Waterfall Model

---

## Phase 1: Requirement Analysis

### System Overview
A comprehensive dairy farm management system enabling owners, managers, and customers to manage livestock, inventory, sales, expenses, orders, vendors, and generate business reports.

### User Roles
| Role | Access Level |
|------|-------------|
| **Owner** | Full control: Animals, Inventory, Sales, Expenses, Orders, Users, Vendors, Reports |
| **Manager** | Limited: Animals, Inventory, Expenses, Vendors |
| **Customer** | Restricted: Product catalog, Orders |

### System Objectives
- Centralized livestock management with health tracking and milk production logging
- Real-time inventory tracking with low-stock alerts
- Complete financial tracking (sales, expenses, profit/loss)
- Customer-facing product ordering system
- Role-based access control with JWT authentication
- Visual analytics for data-driven farm decisions

### Functional Requirements
1. Multi-role authentication (Login, Signup, Forgot Password)
2. Role-specific dashboards with KPIs and charts
3. CRUD operations for: Animals, Inventory, Expenses, Users, Vendors
4. Animal purchase/sale transaction tracking
5. Dairy product catalog with order management
6. Reporting with export capabilities (CSV)
7. Protected routes and role-based navigation

---

## Phase 2: System Design

### Frontend Architecture
- **Framework**: React 19 with Vite 7
- **Styling**: Tailwind CSS v4
- **State**: React Context API (AuthContext)
- **Routing**: React Router DOM v7 with protected routes
- **Charts**: Recharts
- **Forms**: React Hook Form with validation
- **HTTP Client**: Axios with JWT interceptor
- **Notifications**: React Toastify

### Component Hierarchy
```
App
├── AuthProvider
│   ├── Login / Signup / ForgotPassword
│   └── ProtectedRoute
│       └── DashboardLayout
│           ├── Sidebar (role-based menus)
│           ├── Navbar (user info, notifications)
│           └── Content (page components via Outlet)
```

### UI Layout
- Dark sidebar with collapsible navigation
- Sticky top navbar with glassmorphism blur
- Content area with responsive grid layout
- Reusable components: StatsCard, DataTable, ChartCard, Modal, FormField

### Role-Based Routing
| Route Group | Owner | Manager | Customer |
|-------------|-------|---------|----------|
| /dashboard | ✅ | ✅ | ✅ |
| /animals/* | ✅ | ✅ | ❌ |
| /inventory/* | ✅ | ✅ | ❌ |
| /sales/* | ✅ | ❌ | ❌ |
| /expenses/* | ✅ | ✅ | ❌ |
| /orders/* | ✅ | ❌ | ✅ |
| /users/* | ✅ | ❌ | ❌ |
| /vendors/* | ✅ | ✅ | ❌ |
| /reports/* | ✅ | ❌ | ❌ |

### API Integration Structure
Centralized Axios instance (`services/api.js`) with:
- Base URL proxy to backend (port 5000)
- JWT token injection via request interceptor
- Global error handling via response interceptor
- Individual service files per module with mock data fallback

---

## Phase 3: Implementation

### Technology Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 7 |
| Styling | Tailwind CSS v4 |
| State | React Context API |
| Forms | React Hook Form |
| Charts | Recharts |
| HTTP | Axios |
| Auth | JWT (localStorage) |
| Backend | Node.js, Express |
| Database | MongoDB Atlas |

### Project Structure
```
frontend/src/
├── components/
│   ├── layout/          (Sidebar, Navbar, DashboardLayout)
│   ├── ui/              (StatsCard, DataTable, Modal, FormField, etc.)
│   └── ProtectedRoute.jsx
├── context/
│   └── AuthContext.jsx
├── pages/
│   ├── auth/            (Login, Signup, ForgotPassword)
│   ├── dashboards/      (Owner, Manager, Customer)
│   ├── animals/         (List, Add, Edit, MilkProduction)
│   ├── inventory/       (List, Add, Edit)
│   ├── sales/           (Purchase, Sell, TransactionHistory)
│   ├── expenses/        (List, Add, Edit, Reports)
│   ├── orders/          (Catalog, PlaceOrder, History)
│   ├── users/           (List, Add, Edit)
│   ├── vendors/         (List, Add, Edit)
│   └── reports/         (Sales, Expenses, ProfitLoss, MilkProduction)
├── services/            (api.js + 9 service modules)
├── utils/               (rolePermissions.js, helpers.js)
├── App.jsx
└── main.jsx
```

### Key Implementation Details
- **30+ page components** across 8 feature modules
- **9 API service files** with mock data for standalone operation
- **8 reusable UI components** (DataTable, StatsCard, Modal, etc.)
- **Form validation** on all input forms via React Hook Form
- **Loading, empty, and error states** on all data pages
- **Animated transitions** for page loads and interactions

---

## Phase 4: Testing

### Form Validation Testing
- ✅ Login: Required email, password, role selection
- ✅ Signup: Required name, email (valid format), password (min 6 chars), role
- ✅ Add Animal: Required tag, name, breed, age, gender, health status
- ✅ Add Expense: Required title, category, amount, paid-to, date
- ✅ Place Order: Required product selection, quantity; auto-calculated total

### Role-Based Access Testing
- ✅ Owner sees all sidebar sections (9 items)
- ✅ Manager sees limited sections (Dashboard, Animals, Inventory, Expenses, Vendors)
- ✅ Customer sees only Dashboard and Orders
- ✅ Unauthorized routes redirect to Dashboard

### API Error Handling
- ✅ 401 errors clear token and redirect to login
- ✅ 403 errors show permission denied toast
- ✅ Network errors show error toast
- ✅ Empty API responses show EmptyState component

### UI Stability Testing
- ✅ All pages render with no data (empty arrays)
- ✅ Loading spinners shown during API calls
- ✅ No crashes on missing/null fields
- ✅ Production build succeeds with zero errors

---

## Phase 5: Deployment

### Running Locally
```bash
# 1. Start backend
cd backend
npm install
npm run dev

# 2. Start frontend (in new terminal)
cd frontend
npm install
npm run dev

# 3. Open the Vite URL printed by the terminal
```

### Production Build
```bash
cd frontend
npm run build
# Outputs: frontend/dist-storefront/ and frontend/dist-admin/
```

### Demo Credentials
| Role | Email | Password |
|------|-------|----------|
| Owner | owner@dairy.com | any |
| Manager | manager@dairy.com | any |
| Customer | customer@dairy.com | any |

> Note: Mock mode is enabled — any email/password works when selecting a role.

---

## Phase 6: Maintenance

### Future Improvements
1. **Backend API integration** — Replace mock data with real MongoDB endpoints
2. **Real-time notifications** — WebSocket for live alerts
3. **PDF/Excel export** — Generate downloadable reports
4. **Image upload** — Animal photos, product images
5. **Multi-language support** — Urdu/English toggle
6. **Mobile app** — React Native companion app
7. **Barcode scanning** — For inventory management
8. **Payroll module** — Employee salary management

### Scalability Notes
- Service layer is fully abstracted — flip `USE_MOCK = false` to connect to real APIs
- Component architecture supports lazy loading for performance
- Role permissions are config-driven — adding new roles requires only updating `rolePermissions.js`
- Modular file structure supports team collaboration

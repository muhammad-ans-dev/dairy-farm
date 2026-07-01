const workflows = [
  {
    id: "order",
    icon: "01",
    label: "Customer order",
    subtitle: "Checkout → stock → payment → delivery",
    title: "Customer checkout and order creation",
    description: "The backend recalculates prices from MongoDB, checks stock, and creates linked operational records. Client totals are never trusted.",
    endpoint: "POST /api/orders",
    steps: [
      ["Screen", "PlaceOrder.jsx validates the multi-step checkout", "Collects address, cart items, payment method, reference, and optional receipt.", "frontend/src/pages/orders/PlaceOrder.jsx"],
      ["Client service", "orderService.createOrder() sends the request", "The page does not call Express directly; it uses the shared service layer.", "frontend/src/services/orderService.js"],
      ["Security", "api.js adds customer scope and CSRF protection", "HttpOnly customer cookie is sent automatically with withCredentials.", "frontend/src/services/api.js"],
      ["Route", "orders.js requires authentication and an allowed role", "Customer, manager, or owner can create; later operations have stricter role gates.", "backend/routes/orders.js"],
      ["Business logic", "orderController validates products and calculates the true total", "Duplicate items are merged, stock is checked, and prices are loaded from Product documents.", "backend/controllers/orderController.js"],
      ["Database cascade", "Stock decreases; Order, Payment, and Delivery are created", "MongoDB transaction is used when supported, with compensation rollback for standalone MongoDB.", "Order.js • Product.js • Payment.js • Delivery.js"],
      ["After commit", "Notifications and email are triggered", "Non-critical communication failures do not undo the successfully stored order.", "Notification.js • emailService.js"]
    ],
    effects: ["Product stock − quantity", "Payment record", "Delivery record", "Customer notification", "Admin notifications", "Confirmation email"]
  },
  {
    id: "auth",
    icon: "02",
    label: "Dual authentication",
    subtitle: "Customer and admin sessions stay separate",
    title: "Customer and admin authentication",
    description: "The project keeps customer and admin sessions independent with two HttpOnly cookies, session scopes, version-based revocation, and separate restore endpoints.",
    endpoint: "POST /api/auth/login | admin-login",
    steps: [
      ["Build target", "Storefront or admin bootstrap mounts AuthProvider", "Only the relevant session is restored for that compiled application.", "apps/*/bootstrap.jsx • context/AuthContext.jsx"],
      ["Screen", "Login.jsx or AdminLogin.jsx collects credentials", "Admin login also requires the selected owner or manager role.", "frontend/src/pages/auth/"],
      ["Client service", "authService calls the matching endpoint", "Customer and admin use different API functions and restore calls.", "frontend/src/services/authService.js"],
      ["Validation", "auth.js applies validation and rate limiting", "Admin login is limited more strictly; password-reset endpoints have separate limits.", "backend/routes/auth.js"],
      ["Controller", "authController checks password, role, and account status", "Public customer login rejects staff; admin login rejects customers and role mismatches.", "backend/controllers/authController.js"],
      ["Session", "JWT is stored in the correct HttpOnly cookie", "customer_token and admin_token carry different scopes and expiration policies.", "backend/utils/sessionSecurity.js"],
      ["Every private request", "auth middleware verifies token and session version", "The X-Session-Scope header selects the intended cookie; role middleware checks permission.", "backend/middleware/auth.js • role.js"]
    ],
    effects: ["customer_token", "admin_token", "CSRF cookie", "Session version revocation", "30-minute client inactivity timeout"]
  },
  {
    id: "milk",
    icon: "03",
    label: "Animal + milk",
    subtitle: "Eligibility, records, profile, reports",
    title: "Milk production and animal profile flow",
    description: "MilkRecord is the source of truth. Only active female animals in active branches can receive records, and reports aggregate those records by day.",
    endpoint: "POST /api/animals/milk-records",
    steps: [
      ["Screen", "MilkProductionEntry.jsx selects an eligible animal", "AnimalProfile.jsx later displays the combined history and derived statistics.", "frontend/src/pages/animals/"],
      ["Client service", "animalService requests eligible animals and submits production", "The same service also loads the full animal profile.", "frontend/src/services/animalService.js"],
      ["Route", "animals.js protects the module for owner and manager", "Specific milk routes are declared before /:id to prevent route conflicts.", "backend/routes/animals.js"],
      ["Validation", "animalController verifies branch, gender, status, date, shift, and duplicate", "One morning and one evening record per animal/day are allowed.", "backend/controllers/animalController.js"],
      ["Persistence", "MilkRecord is created and the display field is synchronized", "Animal.milkProduction is treated as a legacy display value, not the reporting source.", "backend/models/MilkRecord.js • utils/milkProduction.js"],
      ["Profile", "One response combines health, vaccination, milk, and derived stats", "The profile computes latest production, seven-day average, health status, and vaccination due date.", "getAnimalProfile()"],
      ["Reports", "reportController aggregates branch-scoped milk data", "Daily totals and top producers are calculated from eligible active female animals.", "backend/controllers/reportController.js"]
    ],
    effects: ["Daily milk history", "Duplicate prevention", "Latest display sync", "7-day average", "Top producers", "Branch-scoped reports"]
  },
  {
    id: "inventory",
    icon: "04",
    label: "Inventory movement",
    subtitle: "Stock audit + expense synchronization",
    title: "Inventory stock-in and stock-out",
    description: "Every meaningful quantity change creates an InventoryMovement. A purchase movement also creates or updates its linked Expense.",
    endpoint: "POST /api/inventory/:id/stock-in",
    steps: [
      ["Screen", "StockIn.jsx or StockOut.jsx captures the movement", "Purchase details can include vendor, invoice, amount paid, due balance, and payment method.", "frontend/src/pages/inventory/"],
      ["Client service", "inventoryService sends a stock movement request", "List and history pages read inventory and movement endpoints through the same service.", "frontend/src/services/inventoryService.js"],
      ["Route", "inventory.js requires owner or manager", "Delete is owner-only; managers operate within their assigned branch.", "backend/routes/inventory.js"],
      ["Atomic quantity update", "inventoryController uses a guarded database update", "Stock-out succeeds only when quantity is still sufficient, preventing negative stock races.", "backend/controllers/inventoryController.js"],
      ["Audit record", "InventoryMovement stores before and after quantity", "It also captures vendor, cost, payment status, creator, branch, reason, and date.", "backend/models/InventoryMovement.js"],
      ["Financial sync", "Purchase movements create a linked Expense", "The expense records vendor payable amounts and points back to the inventory movement.", "backend/models/Expense.js"],
      ["Alert", "Crossing minimum stock creates notifications", "Active owners and managers receive low-stock or out-of-stock messages.", "backend/models/Notification.js"]
    ],
    effects: ["Inventory quantity", "Movement history", "Purchase expense", "Vendor payable", "Low-stock alert", "Branch audit trail"]
  },
  {
    id: "animal-sale",
    icon: "05",
    label: "Animal purchase / sale",
    subtitle: "Livestock and finance stay synchronized",
    title: "Animal purchase and sale transaction",
    description: "The sales module deliberately coordinates Animal, Transaction, and Expense records so livestock state cannot drift away from financial history.",
    endpoint: "POST /api/sales/purchase | sell",
    steps: [
      ["Screen", "PurchaseAnimal.jsx or SellAnimal.jsx collects transaction details", "Payment status can be paid, partial, or unpaid with a due amount.", "frontend/src/pages/sales/"],
      ["Client service", "salesService selects purchase or sell endpoint", "Payment updates use a dedicated transaction payment endpoint.", "frontend/src/services/salesService.js"],
      ["Route", "transactions.js protects all sales operations", "Owner and manager can operate; manager scope is enforced by controller utilities.", "backend/routes/transactions.js"],
      ["Purchase", "Controller creates Animal, then Transaction", "If transaction creation fails, the newly created animal is removed to avoid orphan data.", "purchaseAnimal()"],
      ["Purchase finance", "A linked animal-purchase Expense is upserted", "Transaction and expense share payment status, paid amount, balance due, and vendor data.", "syncPurchaseExpense()"],
      ["Sale", "Controller finds an active animal and creates the sale", "After transaction creation, animal status becomes sold and milk display becomes zero.", "sellAnimal()"],
      ["Protection", "Edit Animal cannot silently mark an animal sold", "Users must use Sell Animal so transaction and payment history remain synchronized.", "backend/controllers/animalController.js"]
    ],
    effects: ["Animal record/status", "Transaction history", "Purchase expense", "Payment balance", "Milk eligibility removed after sale"]
  },
  {
    id: "hr",
    icon: "06",
    label: "Employee + payroll",
    subtitle: "Profile aggregation and owner-only payroll writes",
    title: "Employee, attendance, salary, and advance flow",
    description: "Managers can operate employee and attendance records for their branch, while salary creation and advance management remain owner-only.",
    endpoint: "/api/employees • attendance • salaries",
    steps: [
      ["Screens", "Employee, attendance, and salary pages are separate", "EmployeeProfile.jsx brings their histories together for one person.", "frontend/src/pages/employees/ • attendance/ • salary/"],
      ["Services", "Three service modules address three API areas", "employeeService, attendanceService, and salaryService share api.js security behavior.", "frontend/src/services/"],
      ["Routes", "Each module applies role-specific gates", "Manager can manage branch employees and attendance; salary mutation endpoints add owner-only authorization.", "backend/routes/employees.js • attendance.js • salaries.js"],
      ["Branch scope", "resolveBranchId and access checks constrain manager data", "Owner receives farm-wide records; manager queries use the assigned branch.", "backend/utils/resolveBranch.js"],
      ["Employee profile", "Controller queries attendance, salary, and advances in parallel", "Aggregations produce attendance counts, gross pay, paid amount, balance, and open advances.", "backend/controllers/employeeController.js"],
      ["Historical safety", "Deleting an employee deactivates the record", "Linked attendance and salary history remains available instead of being destroyed.", "deleteEmployee()"],
      ["Reports", "reportController re-aggregates HR data for dashboard reports", "Salary, attendance, and employee reports follow the same branch rules.", "backend/controllers/reportController.js"]
    ],
    effects: ["Employee profile", "Attendance totals", "Salary history", "Advance deductions", "Open balances", "Preserved historical records"]
  },
  {
    id: "content",
    icon: "07",
    label: "Content publishing",
    subtitle: "Draft → validation → publish → cache clear",
    title: "Website content management and public delivery",
    description: "Owners edit drafts in the admin app. Publishing stores a separate public version, validates links and unsafe content, and invalidates the public response cache.",
    endpoint: "PUT /api/website-content/admin/:page/publish",
    steps: [
      ["Admin screen", "WebsiteContent.jsx edits home, about, contact, or support content", "English and Urdu content can be saved independently.", "frontend/src/pages/admin/WebsiteContent.jsx"],
      ["Client service", "websiteContentService calls draft, publish, discard, or reset", "Public pages use a separate cached public endpoint.", "frontend/src/services/websiteContentService.js"],
      ["Route", "Only the public read endpoint is anonymous", "All admin content endpoints require an authenticated owner.", "backend/routes/websiteContent.js"],
      ["Sanitization", "Controller normalizes text and rejects unsafe strings or links", "Images must use approved paths or HTTPS; map URLs must use Google Maps embed.", "backend/controllers/websiteContentController.js"],
      ["Persistence", "WebsiteContent stores draft and published versions", "updatedBy and publishedBy keep an audit reference to User.", "backend/models/WebsiteContent.js"],
      ["Publishing", "Published English/Urdu content and SEO are copied into public fields", "Draft changes can later be discarded without deleting the public version.", "saveWebsiteContent()"],
      ["Public delivery", "Public pages get merged defaults and cached content", "Publishing clears that page’s cache so visitors receive the new version.", "middleware/responseCache.js"]
    ],
    effects: ["Draft safety", "Published snapshot", "English/Urdu content", "SEO metadata", "Cache invalidation", "Owner audit references"]
  }
];

const modules = [
  {
    id: "orders",
    label: "Orders",
    description: "Customer checkout, order administration, payment and delivery creation.",
    pages: ["pages/orders/PlaceOrder.jsx", "pages/orders/OrderHistory.jsx", "pages/orders/OrderDetail.jsx"],
    services: ["services/orderService.js", "services/api.js"],
    endpoints: ["POST /api/orders", "GET /api/orders/:id", "PUT /api/orders/:id/status"],
    backend: ["routes/orders.js", "controllers/orderController.js"],
    models: ["Order", "Product", "Payment", "Delivery", "Notification", "User"],
    note: "Order creation is a multi-record transaction. Server prices and stock are authoritative."
  },
  {
    id: "auth",
    label: "Authentication",
    description: "Separate customer/admin sessions, OTP reset, Google login, CSRF and session restore.",
    pages: ["pages/auth/Login.jsx", "pages/auth/AdminLogin.jsx", "context/AuthContext.jsx"],
    services: ["services/authService.js", "services/api.js"],
    endpoints: ["POST /api/auth/login", "POST /api/auth/admin-login", "GET /api/auth/me | admin-me"],
    backend: ["routes/auth.js", "controllers/authController.js", "middleware/auth.js"],
    models: ["User"],
    note: "X-Session-Scope chooses customer_token or admin_token. Password changes increment session versions."
  },
  {
    id: "animals",
    label: "Animals",
    description: "Animal CRUD, milk production, combined profile, health and vaccination links.",
    pages: ["pages/animals/AnimalList.jsx", "pages/animals/AnimalProfile.jsx", "pages/animals/MilkProductionEntry.jsx"],
    services: ["services/animalService.js", "services/healthRecordService.js", "services/vaccinationService.js"],
    endpoints: ["GET /api/animals", "POST /api/animals/milk-records", "GET /api/animals/:id/profile"],
    backend: ["routes/animals.js", "controllers/animalController.js", "utils/milkProduction.js"],
    models: ["Animal", "MilkRecord", "HealthRecord", "Vaccination", "Transaction", "Branch"],
    note: "MilkRecord drives reporting. Animal.milkProduction is synchronized only for convenient display."
  },
  {
    id: "inventory",
    label: "Inventory",
    description: "Stock quantities, movement audit, vendor purchase costs, and low-stock notifications.",
    pages: ["pages/inventory/InventoryList.jsx", "pages/inventory/StockIn.jsx", "pages/inventory/StockOut.jsx"],
    services: ["services/inventoryService.js", "services/api.js"],
    endpoints: ["POST /api/inventory/:id/stock-in", "POST /api/inventory/:id/stock-out", "GET /api/inventory/movements"],
    backend: ["routes/inventory.js", "controllers/inventoryController.js"],
    models: ["Inventory", "InventoryMovement", "Expense", "Vendor", "Notification", "User"],
    note: "Every stock mutation records previous and new quantity. Purchase movement synchronizes an expense."
  },
  {
    id: "sales",
    label: "Animal sales",
    description: "Purchase/sale transactions and their synchronized animal and expense records.",
    pages: ["pages/sales/PurchaseAnimal.jsx", "pages/sales/SellAnimal.jsx", "pages/sales/TransactionHistory.jsx"],
    services: ["services/salesService.js", "services/api.js"],
    endpoints: ["POST /api/sales/purchase", "POST /api/sales/sell", "PUT /api/sales/transactions/:id/payment"],
    backend: ["routes/transactions.js", "controllers/transactionController.js"],
    models: ["Transaction", "Animal", "Expense", "Vendor", "Branch"],
    note: "Purchasing creates an animal and expense; selling changes animal status to sold."
  },
  {
    id: "reports",
    label: "Reports",
    description: "Dashboard summaries and operational/financial aggregations across the system.",
    pages: ["pages/dashboards/OwnerDashboard.jsx", "pages/dashboards/ManagerDashboard.jsx", "pages/reports/*.jsx"],
    services: ["services/reportService.js", "services/api.js"],
    endpoints: ["GET /api/reports/dashboard", "GET /api/reports/milk-production", "GET /api/reports/profit-loss"],
    backend: ["routes/reports.js", "controllers/reportController.js", "middleware/responseCache.js"],
    models: ["21 models read by reportController"],
    note: "Reports are read models built by aggregation. Managers receive branch-scoped calculations."
  },
  {
    id: "employees",
    label: "Employees",
    description: "Employee CRUD and one profile combining attendance, salary, and advances.",
    pages: ["pages/employees/EmployeeList.jsx", "pages/employees/EmployeeProfile.jsx"],
    services: ["services/employeeService.js", "services/api.js"],
    endpoints: ["GET /api/employees", "GET /api/employees/:id/profile"],
    backend: ["routes/employees.js", "controllers/employeeController.js"],
    models: ["Employee", "Attendance", "Salary", "SalaryAdvance", "Branch"],
    note: "Profile queries run in parallel and return calculated attendance and payroll totals."
  },
  {
    id: "salary",
    label: "Salary",
    description: "Salary records, employee advances, deductions, paid amount, and balances.",
    pages: ["pages/salary/SalaryList.jsx", "pages/salary/AddSalary.jsx", "pages/salary/EditSalary.jsx"],
    services: ["services/salaryService.js", "services/api.js"],
    endpoints: ["GET /api/salaries", "POST /api/salaries", "POST /api/salaries/advances"],
    backend: ["routes/salaries.js", "controllers/salaryController.js"],
    models: ["Salary", "SalaryAdvance", "Employee", "Branch"],
    note: "Managers can view scoped records. Creating/editing salaries and advances is owner-only."
  },
  {
    id: "products",
    label: "Products",
    description: "Public catalog plus protected product management and branch stock.",
    pages: ["pages/public/PublicShop.jsx", "pages/public/PublicProductDetail.jsx", "pages/products/ProductList.jsx"],
    services: ["services/productService.js", "services/orderService.js"],
    endpoints: ["GET /api/products/public", "GET /api/products", "POST /api/products"],
    backend: ["routes/products.js", "controllers/productController.js"],
    models: ["Product", "Branch"],
    note: "Public reads are cached; admin writes require staff roles and owner-only deletion."
  },
  {
    id: "content",
    label: "Website content",
    description: "Owner-controlled drafts, publishing, Urdu defaults, public cache and SEO fields.",
    pages: ["pages/admin/WebsiteContent.jsx", "pages/public/Home.jsx", "pages/public/About.jsx"],
    services: ["services/websiteContentService.js", "services/api.js"],
    endpoints: ["GET /api/website-content/public/:page", "PUT /api/website-content/admin/:page/publish"],
    backend: ["routes/websiteContent.js", "controllers/websiteContentController.js"],
    models: ["WebsiteContent", "User"],
    note: "The public endpoint serves only published snapshots or safe defaults, never an unfinished draft."
  },
  {
    id: "contact",
    label: "Inquiries",
    description: "Public contact submissions and protected owner/manager inbox operations.",
    pages: ["pages/public/Contact.jsx", "pages/admin/ContactMessages.jsx"],
    services: ["services/api.js"],
    endpoints: ["POST /api/contact", "GET /api/contact", "POST /api/contact/:id/reply"],
    backend: ["routes/contactMessages.js", "controllers/contactMessageController.js"],
    models: ["ContactMessage", "User"],
    note: "Public submissions are validated and rate-limited; reading and replying require staff authentication."
  },
  {
    id: "branches",
    label: "Branches",
    description: "Farm locations and the central ownership/scope reference used across operational data.",
    pages: ["pages/branches/BranchList.jsx", "pages/branches/AddBranch.jsx"],
    services: ["services/branchService.js", "services/api.js"],
    endpoints: ["GET /api/branches", "POST /api/branches", "PUT /api/branches/:id"],
    backend: ["routes/branches.js", "controllers/branchController.js", "utils/accessScope.js"],
    models: ["Branch", "User", "Animal", "Inventory", "Order", "Expense", "Employee", "many more"],
    note: "Branch deletion/deactivation must consider many linked collections. Only owners mutate branches."
  }
];

const insights = [
  ["01", "Split frontend is intentional", "The storefront and admin app have separate route trees, ports, bundles, robots rules, and deployment locations."],
  ["02", "Backend is the source of truth", "Prices, totals, stock, roles, branch scope, payment status, and eligibility are checked in controllers—not trusted from forms."],
  ["03", "Sessions are isolated", "Customer and admin cookies are separate. <code>X-Session-Scope</code> prevents the wrong session being used."],
  ["04", "Manager access is branch-scoped", "Managers can operate many modules, but <code>accessScope.js</code> and controller checks constrain records to their branch."],
  ["05", "Cascades encode business meaning", "Order, inventory, animal-sale, health, and vaccination actions can create linked finance, delivery, audit, or notification records."],
  ["06", "History is deliberately preserved", "Sold animals and inactive employees keep their linked history; deletion is blocked or converted to deactivation where needed."],
  ["07", "Reports read many collections", "The report controller is the analytical hub. It combines operational data rather than storing duplicate report documents."],
  ["08", "Security is layered", "Helmet, CORS, sanitization, validation, rate limits, CSRF, auth, role checks, session versions, and production error handling cooperate."],
  ["09", "Production shop is also the API host", "The Node app serves <code>backend/public</code> and <code>/api</code>; the static admin build calls that same shop backend."]
];

const workflowMenu = document.querySelector("#workflowMenu");
const workflowDetail = document.querySelector("#workflowDetail");
const moduleChips = document.querySelector("#moduleChips");
const connectionPanel = document.querySelector("#connectionPanel");
const moduleSearch = document.querySelector("#moduleSearch");
const insightGrid = document.querySelector("#insightGrid");

let selectedWorkflow = workflows[0].id;
let selectedModule = modules[0].id;

const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

function renderWorkflowMenu() {
  workflowMenu.innerHTML = workflows.map((workflow) => `
    <button
      class="workflow-tab ${workflow.id === selectedWorkflow ? "active" : ""}"
      type="button"
      role="tab"
      aria-selected="${workflow.id === selectedWorkflow}"
      data-workflow="${workflow.id}"
    >
      <span class="tab-icon">${workflow.icon}</span>
      <b>${workflow.label}</b>
      <span>→</span>
      <small>${workflow.subtitle}</small>
    </button>
  `).join("");
}

function renderWorkflowDetail() {
  const workflow = workflows.find((item) => item.id === selectedWorkflow);
  workflowDetail.innerHTML = `
    <div class="workflow-detail-head">
      <div>
        <h3>${workflow.title}</h3>
        <p>${workflow.description}</p>
      </div>
      <span class="endpoint-pill">${workflow.endpoint}</span>
    </div>
    <div class="workflow-steps">
      ${workflow.steps.map((step, index) => `
        <article class="workflow-step">
          <span class="workflow-step-number">${String(index + 1).padStart(2, "0")}</span>
          <span class="workflow-step-layer">${step[0]}</span>
          <div class="workflow-step-copy">
            <b>${step[1]}</b>
            <p>${step[2]}</p>
            <code>${step[3]}</code>
          </div>
        </article>
      `).join("")}
    </div>
    <div class="side-effects">
      <strong>Connected results / side effects</strong>
      ${workflow.effects.map((effect) => `<span>${effect}</span>`).join("")}
    </div>
  `;
}

function renderModuleChips(filter = "") {
  const normalized = filter.trim().toLowerCase();
  const visible = modules.filter((module) => {
    const searchable = [
      module.label,
      module.description,
      ...module.pages,
      ...module.services,
      ...module.endpoints,
      ...module.backend,
      ...module.models
    ].join(" ").toLowerCase();
    return searchable.includes(normalized);
  });

  if (visible.length && !visible.some((module) => module.id === selectedModule)) {
    selectedModule = visible[0].id;
  }

  moduleChips.innerHTML = visible.length
    ? visible.map((module) => `
        <button
          class="module-chip ${module.id === selectedModule ? "active" : ""}"
          type="button"
          data-module="${module.id}"
        >${module.label}</button>
      `).join("")
    : `<span class="module-chip">No module matches “${escapeHtml(filter)}”</span>`;

  renderConnectionPanel();
}

function renderFileNodes(items, className = "") {
  return items.map((item, index) => `
    <div class="file-node ${className}">
      <b title="${escapeHtml(item)}">${escapeHtml(item)}</b>
      <small>${index === 0 ? "Primary connection" : "Additional connection"}</small>
    </div>
  `).join("");
}

function renderConnectionPanel() {
  const module = modules.find((item) => item.id === selectedModule);
  if (!module) {
    connectionPanel.innerHTML = `<p>No file connection to display.</p>`;
    return;
  }

  const connectionCount = module.pages.length + module.services.length + module.endpoints.length + module.backend.length + module.models.length;
  connectionPanel.innerHTML = `
    <div class="connection-head">
      <div>
        <h3>${module.label}</h3>
        <p>${module.description}</p>
      </div>
      <span class="connection-count">${connectionCount} mapped connections</span>
    </div>
    <div class="connection-chain">
      <div class="connection-column">
        <h4>React pages</h4>
        ${renderFileNodes(module.pages)}
      </div>
      <div class="connection-column">
        <h4>Client services</h4>
        ${renderFileNodes(module.services)}
      </div>
      <div class="connection-column">
        <h4>HTTP endpoints</h4>
        ${renderFileNodes(module.endpoints, "endpoint-node")}
      </div>
      <div class="connection-column">
        <h4>Backend logic</h4>
        ${renderFileNodes(module.backend)}
      </div>
      <div class="connection-column">
        <h4>Models / data</h4>
        ${renderFileNodes(module.models, "model-node")}
      </div>
    </div>
    <div class="connection-note">
      <strong>Why it matters</strong>
      <span>${module.note}</span>
    </div>
  `;
}

function renderInsights() {
  insightGrid.innerHTML = insights.map((insight) => `
    <article class="insight-card">
      <span>${insight[0]}</span>
      <b>${insight[1]}</b>
      <p>${insight[2]}</p>
    </article>
  `).join("");
}

workflowMenu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-workflow]");
  if (!button) return;
  selectedWorkflow = button.dataset.workflow;
  renderWorkflowMenu();
  renderWorkflowDetail();
});

moduleChips.addEventListener("click", (event) => {
  const button = event.target.closest("[data-module]");
  if (!button) return;
  selectedModule = button.dataset.module;
  renderModuleChips(moduleSearch.value);
});

moduleSearch.addEventListener("input", (event) => {
  renderModuleChips(event.target.value);
});

document.querySelector("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
});

let pipelineTimer;
document.querySelector("#playPipeline").addEventListener("click", () => {
  const steps = [...document.querySelectorAll(".pipeline-step")];
  clearInterval(pipelineTimer);
  steps.forEach((step) => step.classList.remove("active"));
  let index = 0;
  steps[index].classList.add("active");
  pipelineTimer = setInterval(() => {
    steps[index].classList.remove("active");
    index += 1;
    if (index >= steps.length) {
      clearInterval(pipelineTimer);
      setTimeout(() => steps[0].classList.add("active"), 350);
      return;
    }
    steps[index].classList.add("active");
  }, 560);
});

const observedSections = [...document.querySelectorAll("main section[id]")];
const navLinks = [...document.querySelectorAll(".topnav a")];
const navObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => {
      link.style.color = link.getAttribute("href") === `#${entry.target.id}` ? "var(--green)" : "";
    });
  });
}, { rootMargin: "-25% 0px -65% 0px" });

observedSections.forEach((section) => navObserver.observe(section));

renderWorkflowMenu();
renderWorkflowDetail();
renderModuleChips();
renderInsights();

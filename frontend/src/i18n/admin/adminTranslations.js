import { translateText as translateCustomerText } from '../urduTranslations.js';

export const DEFAULT_ADMIN_LANGUAGE = 'en';
export const SUPPORTED_ADMIN_LANGUAGES = ['en', 'ur'];

const adminUrdu = Object.freeze({
  // Admin shell
  'Admin Panel': 'ایڈمن پینل',
  'Secure Access': 'محفوظ رسائی',
  'Restricted Access': 'محدود رسائی',
  'Farm Owner & Manager access only': 'صرف فارم مالک اور مینیجر کے لیے رسائی',
  'This panel is for authorized farm staff only. Unauthorized access attempts are logged and rate-limited.':
    'یہ پینل صرف مجاز فارم عملے کے لیے ہے۔ غیر مجاز رسائی کی کوششیں محفوظ کی جاتی ہیں اور محدود کی جاتی ہیں۔',
  'Abdullah Dairy Farm • Admin Panel v2.0 • Secured': 'عبداللہ ڈیری فارم • ایڈمن پینل v2.0 • محفوظ',
  Language: 'زبان',
  English: 'انگریزی',
  Urdu: 'اردو',

  // Greetings and account
  'Good Morning': 'صبح بخیر',
  'Good Afternoon': 'دوپہر بخیر',
  'Good Evening': 'شام بخیر',
  Owner: 'مالک',
  Manager: 'مینیجر',
  Admin: 'ایڈمن',
  Customer: 'کسٹمر',
  'Account menu': 'اکاؤنٹ مینو',
  'Change Password': 'پاس ورڈ تبدیل کریں',
  Logout: 'لاگ آؤٹ',
  'Login as': 'لاگ اِن بطور',
  'Farm Owner': 'فارم مالک',
  'Full system access': 'پورے نظام تک رسائی',
  'Farm operations': 'فارم آپریشنز',
  'Secure Login': 'محفوظ لاگ اِن',
  'Authenticating...': 'تصدیق ہو رہی ہے...',
  'Email Address': 'ای میل ایڈریس',
  Password: 'پاس ورڈ',
  'Select your role': 'اپنا کردار منتخب کریں',
  'Email is required': 'ای میل درکار ہے',
  'Invalid email address': 'ای میل ایڈریس درست نہیں',
  'Password is required': 'پاس ورڈ درکار ہے',
  'Password must be at least 3 characters': 'پاس ورڈ کم از کم 3 حروف کا ہونا چاہیے',

  // Sidebar and modules
  Dashboard: 'ڈیش بورڈ',
  Animals: 'جانور',
  'Animal List': 'جانوروں کی فہرست',
  'Add Animal': 'جانور شامل کریں',
  'Milk Production': 'دودھ کی پیداوار',
  'Health Records': 'صحت کا ریکارڈ',
  Vaccinations: 'ویکسینیشن',
  Inventory: 'انوینٹری',
  'Inventory List': 'انوینٹری فہرست',
  'Add Item': 'آئٹم شامل کریں',
  'Stock In': 'اسٹاک اِن',
  'Stock Out': 'اسٹاک آؤٹ',
  History: 'ہسٹری',
  Sales: 'سیلز',
  'Purchase Animal': 'جانور خریدیں',
  'Sell Animal': 'جانور فروخت کریں',
  Transactions: 'ٹرانزیکشنز',
  Expenses: 'اخراجات',
  'Expense List': 'اخراجات کی فہرست',
  'Add Expense': 'خرچ شامل کریں',
  Reports: 'رپورٹس',
  Orders: 'آرڈرز',
  'All Orders': 'تمام آرڈرز',
  'Customer Reviews': 'کسٹمر ریویوز',
  Payments: 'ادائیگیاں',
  Products: 'مصنوعات',
  'All Products': 'تمام مصنوعات',
  'Add Product': 'مصنوعہ شامل کریں',
  Users: 'صارفین',
  'User List': 'صارفین کی فہرست',
  'Add User': 'صارف شامل کریں',
  Vendors: 'وینڈرز',
  'Vendor List': 'وینڈرز کی فہرست',
  'Add Vendor': 'وینڈر شامل کریں',
  'Sales Reports': 'سیلز رپورٹس',
  'Expense Reports': 'اخراجات رپورٹس',
  'Vendor Payables': 'وینڈر واجبات',
  'Inventory Value': 'انوینٹری ویلیو',
  'Order Operations': 'آرڈر آپریشنز',
  'Payment Review': 'ادائیگی جائزہ',
  'Delivery Performance': 'ڈیلیوری کارکردگی',
  'Profit & Loss': 'منافع و نقصان',
  'Financial Summary': 'مالی خلاصہ',
  'Branch Performance': 'برانچ کارکردگی',
  'Salary Reports': 'تنخواہ رپورٹس',
  'Attendance Reports': 'حاضری رپورٹس',
  'Employee Reports': 'ملازمین رپورٹس',
  Branches: 'برانچز',
  'Branch List': 'برانچز کی فہرست',
  'Add Branch': 'برانچ شامل کریں',
  Deliveries: 'ڈیلیوریز',
  'All Deliveries': 'تمام ڈیلیوریز',
  'Add Delivery': 'ڈیلیوری شامل کریں',
  Employees: 'ملازمین',
  'All Employees': 'تمام ملازمین',
  'Add Employee': 'ملازم شامل کریں',
  Attendance: 'حاضری',
  Records: 'ریکارڈز',
  'Mark Attendance': 'حاضری لگائیں',
  Salaries: 'تنخواہیں',
  'Salary Records': 'تنخواہ ریکارڈ',
  'Add Salary': 'تنخواہ شامل کریں',
  'Website Content': 'ویب سائٹ مواد',
  Inquiries: 'انکوائریز',

  // Common actions
  Add: 'شامل کریں',
  Edit: 'ترمیم کریں',
  Delete: 'حذف کریں',
  Save: 'محفوظ کریں',
  Cancel: 'منسوخ کریں',
  Update: 'اپ ڈیٹ کریں',
  Submit: 'جمع کروائیں',
  Search: 'تلاش کریں',
  Filter: 'فلٹر',
  Export: 'ایکسپورٹ',
  Print: 'پرنٹ',
  Open: 'کھولیں',
  View: 'دیکھیں',
  Details: 'تفصیلات',
  Confirm: 'تصدیق کریں',
  Clear: 'صاف کریں',
  Reset: 'ری سیٹ',
  Publish: 'شائع کریں',
  Draft: 'ڈرافٹ',
  Discard: 'ضائع کریں',
  Back: 'واپس',
  Next: 'اگلا',
  Previous: 'پچھلا',
  Prev: 'پچھلا',
  Close: 'بند کریں',
  Download: 'ڈاؤن لوڈ',
  Upload: 'اپ لوڈ',
  'Save Changes': 'تبدیلیاں محفوظ کریں',
  'Saving...': 'محفوظ ہو رہا ہے...',
  'Updating...': 'اپ ڈیٹ ہو رہا ہے...',
  'Loading...': 'لوڈ ہو رہا ہے...',
  'Search...': 'تلاش کریں...',
  'No records found': 'کوئی ریکارڈ نہیں ملا',
  'Start by adding a new record.': 'نیا ریکارڈ شامل کر کے شروع کریں۔',
  'Error loading data': 'ڈیٹا لوڈ کرنے میں مسئلہ',
  'No data yet': 'ابھی کوئی ڈیٹا نہیں',
  'No records yet.': 'ابھی کوئی ریکارڈ نہیں۔',
  Actions: 'کارروائیاں',
  'Confirm Delete': 'حذف کرنے کی تصدیق',
  'This action cannot be undone. Are you sure you want to proceed?':
    'یہ عمل واپس نہیں ہو سکتا۔ کیا آپ واقعی آگے بڑھنا چاہتے ہیں؟',
  'No report rows available to export': 'ایکسپورٹ کے لیے کوئی رپورٹ قطار دستیاب نہیں',
  'Please allow popups to create the PDF view': 'PDF ویو بنانے کے لیے پاپ اَپس کی اجازت دیں',

  // Common labels
  Name: 'نام',
  'Full Name': 'پورا نام',
  Email: 'ای میل',
  Phone: 'فون',
  'Phone Number': 'فون نمبر',
  Address: 'پتہ',
  City: 'شہر',
  Location: 'مقام',
  Role: 'کردار',
  Status: 'حالت',
  Date: 'تاریخ',
  Time: 'وقت',
  Type: 'قسم',
  Category: 'کیٹیگری',
  Description: 'تفصیل',
  Notes: 'نوٹس',
  Amount: 'رقم',
  Quantity: 'مقدار',
  Price: 'قیمت',
  Total: 'کل',
  Subtotal: 'ذیلی کل',
  Unit: 'یونٹ',
  Branch: 'برانچ',
  Vendor: 'وینڈر',
  Employee: 'ملازم',
  Animal: 'جانور',
  Product: 'مصنوعہ',
  Payment: 'ادائیگی',
  Delivery: 'ڈیلیوری',
  Invoice: 'انوائس',
  Receipt: 'رسید',
  Method: 'طریقہ',
  Reason: 'وجہ',
  Optional: 'اختیاری',
  Required: 'ضروری',
  Yes: 'ہاں',
  No: 'نہیں',
  All: 'تمام',
  Month: 'مہینہ',
  Year: 'سال',
  'Order ID': 'آرڈر آئی ڈی',
  'Order Date': 'آرڈر تاریخ',
  'Order Status': 'آرڈر حالت',
  'Payment Method': 'ادائیگی کا طریقہ',
  'Payment Status': 'ادائیگی کی حالت',
  'Delivery Status': 'ڈیلیوری حالت',
  'Delivery Address': 'ڈیلیوری پتہ',
  'Contact Number': 'رابطہ نمبر',
  'Contact Person': 'رابطہ شخص',
  'Branch Name': 'برانچ کا نام',
  'Employee Name': 'ملازم کا نام',
  'Vendor Name': 'وینڈر کا نام',
  'Customer Name': 'کسٹمر کا نام',
  'Customer Phone': 'کسٹمر فون',
  'Customer Email': 'کسٹمر ای میل',
  'Inventory Item': 'انوینٹری آئٹم',
  'Movement Type': 'موومنٹ قسم',
  'Quantity Added': 'شامل شدہ مقدار',
  'Quantity Removed': 'نکالی گئی مقدار',
  'Invoice Number': 'انوائس نمبر',
  'Receipt Number': 'رسید نمبر',
  'Batch Number': 'بیچ نمبر',
  'Expiry Date': 'ایکسپائری تاریخ',
  'Storage Location': 'اسٹوریج مقام',
  'Unit Cost (PKR)': 'فی یونٹ لاگت (PKR)',
  'Amount Paid (PKR)': 'ادا شدہ رقم (PKR)',
  'Advance / Paid Amount (PKR)': 'ایڈوانس / ادا شدہ رقم (PKR)',
  'Advance / Received Amount (PKR)': 'ایڈوانس / وصول شدہ رقم (PKR)',
  'Payment Due Date': 'ادائیگی کی مقررہ تاریخ',
  'Paid To': 'ادائیگی وصول کنندہ',
  'Title': 'عنوان',
  'Monthly Salary (PKR)': 'ماہانہ تنخواہ (PKR)',
  'Gross Salary (PKR)': 'کل تنخواہ (PKR)',
  'Advance Deduction (PKR)': 'ایڈوانس کٹوتی (PKR)',
  'Paid Amount (PKR)': 'ادا شدہ رقم (PKR)',
  'Payment Date': 'ادائیگی تاریخ',
  'Joining Date': 'شمولیت تاریخ',
  'Emergency Contact': 'ایمرجنسی رابطہ',
  'CNIC Number': 'شناختی کارڈ نمبر',
  'CNIC Number (Optional)': 'شناختی کارڈ نمبر (اختیاری)',
  'Address (Optional)': 'پتہ (اختیاری)',
  'Email (Optional)': 'ای میل (اختیاری)',
  'Products Supplied': 'فراہم کردہ مصنوعات',
  'Payment Terms': 'ادائیگی شرائط',

  // Animals
  'Tag / ID': 'ٹیگ / آئی ڈی',
  Tag: 'ٹیگ',
  Breed: 'نسل',
  Gender: 'جنس',
  'Age (years)': 'عمر (سال)',
  Weight: 'وزن',
  'Weight (kg)': 'وزن (کلو)',
  Male: 'نر',
  Female: 'مادہ',
  Pregnant: 'حاملہ',
  Healthy: 'صحت مند',
  Sick: 'بیمار',
  Critical: 'تشویشناک',
  Recovering: 'بحال ہو رہا ہے',
  Sold: 'فروخت شدہ',
  Deceased: 'مردہ',
  'Total Animals': 'کل جانور',
  'Active Animals': 'فعال جانور',
  'Milking Eligible': 'دودھ کے لیے اہل',
  'Milk Trend': 'دودھ کا رجحان',
  'Animal Health': 'جانوروں کی صحت',
  'Sick / Critical': 'بیمار / تشویشناک',
  'Last 14 days': 'گزشتہ 14 دن',
  'Milk Quantity': 'دودھ کی مقدار',
  'Morning': 'صبح',
  'Evening': 'شام',
  'Shift': 'شفٹ',

  // Inventory, sales, expenses
  Stock: 'اسٹاک',
  'Low Stock': 'کم اسٹاک',
  'Out of Stock': 'اسٹاک ختم',
  'In Stock': 'اسٹاک میں',
  Feed: 'خوراک',
  Medicine: 'دوا',
  Equipment: 'آلات',
  Supplies: 'سامان',
  Other: 'دیگر',
  Cash: 'نقد',
  'Bank Transfer': 'بینک ٹرانسفر',
  COD: 'کیش آن ڈیلیوری',
  'Purchase Price (PKR)': 'خرید قیمت (PKR)',
  'Sale Price (PKR)': 'فروخت قیمت (PKR)',
  'Buyer / Customer': 'خریدار / کسٹمر',
  'Buyer Contact': 'خریدار رابطہ',
  'Sale Date': 'فروخت تاریخ',

  // Dashboard and reports
  'Net Profit': 'خالص منافع',
  Revenue: 'آمدنی',
  Profit: 'منافع',
  'All-time revenue less expenses': 'کل آمدنی میں سے اخراجات کم',
  'Delivered orders and animal sales': 'ڈیلیور شدہ آرڈرز اور جانوروں کی فروخت',
  unpaid: 'غیر ادا شدہ',
  active: 'فعال',
  inactive: 'غیر فعال',
  delivered: 'ڈیلیور شدہ',
  pending: 'زیر التوا',
  'pending orders': 'زیر التوا آرڈرز',
  'low stock': 'کم اسٹاک',
  'out of stock': 'اسٹاک ختم',
  'active deliveries': 'فعال ڈیلیوریز',
  'female animals': 'مادہ جانور',
  'overdue vaccinations': 'زیر التوا ویکسینیشنز',
  'Financial Pipeline': 'مالی پائپ لائن',
  'Recent months': 'حالیہ مہینے',
  'Priority Queue': 'ترجیحی قطار',
  'Items that need follow-up': 'وہ آئٹمز جن پر فالو اَپ چاہیے',
  'No urgent follow-ups right now.': 'اس وقت کوئی فوری فالو اَپ نہیں۔',
  'Owner View': 'مالک ویو',
  'Location-level revenue, cost, profit, herd, and milk performance.':
    'ہر مقام کی آمدنی، لاگت، منافع، ریوڑ اور دودھ کی کارکردگی۔',
  'Branch Follow-ups': 'برانچ فالو اَپس',
  'Top Branches': 'نمایاں برانچز',
  'Revenue, expenses, and profit': 'آمدنی، اخراجات اور منافع',
  'Branch Ranking': 'برانچ درجہ بندی',
  'Animals & Milk': 'جانور اور دودھ',
  'Herd health, eligibility, production, and vaccination pressure.':
    'ریوڑ کی صحت، اہلیت، پیداوار اور ویکسینیشن دباؤ۔',
  'Orders, Payments & Deliveries': 'آرڈرز، ادائیگیاں اور ڈیلیوریز',
  'Customer flow from order creation to collection and delivery.':
    'آرڈر بننے سے وصولی اور ڈیلیوری تک کسٹمر فلو۔',
  'Stock, Cost & Team': 'اسٹاک، لاگت اور ٹیم',
  'Inventory pressure, unpaid costs, attendance, payroll, and access.':
    'انوینٹری دباؤ، غیر ادا شدہ لاگت، حاضری، پے رول اور رسائی۔',
  'Users & Access': 'صارفین اور رسائی',
  'Login accounts separated from farm employee records.':
    'لاگ اِن اکاؤنٹس فارم ملازم ریکارڈز سے الگ ہیں۔',
  'Recent Operational Activity': 'حالیہ آپریشنل سرگرمی',
  'Latest records from the modules that usually need fast follow-up.':
    'وہ تازہ ریکارڈز جن پر عموماً فوری فالو اَپ چاہیے۔',
  'Upcoming Vaccinations': 'آنے والی ویکسینیشنز',
  'Recent Payments': 'حالیہ ادائیگیاں',
  'Recent Users': 'حالیہ صارفین',
  'Recent Orders': 'حالیہ آرڈرز',
  'Recent Deliveries': 'حالیہ ڈیلیوریز',
  'Recent Employees': 'حالیہ ملازمین',
  'Monthly Sales Value': 'ماہانہ سیلز ویلیو',
  'Monthly Sales Data': 'ماہانہ سیلز ڈیٹا',
  'Monthly Orders': 'ماہانہ آرڈرز',
  'Monthly Payments': 'ماہانہ ادائیگیاں',
  'Monthly Deliveries': 'ماہانہ ڈیلیوریز',
  'Payment collection and review': 'ادائیگی وصولی اور جائزہ',
  'Branch-wise operational and financial summary': 'برانچ وار آپریشنل اور مالی خلاصہ',
  'Workforce and payroll forecast': 'ورک فورس اور پے رول پیش گوئی',

  // Audited management-screen labels, hints, and messages
  'There are no records to display.': 'دکھانے کے لیے کوئی ریکارڈ نہیں۔',
  Age: 'عمر',
  Health: 'صحت',
  '📊 Overview': '📊 جائزہ',
  'Veterinarians / Doctors': 'ویٹرنری ڈاکٹرز',
  'Try again': 'دوبارہ کوشش کریں',
  'Due in 30 Days': '30 دن میں واجب الادا',
  'Required only when marking failed/canceled': 'صرف ناکام یا منسوخ نشان لگاتے وقت ضروری ہے',
  'Use when marking failed/canceled': 'ناکام یا منسوخ نشان لگاتے وقت استعمال کریں',
  'City, Area': 'شہر، علاقہ',
  'City, Country': 'شہر، ملک',
  Position: 'عہدہ',
  Department: 'شعبہ',
  Salary: 'تنخواہ',
  Joined: 'شمولیت',
  'Employee deactivated': 'ملازم غیر فعال کر دیا گیا',
  Gross: 'مجموعی',
  Advance: 'ایڈوانس',
  Due: 'واجب الادا',
  'This amount will be available for deduction in salary payment.':
    'یہ رقم تنخواہ کی ادائیگی میں کٹوتی کے لیے دستیاب ہوگی۔',
  'Amount (PKR)': 'رقم (PKR)',
  Expense: 'خرچ',
  'Start tracking your farm expenses.': 'اپنے فارم کے اخراجات ٹریک کرنا شروع کریں۔',
  'These numbers are estimated from recent completed months. They are planning values, not confirmed expenses.':
    'یہ اعداد حالیہ مکمل مہینوں سے تخمینی ہیں۔ یہ منصوبہ بندی کی ویلیوز ہیں، حتمی اخراجات نہیں۔',
  'These numbers are estimated from recent completed months. They are planning values, not confirmed sales.':
    'یہ اعداد حالیہ مکمل مہینوں سے تخمینی ہیں۔ یہ منصوبہ بندی کی ویلیوز ہیں، حتمی سیلز نہیں۔',
  Section: 'سیکشن',
  'Use if vendor is not registered yet': 'اگر وینڈر ابھی رجسٹر نہیں ہے تو استعمال کریں',
  'Use if vendor is not registered': 'اگر وینڈر رجسٹر نہیں ہے تو استعمال کریں',
  'Expiring Soon': 'جلد ختم ہونے والا',
  Item: 'آئٹم',
  Value: 'ویلیو',
  Expiring: 'ایکسپائر ہو رہا ہے',
  Cost: 'لاگت',
  'Wasted / Damaged': 'ضائع / خراب',
  'Payment Failed': 'ادائیگی ناکام',
  'Not uploaded': 'اپ لوڈ نہیں ہوا',
  'Export CSV': 'CSV ایکسپورٹ کریں',
  'Print PDF': 'PDF پرنٹ کریں',
  Order: 'آرڈر',
  'Verified Paid': 'تصدیق شدہ ادا شدہ',
  'Needs follow-up': 'فالو اَپ درکار',
  'or enter custom path': 'یا کسٹم پاتھ درج کریں',
  'Check the file path and make sure the file exists':
    'فائل پاتھ چیک کریں اور یقینی بنائیں کہ فائل موجود ہے',
  'Describe your product...': 'اپنی پروڈکٹ کی تفصیل لکھیں...',
  'Cannot be negative': 'منفی نہیں ہو سکتا',
  Rate: 'شرح',
  Late: 'تاخیر',
  'Department Payroll': 'شعبہ پے رول',
  'These numbers are estimated from recent completed months. They are planning values, not confirmed financial records.':
    'یہ اعداد حالیہ مکمل مہینوں سے تخمینی ہیں۔ یہ منصوبہ بندی کی ویلیوز ہیں، حتمی مالی ریکارڈ نہیں۔',
  'These are estimated planning values from recent completed months, not confirmed financial records.':
    'یہ حالیہ مکمل مہینوں سے تخمینی منصوبہ بندی کی ویلیوز ہیں، حتمی مالی ریکارڈ نہیں۔',
  'Same data used for CSV and PDF export': 'CSV اور PDF ایکسپورٹ کے لیے یہی ڈیٹا استعمال ہوتا ہے',
  'Same data used for CSV and PDF export.': 'CSV اور PDF ایکسپورٹ کے لیے یہی ڈیٹا استعمال ہوتا ہے۔',
  Metric: 'میٹرک',
  'Expenses Paid': 'ادا شدہ اخراجات',
  'Net Profit/Loss': 'خالص منافع/نقصان',
  'Inventory Movements': 'انوینٹری موومنٹس',
  'Last 10 Days': 'گزشتہ 10 دن',
  Quality: 'معیار',
  'Production totals by month': 'مہینے کے حساب سے پیداوار کا کل',
  'Order, payment, delivery, and rider status in one row.':
    'آرڈر، ادائیگی، ڈیلیوری اور رائیڈر کی حالت ایک قطار میں۔',
  'Last Activity': 'آخری سرگرمی',
  'Price (PKR)': 'قیمت (PKR)',
  'Auto-filled from animal': 'جانور سے خود بخود بھرا گیا',
  User: 'صارف',
  Sell: 'فروخت کریں',
  'Purchases from stock-in will appear here.': 'اسٹاک اِن سے خریداری یہاں نظر آئے گی۔',

  // Statuses
  Pending: 'زیر التوا',
  Confirmed: 'تصدیق شدہ',
  Processing: 'پروسیسنگ',
  Preparing: 'تیاری جاری',
  Shipped: 'بھیج دیا گیا',
  Delivered: 'ڈیلیور شدہ',
  Completed: 'مکمل',
  Cancelled: 'منسوخ',
  Canceled: 'منسوخ',
  Failed: 'ناکام',
  Refunded: 'رقم واپس',
  Paid: 'ادا شدہ',
  Unpaid: 'غیر ادا شدہ',
  Active: 'فعال',
  Inactive: 'غیر فعال',
  Present: 'حاضر',
  Absent: 'غیر حاضر',
  Leave: 'چھٹی',
  Terminated: 'ختم شدہ',
  Approved: 'منظور شدہ',
  Rejected: 'مسترد',
  Overdue: 'تاخیر شدہ',
  'In Transit': 'راستے میں',
  'Delivery Pending': 'ڈیلیوری زیر التوا',
  'Rider Assigned': 'رائیڈر مقرر',
  'Picked Up': 'اٹھا لیا گیا',
  Dispatched: 'روانہ',
});

const segmentTranslations = [
  ['manual bank transfer', 'دستی بینک ٹرانسفر'],
  ['bank transfer', 'بینک ٹرانسفر'],
  ['payment records', 'ادائیگی ریکارڈز'],
  ['delivery records', 'ڈیلیوری ریکارڈز'],
  ['salary records', 'تنخواہ ریکارڈز'],
  ['attendance records', 'حاضری ریکارڈز'],
  ['health records', 'صحت ریکارڈز'],
  ['vaccination records', 'ویکسینیشن ریکارڈز'],
  ['stock movements', 'اسٹاک موومنٹس'],
  ['purchase history', 'خریداری ہسٹری'],
  ['linked inventory', 'لنکڈ انوینٹری'],
  ['vendor expenses', 'وینڈر اخراجات'],
  ['open salary advances', 'اوپن تنخواہ ایڈوانسز'],
  ['employee salary rows', 'ملازم تنخواہ قطاریں'],
  ['payment status', 'ادائیگی حالت'],
  ['delivery status', 'ڈیلیوری حالت'],
  ['order status', 'آرڈر حالت'],
  ['verification status', 'تصدیق حالت'],
  ['bank review needed', 'بینک جائزہ درکار'],
  ['receipt review queue', 'رسید جائزہ قطار'],
  ['order operations', 'آرڈر آپریشنز'],
  ['branch performance', 'برانچ کارکردگی'],
  ['delivery performance', 'ڈیلیوری کارکردگی'],
  ['inventory value', 'انوینٹری ویلیو'],
  ['vendor payables', 'وینڈر واجبات'],
  ['profit and loss', 'منافع اور نقصان'],
  ['profit & loss', 'منافع اور نقصان'],
  ['profit or loss', 'منافع یا نقصان'],
  ['cash result', 'کیش نتیجہ'],
  ['cash flow', 'کیش فلو'],
  ['financial flow', 'مالی فلو'],
  ['financial breakdown', 'مالی تفصیل'],
  ['financial summary', 'مالی خلاصہ'],
  ['sales value', 'سیلز ویلیو'],
  ['sales due', 'سیلز واجب الادا'],
  ['received cash', 'وصول شدہ نقدی'],
  ['expense paid', 'ادا شدہ خرچ'],
  ['expense due', 'واجب الادا خرچ'],
  ['gross salary', 'مجموعی تنخواہ'],
  ['advance deducted', 'ایڈوانس کٹوتی'],
  ['net payable', 'خالص واجب الادا'],
  ['open advances', 'اوپن ایڈوانسز'],
  ['salary due', 'تنخواہ واجب الادا'],
  ['period payroll forecast', 'مدت کی پے رول پیش گوئی'],
  ['monthly profit and loss', 'ماہانہ منافع اور نقصان'],
  ['monthly financial flow', 'ماہانہ مالی فلو'],
  ['monthly expenses', 'ماہانہ اخراجات'],
  ['monthly salary', 'ماہانہ تنخواہ'],
  ['monthly sales', 'ماہانہ سیلز'],
  ['monthly data', 'ماہانہ ڈیٹا'],
  ['this month', 'اس مہینے'],
  ['last month', 'گزشتہ مہینہ'],
  ['next month forecast', 'اگلے مہینے کی پیش گوئی'],
  ['this year', 'اس سال'],
  ['last year', 'گزشتہ سال'],
  ['next year forecast', 'اگلے سال کی پیش گوئی'],
  ['daily production', 'روزانہ پیداوار'],
  ['shift production', 'شفٹ پیداوار'],
  ['quality production', 'معیار پیداوار'],
  ['production trend', 'پیداواری رجحان'],
  ['production days', 'پیداواری دن'],
  ['quality remarks', 'معیار ریمارکس'],
  ['quality grade', 'معیار گریڈ'],
  ['quantity liters', 'مقدار لیٹر'],
  ['average daily', 'روزانہ اوسط'],
  ['average l/day', 'اوسط لیٹر فی دن'],
  ['last recorded yield', 'آخری ریکارڈ شدہ پیداوار'],
  ['yield liters', 'پیداوار لیٹر'],
  ['livestock details', 'لائیو اسٹاک تفصیلات'],
  ['latest sync', 'تازہ ترین سنک'],
  ['scheduled date', 'شیڈول تاریخ'],
  ['health checks', 'صحت چیکس'],
  ['health status', 'صحت حالت'],
  ['animal tag', 'جانور ٹیگ'],
  ['animal name', 'جانور نام'],
  ['animal purchase', 'جانور خریداری'],
  ['animal sale', 'جانور فروخت'],
  ['purchase animal', 'جانور خریداری'],
  ['sell animal', 'جانور فروخت'],
  ['purchase price', 'خریداری قیمت'],
  ['sale price', 'فروخت قیمت'],
  ['purchase date', 'خریداری تاریخ'],
  ['purchase cost', 'خریداری لاگت'],
  ['purchase due', 'خریداری واجب الادا'],
  ['purchase paid', 'خریداری ادا شدہ'],
  ['seller vendor', 'فروخت کنندہ وینڈر'],
  ['seller party', 'فروخت کنندہ پارٹی'],
  ['seller contact', 'فروخت کنندہ رابطہ'],
  ['buyer name', 'خریدار نام'],
  ['receipt or reference number', 'رسید یا حوالہ نمبر'],
  ['bill or invoice number', 'بل یا انوائس نمبر'],
  ['partial advance paid', 'جزوی یا ایڈوانس ادا شدہ'],
  ['partial advance received', 'جزوی یا ایڈوانس وصول شدہ'],
  ['paid received', 'ادا یا وصول شدہ'],
  ['paid verified', 'ادا شدہ / تصدیق شدہ'],
  ['partial paid', 'جزوی ادا شدہ'],
  ['all methods', 'تمام طریقے'],
  ['all statuses', 'تمام حالات'],
  ['mark assigned', 'مقرر شدہ نشان لگائیں'],
  ['assign rider', 'رائیڈر مقرر کریں'],
  ['failed attempt', 'ناکام کوشش'],
  ['failed deliveries', 'ناکام ڈیلیوریز'],
  ['late deliveries', 'تاخیر شدہ ڈیلیوریز'],
  ['delivery rate', 'ڈیلیوری شرح'],
  ['success rate', 'کامیابی شرح'],
  ['rider performance', 'رائیڈر کارکردگی'],
  ['estimated delivery', 'متوقع ڈیلیوری'],
  ['actual delivery date', 'اصل ڈیلیوری تاریخ'],
  ['vehicle number', 'گاڑی نمبر'],
  ['issue reason', 'مسئلہ وجہ'],
  ['driver or rider name', 'ڈرائیور یا رائیڈر نام'],
  ['short delivery update', 'مختصر ڈیلیوری اپ ڈیٹ'],
  ['falls back to order phone', 'آرڈر فون استعمال ہوگا'],
  ['falls back to order email', 'آرڈر ای میل استعمال ہوگی'],
  ['falls back to order address', 'آرڈر پتہ استعمال ہوگا'],
  ['order objectid', 'آرڈر آبجیکٹ آئی ڈی'],
  ['order value', 'آرڈر ویلیو'],
  ['order confirmed', 'آرڈر تصدیق شدہ'],
  ['order placed', 'آرڈر دیا گیا'],
  ['order sync', 'آرڈر سنک'],
  ['missing payment records', 'غائب ادائیگی ریکارڈز'],
  ['missing delivery records', 'غائب ڈیلیوری ریکارڈز'],
  ['completed amount', 'مکمل شدہ رقم'],
  ['collection rate', 'وصولی شرح'],
  ['payment report', 'ادائیگی رپورٹ'],
  ['confirmed payments', 'تصدیق شدہ ادائیگیاں'],
  ['bank transfers need review', 'بینک ٹرانسفرز کو جائزہ چاہیے'],
  ['collect at delivery', 'ڈیلیوری پر وصول کریں'],
  ['failed refunded', 'ناکام / رقم واپس'],
  ['receipt reference', 'رسید حوالہ'],
  ['branch revenue', 'برانچ آمدنی'],
  ['branch profit', 'برانچ منافع'],
  ['branch data', 'برانچ ڈیٹا'],
  ['branch manager', 'برانچ مینیجر'],
  ['needs attention', 'توجہ درکار'],
  ['no branch', 'کوئی برانچ نہیں'],
  ['no branch all branches', 'کوئی برانچ نہیں، تمام برانچز'],
  ['deactivate branch', 'برانچ غیر فعال کریں'],
  ['deactivate employee', 'ملازم غیر فعال کریں'],
  ['employee status', 'ملازم حالت'],
  ['employee attendance', 'ملازم حاضری'],
  ['employee salary', 'ملازم تنخواہ'],
  ['employee report', 'ملازم رپورٹ'],
  ['attendance today', 'آج کی حاضری'],
  ['attendance rate', 'حاضری شرح'],
  ['attendance status', 'حاضری حالت'],
  ['check in', 'چیک اِن'],
  ['check out', 'چیک آؤٹ'],
  ['farm worker', 'فارم ورکر'],
  ['security guard', 'سکیورٹی گارڈ'],
  ['emergency contact', 'ایمرجنسی رابطہ'],
  ['emergency phone', 'ایمرجنسی فون'],
  ['user status', 'صارف حالت'],
  ['user roles', 'صارف کردار'],
  ['system user', 'سسٹم صارف'],
  ['storefront accounts', 'اسٹور فرنٹ اکاؤنٹس'],
  ['admin language', 'ایڈمن زبان'],
  ['toggle sidebar', 'سائیڈ بار ٹوگل کریں'],
  ['toggle mobile menu', 'موبائل مینو ٹوگل کریں'],
  ['mark all read', 'سب کو پڑھا ہوا نشان لگائیں'],
  ['public contact form', 'عوامی رابطہ فارم'],
  ['reply subject', 'جواب کا موضوع'],
  ['reply sent', 'جواب بھیجا گیا'],
  ['email accepted for delivery', 'ای میل ترسیل کے لیے قبول ہوگئی'],
  ['write your response', 'اپنا جواب لکھیں'],
  ['contact hero', 'رابطہ ہیرو'],
  ['contact cards', 'رابطہ کارڈز'],
  ['contact form text', 'رابطہ فارم متن'],
  ['contact call to action', 'رابطہ کال ٹو ایکشن'],
  ['support hero', 'سپورٹ ہیرو'],
  ['support faqs', 'سپورٹ سوالات'],
  ['support contact', 'سپورٹ رابطہ'],
  ['support policies', 'سپورٹ پالیسیاں'],
  ['payment instructions', 'ادائیگی ہدایات'],
  ['website content', 'ویب سائٹ مواد'],
  ['home hero', 'ہوم ہیرو'],
  ['home about section', 'ہوم اباؤٹ سیکشن'],
  ['home services', 'ہوم سروسز'],
  ['home call to action', 'ہوم کال ٹو ایکشن'],
  ['page title', 'صفحہ عنوان'],
  ['meta description', 'میٹا تفصیل'],
  ['seo page title', 'SEO صفحہ عنوان'],
  ['short search description', 'مختصر تلاش تفصیل'],
  ['editor draft', 'ایڈیٹر ڈرافٹ'],
  ['discard draft changes', 'ڈرافٹ تبدیلیاں ضائع کریں'],
  ['keep editing', 'ترمیم جاری رکھیں'],
  ['show manual bank transfer details', 'دستی بینک ٹرانسفر تفصیلات دکھائیں'],
  ['inventory status', 'انوینٹری حالت'],
  ['available stock', 'دستیاب اسٹاک'],
  ['current stock', 'موجودہ اسٹاک'],
  ['opening quantity', 'ابتدائی مقدار'],
  ['stock after', 'بعد کا اسٹاک'],
  ['stock value', 'اسٹاک ویلیو'],
  ['stock correction', 'اسٹاک تصحیح'],
  ['stock in', 'اسٹاک اِن'],
  ['stock out', 'اسٹاک آؤٹ'],
  ['used in farm', 'فارم میں استعمال شدہ'],
  ['wasted damaged', 'ضائع / خراب'],
  ['returned to vendor', 'وینڈر کو واپس'],
  ['purchase from vendor', 'وینڈر سے خریداری'],
  ['cost per unit', 'فی یونٹ لاگت'],
  ['unit cost', 'یونٹ لاگت'],
  ['item code', 'آئٹم کوڈ'],
  ['item name', 'آئٹم نام'],
  ['minimum stock', 'کم از کم اسٹاک'],
  ['reorder qty', 'ری آرڈر مقدار'],
  ['optional batch number', 'اختیاری بیچ نمبر'],
  ['optional invoice number', 'اختیاری انوائس نمبر'],
  ['storage location', 'اسٹوریج مقام'],
  ['where this stock is stored', 'یہ اسٹاک کہاں رکھا ہے'],
  ['purchase or correction notes', 'خریداری یا تصحیح نوٹس'],
  ['stock usage', 'اسٹاک استعمال'],
  ['inventory purchase flow', 'انوینٹری خریداری فلو'],
  ['audit trail', 'آڈٹ ٹریل'],
  ['product catalog', 'پروڈکٹ کیٹلاگ'],
  ['product name', 'پروڈکٹ نام'],
  ['available for ordering', 'آرڈر کے لیے دستیاب'],
  ['image not found', 'تصویر نہیں ملی'],
  ['place your image in', 'اپنی تصویر یہاں رکھیں'],
  ['expense by category', 'کیٹیگری کے حساب سے خرچ'],
  ['expense by source', 'سورس کے حساب سے خرچ'],
  ['expense distribution', 'خرچ تقسیم'],
  ['recent due expenses', 'حالیہ واجب الادا اخراجات'],
  ['vendor paid to', 'وینڈر / ادا کیا گیا'],
  ['record cost', 'لاگت ریکارڈ کریں'],
  ['vendor dues', 'وینڈر واجبات'],
  ['manual expenses', 'دستی اخراجات'],
  ['synced expenses', 'سنک شدہ اخراجات'],
  ['supplier name', 'سپلائر نام'],
  ['seller name', 'فروخت کنندہ نام'],
  ['company name', 'کمپنی نام'],
  ['person to contact', 'رابطہ شخص'],
  ['vendor notes', 'وینڈر نوٹس'],
  ['comma-separated list', 'کاما سے الگ فہرست'],
  ['cash 15 days credit', 'نقد، 15 دن کریڈٹ'],
  ['products listed', 'درج مصنوعات'],
  ['farm suppliers', 'فارم سپلائرز'],
  ['vendor details', 'وینڈر تفصیلات'],
  ['source', 'سورس'],
  ['storage', 'اسٹوریج'],
  ['expiry', 'ایکسپائری'],
  ['out', 'ختم'],
  ['low', 'کم'],
  ['medical', 'میڈیکل'],
  ['condition', 'حالت'],
  ['treatment', 'علاج'],
  ['vaccine', 'ویکسین'],
  ['vaccinations', 'ویکسینیشنز'],
  ['manufacturer', 'مینوفیکچرر'],
  ['symptoms', 'علامات'],
  ['diagnosis', 'تشخیص'],
  ['medicine name', 'دوا نام'],
  ['doctor phone', 'ڈاکٹر فون'],
  ['clinic hospital name', 'کلینک / ہسپتال نام'],
  ['veterinarians doctors', 'ویٹرنری ڈاکٹرز'],
  ['additional notes', 'اضافی نوٹس'],
  ['additional details', 'اضافی تفصیلات'],
  ['optional details', 'اختیاری تفصیلات'],
  ['optional note', 'اختیاری نوٹ'],
  ['optional contact number', 'اختیاری رابطہ نمبر'],
  ['reason for sale', 'فروخت کی وجہ'],
  ['recipient name', 'وصول کنندہ نام'],
  ['share', 'حصہ'],
  ['status share', 'حالت حصہ'],
  ['by category', 'کیٹیگری کے لحاظ سے'],
  ['category month', 'کیٹیگری / مہینہ'],
  ['category value', 'کیٹیگری ویلیو'],
  ['departments', 'ڈیپارٹمنٹس'],
  ['positions', 'پوزیشنز'],
  ['joined in period', 'مدت میں شامل ہوئے'],
  ['latest employee records', 'تازہ ترین ملازم ریکارڈز'],
  ['salary history', 'تنخواہ ہسٹری'],
  ['record advance', 'ایڈوانس ریکارڈ کریں'],
  ['remaining', 'باقی'],
  ['applied', 'لاگو شدہ'],
  ['advance salary', 'ایڈوانس تنخواہ'],
  ['advance deduction', 'ایڈوانس کٹوتی'],
  ['paid amount', 'ادا شدہ رقم'],
  ['net payable salary', 'خالص واجب الادا تنخواہ'],
  ['open advance balance', 'اوپن ایڈوانس بیلنس'],
  ['order payment records', 'آرڈر ادائیگی ریکارڈز'],
  ['linked order', 'لنکڈ آرڈر'],
  ['rider delivery count', 'رائیڈر ڈیلیوری تعداد'],
  ['delivery count', 'ڈیلیوری تعداد'],
  ['failed deliveries', 'ناکام ڈیلیوریز'],
  ['payment updated and order synced', 'ادائیگی اپ ڈیٹ اور آرڈر سنک ہوگیا'],
  ['updating status', 'حالت اپ ڈیٹ ہو رہی ہے'],
  ['image', 'تصویر'],
  ['notifications', 'اطلاعات'],
  ['collections', 'وصولیاں'],
  ['customers', 'کسٹمرز'],
  ['managers', 'مینیجرز'],
  ['operations', 'آپریشنز'],
  ['issues', 'مسائل'],
  ['priority', 'ترجیح'],
  ['preview', 'پری ویو'],
  ['positive', 'مثبت'],
  ['success', 'کامیابی'],
  ['ready', 'تیار'],
  ['new', 'نیا'],
  ['read', 'پڑھا ہوا'],
  ['unread', 'نیا'],
  ['replied', 'جواب دیا گیا'],
  ['reference', 'حوالہ'],
  ['received', 'وصول شدہ'],
  ['purchased', 'خریداری'],
  ['party', 'پارٹی'],
  ['partial', 'جزوی'],
  ['cheque', 'چیک'],
  ['card', 'کارڈ'],
  ['transport', 'ٹرانسپورٹ'],
  ['utilities', 'یوٹیلٹیز'],
  ['maintenance', 'مینٹیننس'],
  ['administration', 'ایڈمنسٹریشن'],
  ['dairy', 'ڈیری'],
  ['livestock', 'لائیو اسٹاک'],
  ['milker', 'دودھ دوہنے والا'],
  ['driver', 'ڈرائیور'],
  ['accountant', 'اکاؤنٹنٹ'],
  ['cleaner', 'صفائی ورکر'],
  ['veterinarian', 'ویٹرنری ڈاکٹر'],
  ['january', 'جنوری'],
  ['february', 'فروری'],
  ['march', 'مارچ'],
  ['april', 'اپریل'],
  ['may', 'مئی'],
  ['june', 'جون'],
  ['july', 'جولائی'],
  ['august', 'اگست'],
  ['september', 'ستمبر'],
  ['october', 'اکتوبر'],
  ['november', 'نومبر'],
  ['december', 'دسمبر'],
  ['liters', 'لیٹر'],
  ['grade a', 'گریڈ A'],
  ['grade b', 'گریڈ B'],
  ['grade c', 'گریڈ C'],
  ['csv', 'CSV'],
  ['pdf', 'PDF'],
  ['sick or critical', 'بیمار یا تشویشناک'],
  ['out of stock', 'اسٹاک ختم'],
  ['low stock', 'کم اسٹاک'],
  ['active deliveries', 'فعال ڈیلیوریز'],
  ['pending orders', 'زیر التوا آرڈرز'],
  ['female animals', 'مادہ جانور'],
  ['active animals', 'فعال جانور'],
  ['total animals', 'کل جانور'],
  ['overdue vaccinations', 'تاخیر شدہ ویکسینیشنز'],
  ['record counts', 'ریکارڈ گنتی'],
  ['delivered orders', 'ڈیلیور شدہ آرڈرز'],
  ['cancelled orders', 'منسوخ آرڈرز'],
  ['pending payment amounts', 'زیر التوا ادائیگی رقوم'],
  ['employee count', 'ملازمین کی تعداد'],
  ['monthly payroll', 'ماہانہ پے رول'],
  ['No location', 'کوئی مقام نہیں'],
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
  ['pending', 'زیر التوا'],
  ['delivered', 'ڈیلیور شدہ'],
  ['healthy', 'صحت مند'],
  ['recovering', 'بحال ہو رہا ہے'],
  ['absent', 'غیر حاضر'],
  ['leave', 'چھٹی'],
  ['items', 'آئٹمز'],
  ['entries', 'اندراجات'],
  ['orders', 'آرڈرز'],
  ['animals', 'جانور'],
  ['milk', 'دودھ'],
  ['daily avg', 'روزانہ اوسط'],
  ['completion', 'تکمیل'],
  ['total', 'کل'],
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const normalizeAdminLanguage = (language) => (
  SUPPORTED_ADMIN_LANGUAGES.includes(language) ? language : DEFAULT_ADMIN_LANGUAGE
);

const normalizeText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

const preserveOuterWhitespace = (original, translated) => {
  const source = String(original ?? '');
  const leading = source.match(/^\s*/)?.[0] || '';
  const trailing = source.match(/\s*$/)?.[0] || '';
  return `${leading}${translated}${trailing}`;
};

const toTitleCase = (value) => normalizeText(value)
  .replace(/[_-]+/g, ' ')
  .replace(/\b\w/g, (char) => char.toUpperCase());

const translatePattern = (text) => {
  let match = text.match(/^Showing\s+(.+?)\s+of\s+(.+)$/i);
  if (match) return `کل ${match[2]} میں سے ${match[1]} دکھائے جا رہے ہیں`;

  match = text.match(/^((?:\+|➕|✏️|🏥|💉|📊)\s*)(.+)$/u);
  if (match) return `${match[1]}${translateAdminText(match[2], 'ur')}`;

  match = text.match(/^(.+?)\s+\*$/);
  if (match) return `${translateAdminText(match[1], 'ur')} *`;

  match = text.match(/^(.+?)\.{3}$/);
  if (match) return `${translateAdminText(match[1], 'ur')}...`;

  if (text.includes(' / ')) {
    return text.split(' / ').map((part) => translateAdminText(part, 'ur')).join(' / ');
  }

  match = text.match(/^e\.g[.,]?\s*(.+)$/i);
  if (match) return `مثلاً ${translateAdminText(match[1], 'ur')}`;

  match = text.match(/^Select\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} منتخب کریں`;

  match = text.match(/^Search\s+by\s+(.+?)\.{0,3}$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} سے تلاش کریں...`;

  match = text.match(/^Search\s+(.+?)\.{0,3}$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} تلاش کریں...`;

  match = text.match(/^(.+?)\s+is required$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} درکار ہے`;

  match = text.match(/^Invalid\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} درست نہیں`;

  match = text.match(/^Failed to load\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} لوڈ نہیں ہو سکا`;

  match = text.match(/^Failed to\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} کرنے میں ناکامی`;

  match = text.match(/^No\s+(.+?)\s+Found\.?$/i);
  if (match) return `کوئی ${translateAdminText(match[1], 'ur')} نہیں ملا`;

  match = text.match(/^No\s+(.+?)\s+yet\.?$/i);
  if (match) return `ابھی کوئی ${translateAdminText(match[1], 'ur')} نہیں`;

  match = text.match(/^No\s+(.+?)$/i);
  if (match) return `کوئی ${translateAdminText(match[1], 'ur')} نہیں`;

  match = text.match(/^Add\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} شامل کریں`;

  match = text.match(/^Edit\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} میں ترمیم کریں`;

  match = text.match(/^Delete\s+(.+)\?*$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} حذف کریں؟`;

  match = text.match(/^Update\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} اپ ڈیٹ کریں`;

  match = text.match(/^Manage\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} منظم کریں`;

  match = text.match(/^Track\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} ٹریک کریں`;

  match = text.match(/^Record\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} ریکارڈ کریں`;

  match = text.match(/^Register\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} رجسٹر کریں`;

  match = text.match(/^Create\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} بنائیں`;

  match = text.match(/^Loading\s+(.+?)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} لوڈ ہو رہا ہے`;

  match = text.match(/^(.+?)\s+added successfully!?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} کامیابی سے شامل ہو گیا`;

  match = text.match(/^(.+?)\s+added!?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} شامل ہو گیا`;

  match = text.match(/^(.+?)\s+updated successfully!?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} کامیابی سے اپ ڈیٹ ہو گیا`;

  match = text.match(/^(.+?)\s+updated!?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} اپ ڈیٹ ہو گیا`;

  match = text.match(/^(.+?)\s+deleted!?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} حذف ہو گیا`;

  match = text.match(/^(.+?)\s+recorded!?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} ریکارڈ ہو گیا`;

  match = text.match(/^(.+?)\s+marked successfully!?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} کامیابی سے لگ گئی`;

  match = text.match(/^(.+?)\s+not found$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} نہیں ملا`;

  match = text.match(/^(.+?)\s+will be permanently removed\.?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} مستقل طور پر حذف ہو جائے گا`;

  match = text.match(/^This\s+(.+?)\s+will be permanently removed\.?$/i);
  if (match) return `یہ ${translateAdminText(match[1], 'ur')} مستقل طور پر حذف ہو جائے گا`;

  match = text.match(/^Start by\s+(.+?)\.?$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} سے شروع کریں`;

  match = text.match(/^Please\s+(.+)$/i);
  if (match) return `براہ کرم ${translateAdminText(match[1], 'ur')}`;

  match = text.match(/^(.+?)\s+cannot be greater than\s+(.+)$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} ${translateAdminText(match[2], 'ur')} سے زیادہ نہیں ہو سکتا`;

  match = text.match(/^(.+?)\s+cannot be negative$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} منفی نہیں ہو سکتا`;

  match = text.match(/^(.+?)\s+must be positive$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} مثبت ہونا چاہیے`;

  match = text.match(/^Must be at least\s+(.+)$/i);
  if (match) return `کم از کم ${match[1]} ہونا چاہیے`;

  match = text.match(/^(.+?)\s+Report$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} رپورٹ`;

  match = text.match(/^(.+?)\s+Status$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} حالت`;

  match = text.match(/^(.+?)\s+Value$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} ویلیو`;

  match = text.match(/^(.+?)\s+Rate$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} شرح`;

  match = text.match(/^(.+?)\s+Data$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} ڈیٹا`;

  match = text.match(/^(.+?)\s+Details$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} تفصیلات`;

  match = text.match(/^(.+?)\s+Date$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} تاریخ`;

  match = text.match(/^(.+?)\s+Amount$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} رقم`;

  match = text.match(/^(.+?)\s+Cost$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} لاگت`;

  match = text.match(/^(.+?)\s+Price$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} قیمت`;

  match = text.match(/^(.+?)\s+Number$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} نمبر`;

  match = text.match(/^(.+?)\s+Name$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} نام`;

  match = text.match(/^(.+?)\s+Due$/i);
  if (match) return `${translateAdminText(match[1], 'ur')} واجب الادا`;

  return text;
};

const replaceKnownSegments = (text) => {
  let result = text;

  for (const [source, target] of segmentTranslations) {
    result = result.replace(new RegExp(`\\b${escapeRegex(source)}\\b`, 'gi'), target);
  }

  return result;
};

export const translateAdminText = (value, language = DEFAULT_ADMIN_LANGUAGE) => {
  if (language !== 'ur' || value === null || value === undefined) return value;

  const original = String(value);
  const clean = normalizeText(original);
  if (!clean || !/[A-Za-z]/.test(clean)) return value;

  const exact = adminUrdu[clean] || adminUrdu[toTitleCase(clean)];
  if (exact) return preserveOuterWhitespace(original, exact);

  const customerTranslated = translateCustomerText(clean, 'ur');
  if (customerTranslated !== clean) return preserveOuterWhitespace(original, customerTranslated);

  const patterned = translatePattern(clean);
  if (patterned !== clean) return preserveOuterWhitespace(original, patterned);

  const segmented = replaceKnownSegments(clean);
  if (segmented !== clean) return preserveOuterWhitespace(original, segmented);

  return value;
};

export const translateAdminStatus = (status, language = DEFAULT_ADMIN_LANGUAGE) => {
  if (language !== 'ur') return status;
  const clean = toTitleCase(status);
  return adminUrdu[clean] || adminUrdu[normalizeText(status)] || status;
};

export const adminTranslationKeys = Object.keys(adminUrdu);

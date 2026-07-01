/**
 * Role Permissions Configuration
 * Defines access control for Owner and Manager admin roles
 * Admin roles use /admin/ prefixed routes (separate admin panel)
 */

// Route permissions by role
export const rolePermissions = {
  owner: {
    label: 'Owner',
    allowedRoutes: [
      '/admin/dashboard', '/admin/animals', '/admin/inventory', '/admin/sales',
      '/admin/expenses', '/admin/orders', '/admin/payments', '/admin/users', '/admin/vendors', '/admin/reports',
      '/admin/products', '/admin/branches', '/admin/deliveries',
      '/admin/employees', '/admin/attendance', '/admin/salary', '/admin/website-content', '/admin/inquiries',
      '/admin/change-password',
    ],
  },
  manager: {
    label: 'Manager',
    allowedRoutes: [
      '/admin/dashboard', '/admin/animals', '/admin/inventory', '/admin/sales',
      '/admin/expenses', '/admin/vendors', '/admin/orders', '/admin/payments', '/admin/products',
      '/admin/reports', '/admin/deliveries',
      '/admin/employees', '/admin/attendance', '/admin/salary', '/admin/inquiries',
      '/admin/change-password',
    ],
    deniedRoutes: [
      '/admin/salary/add',
      '/admin/salary/edit',
      '/admin/users',
      '/admin/branches',
    ],
  },
};

/**
 * Check if a role has permission to access a given route
 */
export const hasPermission = (role, route) => {
  const perms = rolePermissions[role];
  if (!perms) return false;
  if (perms.deniedRoutes?.some((r) => route.startsWith(r))) return false;
  return perms.allowedRoutes.some((r) => route.startsWith(r));
};

export default rolePermissions;

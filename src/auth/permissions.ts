/** Roles disponibles en el mock. */
export const ROLES = ['admin', 'admin-user', 'admin-products'] as const;
export type Role = (typeof ROLES)[number];

/** Permisos atomicos: `<dominio>:<accion>`. */
export type Permission =
  | 'user:read'
  | 'user:create'
  | 'user:update'
  | 'user:delete'
  | 'product:read'
  | 'product:create'
  | 'product:update'
  | 'product:delete';

const USER_PERMISSIONS: Permission[] = ['user:read', 'user:create', 'user:update', 'user:delete'];
const PRODUCT_PERMISSIONS: Permission[] = [
  'product:read',
  'product:create',
  'product:update',
  'product:delete',
];

/**
 * Mapa rol -> permisos.
 * - `admin`: controla todo (usuarios y productos).
 * - `admin-user`: solo el dominio de usuarios.
 * - `admin-products`: solo el dominio de productos.
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: [...USER_PERMISSIONS, ...PRODUCT_PERMISSIONS],
  'admin-user': [...USER_PERMISSIONS],
  'admin-products': [...PRODUCT_PERMISSIONS],
};

export const permissionsForRole = (role: Role): Permission[] => ROLE_PERMISSIONS[role] ?? [];

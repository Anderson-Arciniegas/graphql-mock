import type { Role } from './permissions';

export interface Account {
  readonly id: string;
  readonly email: string;
  readonly password: string;
  readonly name: string;
  readonly role: Role;
}

/**
 * Cuentas predefinidas para el mock. Una por cada rol.
 * Las contrasenas estan en claro a proposito: es un servidor de pruebas.
 */
export const ACCOUNTS: readonly Account[] = [
  {
    id: 'usr-admin',
    email: 'admin@example.com',
    password: 'admin123',
    name: 'Admin General',
    role: 'admin',
  },
  {
    id: 'usr-admin-user',
    email: 'users.admin@example.com',
    password: 'users123',
    name: 'Admin de Usuarios',
    role: 'admin-user',
  },
  {
    id: 'usr-admin-products',
    email: 'products.admin@example.com',
    password: 'products123',
    name: 'Admin de Productos',
    role: 'admin-products',
  },
];

export const findAccountByCredentials = (email: string, password: string): Account | undefined =>
  ACCOUNTS.find(
    (account) => account.email.toLowerCase() === email.trim().toLowerCase() && account.password === password,
  );

export const findAccountById = (id: string): Account | undefined =>
  ACCOUNTS.find((account) => account.id === id);

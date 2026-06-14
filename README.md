# Mock GraphQL API

Servidor **mock de GraphQL** para que los frontends sigan trabajando mientras las APIs reales no estan listas.

Construido con [GraphQL Yoga](https://the-guild.dev/graphql/yoga-server) + [GraphQL Tools Mocking](https://the-guild.dev/graphql/tools/docs/mocking). A diferencia de un mock REST, aqui la **seleccion de campos, alias y fragments de GraphQL funcionan de forma nativa**: cada frontend pide solo lo que necesita y el servidor autorrellena las respuestas con datos de prueba realistas y del tipo correcto (via [Faker](https://fakerjs.dev/)).

## Caracteristicas

- **Datos realistas y tipados**: cada campo se rellena segun su tipo (nombres, emails, precios, fechas...).
- **Estado en memoria (`MockStore`)**: pedir el mismo `id` devuelve siempre los mismos datos y las relaciones son consistentes. Las mutations persisten durante la vida del proceso.
- **Configuracion trivial**: agregar un endpoint = crear un `.graphql` y (opcional) un `.mocks.ts`. Se cargan solos.
- **GraphiQL integrado** para explorar y probar desde el navegador.

## Requisitos

- Node.js >= 20

## Instalacion

```bash
pnpm install
```

## Uso

```bash
# Desarrollo (recarga en caliente al editar esquemas o mocks)
pnpm dev

# Arranque normal
pnpm start

# Verificacion de tipos
pnpm typecheck
```

Por defecto el servidor queda en `http://localhost:4000/graphql`. Abre esa URL en el navegador para usar **GraphiQL**.

### Configuracion (variables de entorno)

Copia `.env.example` a `.env` y ajusta lo que necesites:

| Variable     | Por defecto | Descripcion                                                        |
| ------------ | ----------- | ------------------------------------------------------------------ |
| `PORT`       | `4000`      | Puerto del servidor.                                               |
| `HOST`       | `0.0.0.0`   | Host de escucha (`0.0.0.0` acepta conexiones de la red local).     |
| `FAKER_SEED` | _(vacio)_   | Semilla de Faker. Si se define, genera siempre los mismos datos.   |

> Nota: el proyecto no carga `.env` automaticamente. Define las variables en tu entorno/terminal, o cargalas con la opcion `--env-file` de Node si lo prefieres.

## Autenticacion, roles y permisos

Todas las operaciones **excepto `login`, `refreshToken` y `health`/`ping`** exigen enviar el access token como `Authorization: Bearer <accessToken>`. Si falta o es invalido, la respuesta es un error con codigo `UNAUTHENTICATED`; si el token es valido pero al rol le falta el permiso, el codigo es `FORBIDDEN`.

### Cuentas predefinidas

| Email                       | Password      | Rol              | Alcance              |
| --------------------------- | ------------- | ---------------- | -------------------- |
| `admin@example.com`         | `admin123`    | `admin`          | Usuarios y productos |
| `users.admin@example.com`   | `users123`    | `admin-user`     | Solo usuarios        |
| `products.admin@example.com`| `products123` | `admin-products` | Solo productos       |

### Permisos por rol

| Permiso          | `admin` | `admin-user` | `admin-products` |
| ---------------- | :-----: | :----------: | :--------------: |
| `user:read`      |   si    |     si       |       no         |
| `user:create`    |   si    |     si       |       no         |
| `user:update`    |   si    |     si       |       no         |
| `user:delete`    |   si    |     si       |       no         |
| `product:read`   |   si    |     no       |       si         |
| `product:create` |   si    |     no       |       si         |
| `product:update` |   si    |     no       |       si         |
| `product:delete` |   si    |     no       |       si         |

### Flujo de uso

1. **Login** (publico) para obtener los tokens:

```graphql
mutation {
  login(input: { email: "admin@example.com", password: "admin123" }) {
    tokenType   # "Bearer"
    accessToken
    refreshToken
    expiresIn   # segundos de vigencia del accessToken
    user { id email role permissions }
  }
}
```

2. **Llama a endpoints protegidos** enviando el header:

```
Authorization: Bearer <accessToken>
```

En GraphiQL: pestana inferior "Headers" y pega `{ "Authorization": "Bearer <accessToken>" }`.

3. **Renueva** el access token cuando expire usando el refresh token (publico):

```graphql
mutation {
  refreshToken(refreshToken: "<refreshToken>") {
    accessToken
    refreshToken
    expiresIn
  }
}
```

4. **Usuario actual** (protegido):

```graphql
query {
  me { id email role permissions }
}
```

> Los tokens son JWT (HS256) firmados con `JWT_SECRET`. Configura `JWT_SECRET`, `ACCESS_TOKEN_TTL_SECONDS` y `REFRESH_TOKEN_TTL_SECONDS` por entorno (ver `.env.example`). Para proteger un endpoint nuevo, usa `requireAuth(context)` o `requirePermission(context, '<dominio>:<accion>')` de `src/auth/context.ts` dentro de su resolver.

## Ejemplos de consultas

> Recuerda: estas operaciones requieren el header `Authorization: Bearer <accessToken>` obtenido en el login.


Seleccion parcial de campos (pide solo lo que te interesa):

```graphql
query {
  user(id: "u-1") {
    id
    name
    email
  }
}
```

Listas:

```graphql
query {
  products(limit: 3) {
    id
    name
    price
    currency
    owner {
      id
      name
    }
  }
}
```

Mutation + persistencia en memoria (crea y luego lee el mismo id):

```graphql
mutation {
  createUser(input: { name: "Ada Lovelace", email: "ada@example.com", role: ADMIN }) {
    id
    name
    role
  }
}
```

```graphql
# Usa el id devuelto arriba: la respuesta sera consistente con lo creado.
query {
  user(id: "<ID-DEVUELTO>") {
    name
    email
    role
  }
}
```

## Como agregar un endpoint nuevo

Cada dominio se compone de dos piezas que se cargan automaticamente. Para un dominio `order`:

1. **Define el esquema** en `src/schema/order.graphql`. Usa `extend type Query` / `extend type Mutation` para sumar operaciones al esquema base:

```graphql
type Order {
  id: ID!
  total: Float!
  createdAt: DateTime!
}

extend type Query {
  order(id: ID!): Order
  orders(limit: Int = 10): [Order!]!
}
```

2. **Define los mocks y resolvers** en `src/domains/order.mocks.ts`:

```ts
import { faker } from '@faker-js/faker';
import { defineDomain } from '../lib/register-mock';

export default defineDomain({
  mocks: {
    Order: () => ({
      total: Number(faker.commerce.price()),
      createdAt: faker.date.recent().toISOString(),
    }),
  },
  resolvers: (store) => ({
    Query: {
      order: (_root, { id }: { id: string }) => store.get('Order', id),
      orders: (_root, { limit }: { limit: number }) =>
        Array.from({ length: limit }, () => store.get('Order', faker.string.uuid())),
    },
  }),
});
```

3. Listo. Con `npm run dev`, el servidor recarga y el endpoint ya esta disponible.

> `resolvers` es opcional: si solo defines `mocks`, GraphQL Tools resuelve las queries automaticamente con datos aleatorios. Usa `resolvers` cuando necesites estado (consistencia por `id`, mutations que persisten, relaciones controladas).

## Estructura del proyecto

```
src/
├── index.ts              # arranque del servidor HTTP
├── server.ts             # construye Yoga + schema + mocks + MockStore
├── config.ts             # lee variables de entorno
├── auth/                 # login, JWT, roles y permisos
│   ├── accounts.ts        # cuentas predefinidas
│   ├── permissions.ts     # roles -> permisos
│   ├── tokens.ts          # firmar/verificar access y refresh (jose)
│   └── context.ts         # buildContext + guards (requireAuth/requirePermission)
├── lib/
│   ├── load-schema.ts     # fusiona automaticamente los *.graphql
│   ├── load-mocks.ts      # fusiona automaticamente los *.mocks.ts
│   ├── register-mock.ts   # helper de tipos para declarar un dominio
│   └── validate.ts        # validaciones reutilizables (requireId)
├── schema/               # SDL por dominio (*.graphql)
│   ├── base.graphql
│   ├── auth.graphql
│   ├── user.graphql
│   └── product.graphql
└── domains/              # mocks + resolvers por dominio (*.mocks.ts)
    ├── base.mocks.ts
    ├── auth.mocks.ts
    ├── user.mocks.ts
    └── product.mocks.ts
```

## Dependencias y por que

| Paquete                                          | Para que                                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `graphql-yoga`                                   | Servidor HTTP GraphQL con GraphiQL integrado.                                            |
| `graphql`                                        | Peer dependency obligatoria del ecosistema.                                              |
| `@graphql-tools/mock`                            | Motor de mocking por tipos + `MockStore` (estado y consistencia).                        |
| `@graphql-tools/schema`                          | `makeExecutableSchema` para construir el schema antes de mockearlo.                      |
| `@graphql-tools/load-files` + `@graphql-tools/merge` | Cargan y fusionan automaticamente los `.graphql` y los resolvers por dominio.        |
| `@graphql-tools/utils`                           | Tipos compartidos (`IResolvers`) usados al declarar dominios.                            |
| `@faker-js/faker`                                | Genera datos de prueba realistas y coherentes con cada tipo.                            |
| `jose`                                           | Firma y verifica los JWT (access/refresh). ESM-nativo, sin paquete de tipos aparte.     |
| `typescript`, `tsx`, `@types/node` (dev)         | Tipado estricto y ejecucion/recarga en caliente de TypeScript sin paso de build.        |

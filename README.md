# Full Stack Open — Part 8 (`fs-graphql`)

GraphQL library application built with **Apollo Server 5**, **Express 5**, **graphql-ws**, **Mongoose/MongoDB**, **React 19**, **Vite**, and **Apollo Client 4**.

## Repository Structure

- `library-backend/` — GraphQL HTTP & WebSocket API (`ApolloServer` + `graphql-ws` + Mongoose)
- `library-frontend/` — React + Vite SPA with Apollo Client cache updates and real-time subscriptions
- `tests-chapter4/` — Backend GraphQL query and mutation integration tests (`node --test` + `mongodb-memory-server`)
- `tests-chapter5/` — End-to-end Playwright tests for authentication, book creation, author editing, genre filtering, and recommendations
- `tests-chapter6/` — End-to-end Playwright tests for fragments, `altAuthors`, and real-time `bookAdded` WebSocket subscriptions
- `.github/workflows/` — GitHub Actions CI workflows (`test-chapter4.yml`, `test-chapter5.yml`, `test-chapter6.yml`)

## GraphQL Schema & Operations

### Types

- `Book`: `title: String!`, `published: Int!`, `author: Author!`, `genres: [String!]!`, `id: ID!`
- `Author`: `name: String!`, `id: ID!`, `born: Int`, `bookCount: Int!`
- `User`: `username: String!`, `favoriteGenre: String!`, `id: ID!`
- `Token`: `value: String!`

### Queries

- `bookCount: Int!` — Total number of books
- `authorCount: Int!` — Total number of authors
- `allBooks(author: String, genre: String): [Book!]!` — List books with optional author/genre filters
- `allAuthors: [Author!]!` — List all authors with aggregated `bookCount`
- `altAuthors: [Author!]!` — List all authors with precomputed `bookCount`
- `me: User` — Currently authenticated user (or `null`)

### Mutations

- `addBook(title: String!, author: String!, published: Int!, genres: [String!]!): Book!` *(authenticated)*
- `editAuthor(name: String!, setBornTo: Int!): Author` *(authenticated)*
- `createUser(username: String!, favoriteGenre: String!): User`
- `login(username: String!, password: String!): Token`
- `_resetDatabase: Boolean` *(available only when `NODE_ENV=test`)*

### Subscriptions

- `bookAdded: Book!` — Real-time notification when a book is created

## Environment Variables

### Backend (`library-backend`)

| Variable | Default | Description |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://localhost:27017/library` | MongoDB connection URI |
| `JWT_SECRET` | `development-secret` (dev/test only) | Secret used to sign and verify JWTs (**required** when `NODE_ENV=production`) |
| `JWT_EXPIRES_IN` | `24h` | JWT token expiration duration |
| `PORT` | `4000` | HTTP and WebSocket server port |
| `NODE_ENV` | — | Set to `production` for strict secret checks, or `test` to enable `_resetDatabase` |
| `CORS_ORIGIN` | `*` (default `cors()`) | Comma-separated allowed origins for HTTP requests |
| `DEMO_USER_PASSWORD` | `secret` | Fallback demo password for seeded users without a `passwordHash` |

### Frontend (`library-frontend`)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_GRAPHQL_URL` | `http://localhost:4000` | GraphQL HTTP endpoint |
| `VITE_GRAPHQL_WS_URL` | `ws://localhost:4000` | GraphQL WebSocket (`graphql-ws`) endpoint |

## Development

Install dependencies in each package:

```bash
npm ci --prefix library-backend
npm ci --prefix library-frontend
```

Start the backend and frontend in separate terminals:

```bash
# Backend (requires a running MongoDB instance)
npm --prefix library-backend run dev

# Frontend (http://localhost:5173)
npm --prefix library-frontend run dev
```

Build and lint the frontend:

```bash
npm --prefix library-frontend run lint
npm --prefix library-frontend run build
```

## Testing

Each test suite manages its own ephemeral `mongodb-memory-server` instance:

```bash
# Chapter 4: Backend integration tests
npm ci --prefix tests-chapter4
npm --prefix tests-chapter4 test

# Chapter 5: Playwright E2E tests
npm ci --prefix tests-chapter5
npx --prefix tests-chapter5 playwright install chromium --with-deps
npm --prefix tests-chapter5 test

# Chapter 6: Playwright E2E subscription tests
npm ci --prefix tests-chapter6
npx --prefix tests-chapter6 playwright install chromium --with-deps
npm --prefix tests-chapter6 test
```

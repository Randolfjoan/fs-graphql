import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { setContext } from '@apollo/client/link/context'
import { ErrorLink } from '@apollo/client/link/error'
import {
  CombinedGraphQLErrors,
  CombinedProtocolErrors,
} from '@apollo/client/errors'
import { GraphQLWsLink } from '@apollo/client/link/subscriptions'
import { getMainDefinition } from '@apollo/client/utilities'
import { createClient } from 'graphql-ws'
import { getStoredToken } from './utils/storage'

const GRAPHQL_HTTP_URL =
  import.meta.env.VITE_GRAPHQL_URL || 'http://localhost:4000'
const GRAPHQL_WS_URL =
  import.meta.env.VITE_GRAPHQL_WS_URL || 'ws://localhost:4000'

const httpLink = new HttpLink({ uri: GRAPHQL_HTTP_URL })

const authLink = setContext((_, { headers }) => {
  const token = getStoredToken()
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    },
  }
})

const errorLink = new ErrorLink(({ error }) => {
  if (CombinedGraphQLErrors.is(error)) {
    for (const gqlError of error.errors) {
      console.warn('[GraphQL error]:', gqlError.message)
    }
  } else if (CombinedProtocolErrors.is(error)) {
    for (const protocolError of error.errors) {
      console.warn('[Protocol error]:', protocolError.message)
    }
  } else {
    console.warn('[Network error]:', error?.message || error)
  }
})

const wsLink = new GraphQLWsLink(
  createClient({
    url: GRAPHQL_WS_URL,
    lazy: true,
    retryAttempts: 5,
    connectionParams: () => {
      const token = getStoredToken()
      return token ? { authorization: `Bearer ${token}` } : {}
    },
  }),
)

const splitLink = ApolloLink.split(
  ({ query }) => {
    const definition = getMainDefinition(query)
    return (
      definition.kind === 'OperationDefinition' &&
      definition.operation === 'subscription'
    )
  },
  wsLink,
  authLink.concat(httpLink),
)

const client = new ApolloClient({
  link: ApolloLink.from([errorLink, splitLink]),
  cache: new InMemoryCache(),
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ApolloProvider client={client}>
      <App />
    </ApolloProvider>
  </StrictMode>,
)

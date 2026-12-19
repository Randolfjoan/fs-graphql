const { ApolloServer } = require('@apollo/server')
const { expressMiddleware } = require('@as-integrations/express5')
const {
  ApolloServerPluginDrainHttpServer,
} = require('@apollo/server/plugin/drainHttpServer')
const { makeExecutableSchema } = require('@graphql-tools/schema')
const { WebSocketServer } = require('ws')
const { useServer } = require('graphql-ws/use/ws')
const express = require('express')
const cors = require('cors')
const http = require('http')
const mongoose = require('mongoose')

const typeDefs = require('./schema')
const resolvers = require('./resolvers')
const {
  MONGODB_URI,
  PORT,
  getJwtSecret,
  getCorsOptions,
} = require('./utils/config')
const { getUserFromAuthHeader } = require('./utils/auth')
const { createBookCountLoader } = require('./utils/loaders')

const startServer = async (port) => {
  // Validate JWT secret configuration on startup (fails fast in production)
  getJwtSecret()

  const app = express()
  app.disable('x-powered-by')

  const httpServer = http.createServer(app)

  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/',
  })
  const schema = makeExecutableSchema({ typeDefs, resolvers })
  const serverCleanup = useServer(
    {
      schema,
      onConnect: async (ctx) => {
        const auth =
          ctx.connectionParams?.authorization ||
          ctx.connectionParams?.Authorization ||
          ''
        ctx.extra.currentUser = await getUserFromAuthHeader(auth)
        return true
      },
      context: async (ctx) => {
        const auth =
          ctx.connectionParams?.authorization ||
          ctx.connectionParams?.Authorization ||
          ''
        const currentUser =
          ctx.extra?.currentUser !== undefined
            ? ctx.extra.currentUser
            : await getUserFromAuthHeader(auth)
        return {
          currentUser,
          loaders: { bookCountByAuthor: createBookCountLoader() },
        }
      },
    },
    wsServer,
  )

  const server = new ApolloServer({
    schema,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose()
            },
          }
        },
      },
    ],
  })

  await server.start()

  app.get('/health', (_req, res) => {
    res.json({
      status: mongoose.connection.readyState === 1 ? 'ok' : 'degraded',
    })
  })

  const corsOptions = getCorsOptions()
  app.use(
    '/',
    corsOptions ? cors(corsOptions) : cors(),
    express.json({ limit: '100kb' }),
    expressMiddleware(server, {
      context: async ({ req }) => {
        const auth = req.headers.authorization || ''
        const currentUser = await getUserFromAuthHeader(auth)
        return {
          currentUser,
          loaders: { bookCountByAuthor: createBookCountLoader() },
        }
      },
    }),
  )

  await new Promise((resolve) => {
    httpServer.listen(port, () => {
      console.log(`Server is now running on http://localhost:${port}`)
      resolve()
    })
  })

  return { server, httpServer, wsServer, serverCleanup }
}

let activeResources = null
let isShuttingDown = false

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return
  }
  isShuttingDown = true
  console.log(`Received ${signal}, shutting down gracefully...`)

  const forceExitTimer = setTimeout(() => {
    console.error('Forced exit after shutdown timeout')
    process.exit(1)
  }, 5000)
  forceExitTimer.unref()

  try {
    if (activeResources?.server) {
      await activeResources.server.stop()
    }
    if (activeResources?.wsServer) {
      await new Promise((resolve) => activeResources.wsServer.close(resolve))
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close()
    }
    clearTimeout(forceExitTimer)
    process.exit(0)
  } catch (error) {
    console.error('Error during shutdown:', error.message)
    process.exit(1)
  }
}

process.on('SIGINT', () => {
  void shutdown('SIGINT')
})
process.on('SIGTERM', () => {
  void shutdown('SIGTERM')
})

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('connected to MongoDB')
    activeResources = await startServer(PORT)
  })
  .catch((error) => {
    console.error('connection error:', error.message)
    process.exit(1)
  })

const { ApolloServer } = require('@apollo/server')
const { startStandaloneServer } = require('@apollo/server/standalone')
const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')

const typeDefs = require('./schema')
const resolvers = require('./resolvers')
const User = require('./models/user')

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/library'

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('connected to MongoDB'))
  .catch((error) => console.log('connection error:', error.message))

const server = new ApolloServer({
  typeDefs,
  resolvers,
})

startStandaloneServer(server, {
  listen: { port: process.env.PORT || 4000 },
  context: async ({ req }) => {
    const auth = req.headers.authorization || ''
    if (auth.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(
          auth.substring(7),
          process.env.JWT_SECRET || 'development-secret',
        )
        const currentUser = await User.findById(decoded.id)
        if (currentUser) {
          return { currentUser }
        }
      } catch (error) {
        // invalid token -> no current user
      }
    }
    return {}
  },
}).then(({ url }) => {
  console.log(`Server ready at ${url}`)
})

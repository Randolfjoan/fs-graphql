const { GraphQLError } = require('graphql')
const { PubSub } = require('graphql-subscriptions')
const jwt = require('jsonwebtoken')
const Book = require('./models/book')
const Author = require('./models/author')
const User = require('./models/user')

const PASSWORD = 'secret'
const pubsub = new PubSub()

const resolvers = {
  Query: {
    bookCount: async () => Book.countDocuments(),
    authorCount: async () => Author.countDocuments(),
    allBooks: async (root, { author, genre }) => {
      const filter = {}
      if (genre) {
        filter.genres = genre
      }
      if (author) {
        const found = await Author.findOne({ name: author })
        if (!found) {
          return []
        }
        filter.author = found._id
      }
      return Book.find(filter).populate('author')
    },
    allAuthors: async () => Author.find({}),
    altAuthors: async () => {
      // same as allAuthors + bookCount but without the n+1 problem:
      // one query for authors and one aggregation for the counts.
      const authors = await Author.find({})
      const counts = await Book.aggregate([
        { $group: { _id: '$author', count: { $sum: 1 } } },
      ])
      const countByAuthor = new Map(
        counts.map((entry) => [entry._id.toString(), entry.count]),
      )
      return authors.map((author) => ({
        ...author.toObject(),
        bookCount: countByAuthor.get(author._id.toString()) || 0,
      }))
    },
    me: (root, args, { currentUser }) => currentUser || null,
  },

  Author: {
    bookCount: async (author) => {
      // altAuthors already precomputed the count (avoids n+1)
      if (typeof author.bookCount === 'number') {
        return author.bookCount
      }
      return Book.countDocuments({ author: author._id })
    },
  },

  Mutation: {
    addBook: async (root, args, { currentUser }) => {
      if (!currentUser) {
        throw new GraphQLError('not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        })
      }

      let author = await Author.findOne({ name: args.author })
      if (!author) {
        author = new Author({ name: args.author })
        try {
          await author.save()
        } catch (error) {
          throw new GraphQLError('Saving author failed: ' + error.message, {
            extensions: {
              code: 'BAD_USER_INPUT',
              invalidArgs: args.author,
              exception: error,
            },
          })
        }
      }

      const book = new Book({
        title: args.title,
        published: args.published,
        author: author._id,
        genres: args.genres,
      })
      try {
        await book.save()
      } catch (error) {
        throw new GraphQLError('Saving book failed: ' + error.message, {
          extensions: {
            code: 'BAD_USER_INPUT',
            invalidArgs: args,
            exception: error,
          },
        })
      }
      await book.populate('author')
      await pubsub.publish('BOOK_ADDED', { bookAdded: book })
      return book
    },

    editAuthor: async (root, args, { currentUser }) => {
      if (!currentUser) {
        throw new GraphQLError('not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        })
      }
      const author = await Author.findOne({ name: args.name })
      if (!author) {
        return null
      }
      author.born = args.setBornTo
      try {
        await author.save()
      } catch (error) {
        throw new GraphQLError('Saving author failed: ' + error.message, {
          extensions: {
            code: 'BAD_USER_INPUT',
            invalidArgs: args,
            exception: error,
          },
        })
      }
      return author
    },

    createUser: async (root, args) => {
      const user = new User({
        username: args.username,
        favoriteGenre: args.favoriteGenre,
      })
      try {
        await user.save()
      } catch (error) {
        throw new GraphQLError('Creating user failed: ' + error.message, {
          extensions: {
            code: 'BAD_USER_INPUT',
            invalidArgs: args,
            exception: error,
          },
        })
      }
      return user
    },

    login: async (root, { username, password }) => {
      const user = await User.findOne({ username })
      if (!user || password !== PASSWORD) {
        throw new GraphQLError('wrong credentials', {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }
      const value = jwt.sign(
        { username: user.username, id: user._id.toString() },
        process.env.JWT_SECRET || 'development-secret',
      )
      return { value }
    },

    _resetDatabase: async () => {
      if (process.env.NODE_ENV !== 'test') {
        throw new GraphQLError('_resetDatabase is only available in test mode')
      }
      await Author.deleteMany({})
      await Book.deleteMany({})
      await User.deleteMany({})
      return true
    },
  },

  Subscription: {
    bookAdded: {
      subscribe: () => pubsub.asyncIterableIterator('BOOK_ADDED'),
    },
  },
}

module.exports = resolvers

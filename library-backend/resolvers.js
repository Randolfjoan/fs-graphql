const { GraphQLError } = require('graphql')
const { PubSub } = require('graphql-subscriptions')
const Book = require('./models/book')
const Author = require('./models/author')
const User = require('./models/user')
const { signToken, verifyPassword } = require('./utils/auth')

const pubsub = new PubSub()

const badUserInput = (message, invalidArgs) =>
  new GraphQLError(message, {
    extensions: {
      code: 'BAD_USER_INPUT',
      ...(invalidArgs !== undefined ? { invalidArgs } : {}),
    },
  })

const requireAuth = (currentUser) => {
  if (!currentUser) {
    throw new GraphQLError('not authenticated', {
      extensions: { code: 'UNAUTHENTICATED' },
    })
  }
}

const sanitizeUserResult = (user) => {
  if (!user) {
    return null
  }
  return {
    id: user.id || user._id?.toString(),
    username: user.username,
    favoriteGenre: user.favoriteGenre,
  }
}

const findAuthorsWithBookCounts = async () => {
  const [authors, counts] = await Promise.all([
    Author.find({}),
    Book.aggregate([{ $group: { _id: '$author', count: { $sum: 1 } } }]),
  ])
  const countByAuthor = new Map(
    counts
      .filter((entry) => entry._id)
      .map((entry) => [entry._id.toString(), entry.count]),
  )
  return authors.map((author) => ({
    ...author.toObject({ virtuals: true }),
    id: author._id.toString(),
    bookCount: countByAuthor.get(author._id.toString()) || 0,
  }))
}

const resolvers = {
  Query: {
    bookCount: async () => Book.countDocuments(),
    authorCount: async () => Author.countDocuments(),
    allBooks: async (_root, { author, genre }) => {
      const filter = {}
      const trimmedGenre = typeof genre === 'string' ? genre.trim() : ''
      if (trimmedGenre) {
        filter.genres = trimmedGenre
      }
      const trimmedAuthor = typeof author === 'string' ? author.trim() : ''
      if (trimmedAuthor) {
        const found = await Author.findOne({ name: trimmedAuthor })
        if (!found) {
          return []
        }
        filter.author = found._id
      }
      return Book.find(filter).populate('author')
    },
    allAuthors: async () => findAuthorsWithBookCounts(),
    altAuthors: async () => findAuthorsWithBookCounts(),
    me: (_root, _args, { currentUser }) => sanitizeUserResult(currentUser),
  },

  Author: {
    id: (author) => author.id ?? author._id?.toString(),
    bookCount: async (author, _args, context) => {
      if (typeof author.bookCount === 'number') {
        return author.bookCount
      }
      if (context?.loaders?.bookCountByAuthor) {
        return context.loaders.bookCountByAuthor.load(author._id)
      }
      return Book.countDocuments({ author: author._id })
    },
  },

  Mutation: {
    addBook: async (_root, args, { currentUser }) => {
      requireAuth(currentUser)

      const title = typeof args.title === 'string' ? args.title.trim() : ''
      const authorName = typeof args.author === 'string' ? args.author.trim() : ''
      const published = args.published
      const rawGenres = Array.isArray(args.genres) ? args.genres : []
      const genres = rawGenres
        .map((genre) => (typeof genre === 'string' ? genre.trim() : ''))
        .filter(Boolean)

      if (title.length < 5) {
        throw badUserInput(
          'Book title must be at least 5 characters long',
          args.title,
        )
      }
      if (authorName.length < 4) {
        throw badUserInput(
          'Author name must be at least 4 characters long',
          args.author,
        )
      }
      if (!Number.isInteger(published)) {
        throw badUserInput(
          'Published year must be a valid integer',
          args.published,
        )
      }
      if (genres.length !== rawGenres.length) {
        throw badUserInput(
          'Genres must be non-empty strings',
          args.genres,
        )
      }

      const existingBook = await Book.findOne({ title })
      if (existingBook) {
        throw badUserInput('Book title must be unique', args.title)
      }

      let author = await Author.findOne({ name: authorName })
      if (!author) {
        author = new Author({ name: authorName })
        try {
          await author.save()
        } catch (error) {
          throw badUserInput(
            'Saving author failed: ' + error.message,
            args.author,
          )
        }
      }

      const book = new Book({
        title,
        published,
        author: author._id,
        genres,
      })
      try {
        await book.save()
      } catch (error) {
        throw badUserInput('Saving book failed: ' + error.message, args)
      }

      await book.populate('author')
      await pubsub.publish('BOOK_ADDED', { bookAdded: book })
      return book
    },

    editAuthor: async (_root, args, { currentUser }) => {
      requireAuth(currentUser)

      const name = typeof args.name === 'string' ? args.name.trim() : ''
      if (!name) {
        throw badUserInput('Author name is required', args.name)
      }
      if (!Number.isInteger(args.setBornTo)) {
        throw badUserInput(
          'Birth year must be a valid integer',
          args.setBornTo,
        )
      }

      const author = await Author.findOne({ name })
      if (!author) {
        return null
      }
      author.born = args.setBornTo
      try {
        await author.save()
      } catch (error) {
        throw badUserInput('Saving author failed: ' + error.message, args)
      }
      return author
    },

    createUser: async (_root, args) => {
      const username =
        typeof args.username === 'string' ? args.username.trim() : ''
      const favoriteGenre =
        typeof args.favoriteGenre === 'string' ? args.favoriteGenre.trim() : ''

      if (username.length < 3) {
        throw badUserInput(
          'Username must be at least 3 characters long',
          args.username,
        )
      }
      if (!favoriteGenre) {
        throw badUserInput(
          'Favorite genre is required',
          args.favoriteGenre,
        )
      }

      const user = new User({ username, favoriteGenre })
      try {
        await user.save()
      } catch (error) {
        if (error?.code === 11000) {
          throw badUserInput('Username must be unique', args.username)
        }
        throw badUserInput('Creating user failed: ' + error.message, args)
      }
      return sanitizeUserResult(user)
    },

    login: async (_root, { username, password }) => {
      const trimmedUsername =
        typeof username === 'string' ? username.trim() : ''
      if (!trimmedUsername || typeof password !== 'string' || !password) {
        throw badUserInput('Username and password are required')
      }

      const user = await User.findOne({ username: trimmedUsername }).select(
        '+passwordHash',
      )
      if (!user || !verifyPassword(password, user)) {
        throw badUserInput('wrong credentials')
      }

      return { value: signToken(user) }
    },

    _resetDatabase: async () => {
      if (process.env.NODE_ENV !== 'test') {
        throw new GraphQLError('_resetDatabase is only available in test mode', {
          extensions: { code: 'FORBIDDEN' },
        })
      }
      await Promise.all([
        Author.deleteMany({}),
        Book.deleteMany({}),
        User.deleteMany({}),
      ])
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

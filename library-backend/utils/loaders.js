const mongoose = require('mongoose')
const Book = require('../models/book')

// Per-request microtask batcher to prevent N+1 queries on Author.bookCount
const createBookCountLoader = () => {
  let queue = []
  let scheduled = false

  const flush = async () => {
    const batch = queue
    queue = []
    scheduled = false

    const uniqueIds = new Map()
    for (const item of batch) {
      const key = item.id.toString()
      if (!uniqueIds.has(key)) {
        uniqueIds.set(
          key,
          item.id instanceof mongoose.Types.ObjectId
            ? item.id
            : new mongoose.Types.ObjectId(key),
        )
      }
    }

    try {
      const counts = await Book.aggregate([
        { $match: { author: { $in: Array.from(uniqueIds.values()) } } },
        { $group: { _id: '$author', count: { $sum: 1 } } },
      ])

      const countById = new Map(
        counts.map((entry) => [entry._id.toString(), entry.count]),
      )

      for (const item of batch) {
        item.resolve(countById.get(item.id.toString()) || 0)
      }
    } catch (error) {
      for (const item of batch) {
        item.reject(error)
      }
    }
  }

  return {
    load: (authorId) => {
      if (!authorId) {
        return Promise.resolve(0)
      }
      return new Promise((resolve, reject) => {
        queue.push({ id: authorId, resolve, reject })
        if (!scheduled) {
          scheduled = true
          Promise.resolve().then(flush)
        }
      })
    },
  }
}

module.exports = { createBookCountLoader }

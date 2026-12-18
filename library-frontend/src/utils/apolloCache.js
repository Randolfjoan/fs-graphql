import { ALL_BOOKS } from '../queries'

// Add a book to every cached ALL_BOOKS list where it belongs (all books and
// the genre-filtered ones), skipping it when it is already in the cache
// (e.g. the mutation that created it already updated the cache).
export const addBookToCache = (cache, bookToAdd) => {
  const extracted = cache.extract()
  const rootQuery = extracted?.ROOT_QUERY || {}

  for (const field of Object.keys(rootQuery)) {
    const match = field.match(/^allBooks\((.*)\)$/)
    if (!match) continue

    let variables
    try {
      variables = JSON.parse(match[1])
    } catch {
      continue
    }

    const genre = variables?.genre
    if (genre && !(bookToAdd.genres || []).includes(genre)) continue

    try {
      cache.updateQuery({ query: ALL_BOOKS, variables }, (data) => {
        if (!data || !data.allBooks) return data
        const exists = data.allBooks.some((book) => book.id === bookToAdd.id)
        if (exists) return data
        return { ...data, allBooks: data.allBooks.concat(bookToAdd) }
      })
    } catch {
      // the query is not cached anymore
    }
  }
}

import { useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { ALL_BOOKS } from '../queries'
import { getErrorMessage } from '../utils/errors'

const Books = (props) => {
  const [genre, setGenre] = useState(null)

  const allBooksResult = useQuery(ALL_BOOKS, { variables: { genre: null } })
  const filteredResult = useQuery(ALL_BOOKS, {
    variables: { genre },
    fetchPolicy: 'cache-and-network',
  })

  if (!props.show) {
    return null
  }

  if (filteredResult.loading && !filteredResult.data) {
    return <p className="muted-text">loading...</p>
  }
  if (filteredResult.error) {
    return (
      <p className="alert-error" role="alert">
        error : {getErrorMessage(filteredResult.error)}
      </p>
    )
  }

  const books = filteredResult.data ? filteredResult.data.allBooks : []
  const allBooks = allBooksResult.data ? allBooksResult.data.allBooks : []
  const genres = [...new Set(allBooks.flatMap((b) => b.genres))]

  return (
    <section aria-labelledby="books-heading">
      <h2 id="books-heading">books</h2>
      {genre && <h3>books in genre {genre}</h3>}

      {books.length === 0 ? (
        <p className="muted-text">No books found.</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th scope="col">title</th>
                <th scope="col">author</th>
                <th scope="col">published</th>
              </tr>
            </thead>
            <tbody>
              {books.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.author.name}</td>
                  <td>{a.published}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div
        className="genre-filters"
        role="group"
        aria-label="Filter books by genre"
      >
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={genre === g}
            onClick={() => setGenre(g)}
          >
            {g}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={genre === null}
          onClick={() => setGenre(null)}
        >
          all genres
        </button>
      </div>
    </section>
  )
}

export default Books

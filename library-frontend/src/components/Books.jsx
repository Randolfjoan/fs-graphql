import { useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { ALL_BOOKS } from '../queries'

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
    return <p>loading...</p>
  }
  if (filteredResult.error) {
    return <p>error : {filteredResult.error.message}</p>
  }

  const books = filteredResult.data ? filteredResult.data.allBooks : []
  const allBooks = allBooksResult.data ? allBooksResult.data.allBooks : []
  const genres = [...new Set(allBooks.flatMap((b) => b.genres))]

  return (
    <div>
      <h2>books</h2>
      {genre && <h3>books in genre {genre}</h3>}

      <table>
        <tbody>
          <tr>
            <th></th>
            <th>author</th>
            <th>published</th>
          </tr>
          {books.map((a) => (
            <tr key={a.id}>
              <td>{a.title}</td>
              <td>{a.author.name}</td>
              <td>{a.published}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div>
        {genres.map((g) => (
          <button key={g} onClick={() => setGenre(g)}>
            {g}
          </button>
        ))}
        <button onClick={() => setGenre(null)}>all genres</button>
      </div>
    </div>
  )
}

export default Books

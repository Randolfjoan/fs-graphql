import { useQuery } from '@apollo/client/react'
import { ALL_BOOKS, ME } from '../queries'
import { getErrorMessage } from '../utils/errors'

const Recommendations = (props) => {
  const {
    loading: meLoading,
    error: meError,
    data: meData,
  } = useQuery(ME, {
    skip: !props.token,
  })
  const favoriteGenre = meData && meData.me ? meData.me.favoriteGenre : null

  const { loading, error, data } = useQuery(ALL_BOOKS, {
    variables: { genre: favoriteGenre },
    skip: !favoriteGenre,
    fetchPolicy: 'cache-and-network',
  })

  if (!props.show) {
    return null
  }

  if (meLoading || (loading && !data)) {
    return <p className="muted-text">loading...</p>
  }
  if (meError || error) {
    return (
      <p className="alert-error" role="alert">
        error : {getErrorMessage(meError || error)}
      </p>
    )
  }

  const books = data ? data.allBooks : []

  return (
    <section aria-labelledby="recommendations-heading">
      <h2 id="recommendations-heading">recommendations</h2>
      {favoriteGenre ? (
        <p>
          books in your favorite genre <strong>{favoriteGenre}</strong>
        </p>
      ) : (
        <p className="muted-text">No favorite genre configured.</p>
      )}

      {books.length === 0 ? (
        <p className="muted-text">No recommended books found.</p>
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
    </section>
  )
}

export default Recommendations

import { useState } from 'react'
import { useQuery, useMutation } from '@apollo/client/react'
import { ALL_AUTHORS, EDIT_AUTHOR } from '../queries'
import { getErrorMessage } from '../utils/errors'

const Authors = (props) => {
  const { loading, error, data } = useQuery(ALL_AUTHORS)
  const [name, setName] = useState('')
  const [born, setBorn] = useState('')
  const [formError, setFormError] = useState(null)

  const [editAuthor, { loading: updating }] = useMutation(EDIT_AUTHOR, {
    refetchQueries: [{ query: ALL_AUTHORS }],
    onError: (err) => setFormError(getErrorMessage(err)),
  })

  if (!props.show) {
    return null
  }

  if (loading && !data) return <p className="muted-text">loading...</p>
  if (error) {
    return (
      <p className="alert-error" role="alert">
        error : {getErrorMessage(error)}
      </p>
    )
  }

  const authors = data?.allAuthors || []

  const submit = async (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    const trimmedBorn = born.trim()

    if (!trimmedName) {
      setFormError('Please select an author')
      return
    }
    const parsedBorn = Number(trimmedBorn)
    if (!trimmedBorn || !Number.isInteger(parsedBorn)) {
      setFormError('Birth year must be a valid integer')
      return
    }

    setFormError(null)
    try {
      await editAuthor({
        variables: { name: trimmedName, setBornTo: parsedBorn },
      })
      setBorn('')
    } catch (err) {
      setFormError(getErrorMessage(err))
    }
  }

  return (
    <section aria-labelledby="authors-heading">
      <h2 id="authors-heading">authors</h2>

      {authors.length === 0 ? (
        <p className="muted-text">No authors found.</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th scope="col">author</th>
                <th scope="col">born</th>
                <th scope="col">books</th>
              </tr>
            </thead>
            <tbody>
              {authors.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.born ?? '—'}</td>
                  <td>{a.bookCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {props.token && (
        <>
          <h2>Set birthyear</h2>
          {formError && (
            <p className="alert-error" role="alert">
              {formError}
            </p>
          )}
          <form className="form-stack" onSubmit={submit} noValidate>
            <div className="form-field">
              <label htmlFor="author-name">name</label>
              <select
                id="author-name"
                name="name"
                value={name}
                onChange={({ target }) => {
                  setName(target.value)
                  if (formError) setFormError(null)
                }}
              >
                <option value="">-- select author --</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="author-born">born</label>
              <input
                id="author-born"
                type="number"
                value={born}
                onChange={({ target }) => {
                  setBorn(target.value)
                  if (formError) setFormError(null)
                }}
              />
            </div>
            <button type="submit" disabled={updating}>
              update author
            </button>
          </form>
        </>
      )}
    </section>
  )
}

export default Authors

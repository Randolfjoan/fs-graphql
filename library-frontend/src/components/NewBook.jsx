import { useState } from 'react'
import { useMutation } from '@apollo/client/react'
import { ADD_BOOK, ALL_AUTHORS, ALL_BOOKS } from '../queries'
import { getErrorMessage } from '../utils/errors'

const NewBook = (props) => {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [published, setPublished] = useState('')
  const [genre, setGenre] = useState('')
  const [genres, setGenres] = useState([])
  const [formError, setFormError] = useState(null)

  const [addBook, { loading }] = useMutation(ADD_BOOK, {
    refetchQueries: [
      { query: ALL_BOOKS, variables: { genre: null } },
      { query: ALL_AUTHORS },
    ],
    onError: (err) => setFormError(getErrorMessage(err)),
  })

  if (!props.show) {
    return null
  }

  const submit = async (event) => {
    event.preventDefault()
    const trimmedTitle = title.trim()
    const trimmedAuthor = author.trim()
    const trimmedPublished = published.trim()

    if (trimmedTitle.length < 5) {
      setFormError('Title must be at least 5 characters long')
      return
    }
    if (trimmedAuthor.length < 4) {
      setFormError('Author name must be at least 4 characters long')
      return
    }
    const parsedPublished = Number(trimmedPublished)
    if (!trimmedPublished || !Number.isInteger(parsedPublished)) {
      setFormError('Published year must be a valid integer')
      return
    }

    setFormError(null)
    try {
      await addBook({
        variables: {
          title: trimmedTitle,
          author: trimmedAuthor,
          published: parsedPublished,
          genres,
        },
      })

      setTitle('')
      setPublished('')
      setAuthor('')
      setGenres([])
      setGenre('')
    } catch (err) {
      setFormError(getErrorMessage(err))
    }
  }

  const addGenre = () => {
    const trimmedGenre = genre.trim()
    if (!trimmedGenre) {
      return
    }
    if (!genres.includes(trimmedGenre)) {
      setGenres(genres.concat(trimmedGenre))
    }
    setGenre('')
  }

  return (
    <section aria-labelledby="new-book-heading">
      <h2 id="new-book-heading">add book</h2>
      {formError && (
        <p className="alert-error" role="alert">
          {formError}
        </p>
      )}
      <form className="form-stack" onSubmit={submit} noValidate>
        <div className="form-field">
          <label htmlFor="book-title">title</label>
          <input
            id="book-title"
            value={title}
            onChange={({ target }) => {
              setTitle(target.value)
              if (formError) setFormError(null)
            }}
          />
        </div>
        <div className="form-field">
          <label htmlFor="book-author">author</label>
          <input
            id="book-author"
            value={author}
            onChange={({ target }) => {
              setAuthor(target.value)
              if (formError) setFormError(null)
            }}
          />
        </div>
        <div className="form-field">
          <label htmlFor="book-published">published</label>
          <input
            id="book-published"
            type="number"
            value={published}
            onChange={({ target }) => {
              setPublished(target.value)
              if (formError) setFormError(null)
            }}
          />
        </div>
        <div className="form-field">
          <label htmlFor="book-genre">genre</label>
          <div className="form-inline">
            <input
              id="book-genre"
              value={genre}
              onChange={({ target }) => setGenre(target.value)}
            />
            <button onClick={addGenre} type="button">
              add genre
            </button>
          </div>
        </div>
        <div className="muted-text">genres: {genres.join(' ')}</div>
        <button type="submit" disabled={loading}>
          create book
        </button>
      </form>
    </section>
  )
}

export default NewBook

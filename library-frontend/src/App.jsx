import { useEffect, useState } from 'react'
import { useApolloClient, useSubscription } from '@apollo/client/react'
import Authors from './components/Authors'
import Books from './components/Books'
import NewBook from './components/NewBook'
import Login from './components/Login'
import Recommendations from './components/Recommendations'
import { BOOK_ADDED } from './queries'
import { addBookToCache } from './utils/apolloCache'
import { getErrorMessage } from './utils/errors'
import { getStoredToken, removeStoredToken } from './utils/storage'

const App = () => {
  const [page, setPage] = useState('authors')
  const [token, setToken] = useState(() => getStoredToken())
  const [notification, setNotification] = useState(null)
  const [subscriptionError, setSubscriptionError] = useState(null)
  const client = useApolloClient()

  useSubscription(BOOK_ADDED, {
    onData: ({ data }) => {
      setSubscriptionError(null)
      const addedBook = data.data?.bookAdded
      if (!addedBook) return
      setNotification('A new book was added')
      addBookToCache(client.cache, addedBook)
    },
    onError: (error) => {
      setSubscriptionError(getErrorMessage(error))
    },
  })

  useEffect(() => {
    if (!notification) return
    const timer = setTimeout(() => setNotification(null), 5000)
    return () => clearTimeout(timer)
  }, [notification])

  const logout = async () => {
    removeStoredToken()
    setToken(null)
    setPage('authors')
    try {
      await client.resetStore()
    } catch {
      await client.clearStore()
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <nav className="app-nav" aria-label="Primary navigation">
          <button
            type="button"
            aria-current={page === 'authors' ? 'page' : undefined}
            onClick={() => setPage('authors')}
          >
            authors
          </button>
          <button
            type="button"
            aria-current={page === 'books' ? 'page' : undefined}
            onClick={() => setPage('books')}
          >
            books
          </button>
          {token && (
            <>
              <button
                type="button"
                aria-current={page === 'add' ? 'page' : undefined}
                onClick={() => setPage('add')}
              >
                add book
              </button>
              <button
                type="button"
                aria-current={page === 'recommend' ? 'page' : undefined}
                onClick={() => setPage('recommend')}
              >
                recommend
              </button>
              <button type="button" onClick={logout}>
                logout
              </button>
            </>
          )}
          {!token && (
            <button
              type="button"
              aria-current={page === 'login' ? 'page' : undefined}
              onClick={() => setPage('login')}
            >
              login
            </button>
          )}
        </nav>
      </header>

      {notification && (
        <p className="status-banner" role="status" aria-live="polite">
          {notification}
        </p>
      )}
      {subscriptionError && (
        <p className="alert-error" role="alert">
          Subscription error: {subscriptionError}
        </p>
      )}

      <main>
        <Authors show={page === 'authors'} token={token} />

        <Books show={page === 'books'} />

        <NewBook show={page === 'add'} />

        <Login
          show={page === 'login'}
          setToken={setToken}
          onLogin={() =>
            setPage((current) => (current === 'login' ? 'authors' : current))
          }
        />

        <Recommendations show={page === 'recommend'} token={token} />
      </main>
    </div>
  )
}

export default App

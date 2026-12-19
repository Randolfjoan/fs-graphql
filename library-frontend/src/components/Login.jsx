import { useState } from 'react'
import { useMutation, useApolloClient } from '@apollo/client/react'
import { LOGIN } from '../queries'
import { setStoredToken } from '../utils/storage'

const Login = (props) => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const client = useApolloClient()

  const [login, { loading }] = useMutation(LOGIN, {
    onError: () => setError('login failed'),
  })

  if (!props.show) {
    return null
  }

  const submit = async (event) => {
    event.preventDefault()
    const trimmedUsername = username.trim()
    if (!trimmedUsername || !password) {
      setError('login failed: username and password are required')
      return
    }

    setError(null)
    try {
      const result = await login({
        variables: { username: trimmedUsername, password },
      })
      const token = result.data?.login?.value
      if (!token) {
        setError('login failed')
        return
      }
      setStoredToken(token)
      props.setToken(token)
      setUsername('')
      setPassword('')
      setError(null)
      if (props.onLogin) props.onLogin()
      try {
        await client.resetStore()
      } catch {
        await client.clearStore()
      }
    } catch {
      setError((prev) => prev || 'login failed')
    }
  }

  return (
    <section aria-labelledby="login-heading">
      <h2 id="login-heading">login</h2>
      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}
      <form className="form-stack" onSubmit={submit} noValidate>
        <div className="form-field">
          <label htmlFor="login-username">username</label>
          <input
            id="login-username"
            autoComplete="username"
            value={username}
            onChange={({ target }) => {
              setUsername(target.value)
              if (error) setError(null)
            }}
          />
        </div>
        <div className="form-field">
          <label htmlFor="login-password">password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={({ target }) => {
              setPassword(target.value)
              if (error) setError(null)
            }}
          />
        </div>
        <button type="submit" disabled={loading}>
          login
        </button>
      </form>
    </section>
  )
}

export default Login

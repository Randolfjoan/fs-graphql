import { useState } from 'react'
import { useMutation, useApolloClient } from '@apollo/client/react'
import { LOGIN } from '../queries'

const Login = (props) => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const client = useApolloClient()

  const [login] = useMutation(LOGIN, {
    onError: () => setError('login failed'),
  })

  if (!props.show) {
    return null
  }

  const submit = async (event) => {
    event.preventDefault()
    try {
      const result = await login({ variables: { username, password } })
      const token = result.data.login.value
      localStorage.setItem('library-token', token)
      props.setToken(token)
      setUsername('')
      setPassword('')
      setError(null)
      await client.resetStore()
      if (props.onLogin) props.onLogin()
    } catch (e) {
      // el error se muestra via onError
    }
  }

  return (
    <div>
      <h2>login</h2>
      {error && <p>{error}</p>}
      <form onSubmit={submit}>
        <div>
          <label htmlFor="login-username">username</label>
          <input
            id="login-username"
            value={username}
            onChange={({ target }) => setUsername(target.value)}
          />
        </div>
        <div>
          <label htmlFor="login-password">password</label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={({ target }) => setPassword(target.value)}
          />
        </div>
        <button type="submit">login</button>
      </form>
    </div>
  )
}

export default Login

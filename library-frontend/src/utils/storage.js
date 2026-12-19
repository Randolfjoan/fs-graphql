const TOKEN_STORAGE_KEY = 'library-token'

export const getStoredToken = () => {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export const setStoredToken = (token) => {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage write errors (e.g. private mode or quota exceeded)
  }
}

export const removeStoredToken = () => {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage removal errors
  }
}

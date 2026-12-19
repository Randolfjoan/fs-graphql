import {
  CombinedGraphQLErrors,
  CombinedProtocolErrors,
} from '@apollo/client/errors'

export const getErrorMessage = (error) => {
  if (!error) {
    return 'An unexpected error occurred'
  }
  if (CombinedGraphQLErrors.is(error) || CombinedProtocolErrors.is(error)) {
    const messages = error.errors.map((entry) => entry.message).filter(Boolean)
    if (messages.length > 0) {
      return messages.join(', ')
    }
  }
  return error.message || 'An unexpected error occurred'
}

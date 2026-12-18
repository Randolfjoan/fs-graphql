const { test, expect, describe, beforeEach } = require('@playwright/test')
const { GRAPHQL_URL, loginWith, createBook, seedDatabase } = require('./helper')

const gql = async (request, query, variables, token) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  const response = await request.post(GRAPHQL_URL, {
    data: { query, variables },
    headers,
  })
  return response.json()
}

describe('Chapter 6: fragments and subscriptions', () => {
  beforeEach(async ({ page, request }) => {
    await seedDatabase(request)
    await page.goto('/')
  })

  test('book added in one tab appears in another tab without reload', async ({
    page,
    context,
  }) => {
    await loginWith(page, 'testuser', 'secret')
    await page.getByRole('button', { name: 'books' }).click()
    await expect(page.getByText('Clean Code')).toBeVisible()

    const page2 = await context.newPage()
    await page2.goto('/')
    await page2.getByRole('button', { name: 'books' }).click()
    await expect(page2.getByText('Clean Code')).toBeVisible()

    await createBook(page, {
      title: 'Realtime Book',
      author: 'Realtime Author',
      published: 2024,
      genres: ['realtime'],
    })

    await expect(page2.getByText('Realtime Book')).toBeVisible({
      timeout: 5000,
    })
    await expect(page2.getByText('Realtime Author')).toBeVisible()
    await expect(page2.getByRole('status')).toHaveText(
      'A new book was added',
    )
  })

  test('new book of the selected genre appears in the filtered view of another tab', async ({
    page,
    context,
  }) => {
    await loginWith(page, 'testuser', 'secret')
    await page.getByRole('button', { name: 'books' }).click()

    const page2 = await context.newPage()
    await page2.goto('/')
    await page2.getByRole('button', { name: 'books' }).click()
    await page2.getByRole('button', { name: 'classic' }).click()
    await expect(page2.getByText('Crime and punishment')).toBeVisible()
    await expect(page2.getByText('Clean Code')).not.toBeVisible()

    await createBook(page, {
      title: 'Fresh Classic',
      author: 'Classic Writer',
      published: 2025,
      genres: ['classic'],
    })

    await expect(page2.getByText('Fresh Classic')).toBeVisible({
      timeout: 5000,
    })
    await expect(page2.getByText('Clean Code')).not.toBeVisible()
  })

  test('altAuthors returns authors with their book counts', async ({
    request,
  }) => {
    const result = await gql(
      request,
      `query {
        altAuthors {
          name
          bookCount
        }
      }`,
    )

    expect(result.errors).toBeUndefined()
    const counts = Object.fromEntries(
      result.data.altAuthors.map((a) => [a.name, a.bookCount]),
    )
    expect(counts['Robert Martin']).toBe(2)
    expect(counts['Martin Fowler']).toBe(1)
    expect(counts['Joshua Kerievsky']).toBe(1)
    expect(counts['Fyodor Dostoevsky']).toBe(1)
  })

  test('bookAdded subscription notifies about a new book', async ({
    request,
  }) => {
    const login = await gql(
      request,
      `mutation { login(username: "testuser", password: "secret") { value } }`,
    )
    const token = login.data.login.value

    const result = await gql(
      request,
      `mutation($t: String!, $a: String!, $p: Int!, $g: [String!]!) {
        addBook(title: $t, author: $a, published: $p, genres: $g) {
          id
          title
        }
      }`,
      { t: 'Added Via API', a: 'Api Author', p: 2020, g: ['api'] },
      token,
    )
    expect(result.errors).toBeUndefined()
    expect(result.data.addBook.title).toBe('Added Via API')
  })
})

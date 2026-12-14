import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App'
import { AuthProvider } from '../auth/AuthContext'
import * as endpoints from '../api/endpoints'

// No network or sockets in tests.
vi.mock('../api/endpoints')
vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), removeAllListeners: vi.fn(), disconnect: vi.fn() }),
}))

/** Unsigned JWT with the claims the app reads. */
function fakeToken(expInSeconds = 3600) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '')
  const payload = {
    sub: '1',
    email: 'test@test.com',
    name: 'Test Account',
    exp: Math.floor(Date.now() / 1000) + expInSeconds,
  }
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.signature`
}

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.mocked(endpoints.getSites).mockResolvedValue([])
})

describe('authentication', () => {
  it('redirects a signed-out visitor from a protected page to the login screen', () => {
    renderApp('/entries')
    expect(screen.getByRole('heading', { name: /welcome to the crowd management system/i })).toBeInTheDocument()
  })

  it('validates empty fields without calling the API', async () => {
    renderApp('/login')
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/enter your login id and password/i)
    expect(endpoints.login).not.toHaveBeenCalled()
  })

  it('shows the server error inline when credentials are wrong', async () => {
    vi.mocked(endpoints.login).mockRejectedValue(new Error('Invalid credentials'))
    renderApp('/login')
    await userEvent.type(screen.getByLabelText(/log in/i), 'test@test.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials')
    expect(screen.getByLabelText(/log in/i)).toHaveAttribute('aria-invalid', 'true')
  })

  it('toggles password visibility', async () => {
    renderApp('/login')
    const password = screen.getByLabelText(/^password/i)
    expect(password).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: /show password/i }))
    expect(password).toHaveAttribute('type', 'text')
  })

  it('signs in and lands on the dashboard', async () => {
    vi.mocked(endpoints.login).mockResolvedValue(fakeToken())
    renderApp('/login')
    await userEvent.type(screen.getByLabelText(/log in/i), 'test@test.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(await screen.findByRole('heading', { name: 'Crowd Solutions' })).toBeInTheDocument()
    expect(endpoints.login).toHaveBeenCalledWith('test@test.com', 'secret')
  })

  it('discards an expired stored session', () => {
    sessionStorage.setItem('cms.token', fakeToken(-60))
    renderApp('/')
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument()
    expect(sessionStorage.getItem('cms.token')).toBeNull()
  })
})

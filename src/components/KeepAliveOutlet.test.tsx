import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import {
  createMemoryRouter,
  RouterProvider,
  useNavigate,
} from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import KeepAliveOutlet from './KeepAliveOutlet'

function Counter() {
  const [count, setCount] = useState(0)

  return (
    <button type="button" onClick={() => setCount((value) => value + 1)}>
      count: {count}
    </button>
  )
}

function OtherPage() {
  return <div>other page</div>
}

function Layout() {
  const navigate = useNavigate()

  return (
    <>
      <button type="button" onClick={() => navigate('/')}>
        home
      </button>
      <button type="button" onClick={() => navigate('/other')}>
        other
      </button>
      <KeepAliveOutlet />
    </>
  )
}

function renderApp() {
  const router = createMemoryRouter([
    {
      path: '/',
      element: <Layout />,
      children: [
        { index: true, element: <Counter /> },
        { path: 'other', element: <OtherPage /> },
      ],
    },
  ])

  render(<RouterProvider router={router} />)
}

describe('KeepAliveOutlet', () => {
  it('切换路由后保留页面组件状态', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(screen.getByRole('button', { name: 'count: 0' }))
    await user.click(screen.getByRole('button', { name: 'count: 1' }))
    expect(
      screen.getByRole('button', { name: 'count: 2' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'other' }))
    expect(screen.getByText('other page')).toBeInTheDocument()
    // 首页被隐藏后不应出现在可访问树里
    expect(
      screen.queryByRole('button', { name: 'count: 2' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'home' }))
    expect(
      screen.getByRole('button', { name: 'count: 2' }),
    ).toBeInTheDocument()

    // 状态仍然保留，继续累加即可继续递增
    await user.click(screen.getByRole('button', { name: 'count: 2' }))
    expect(
      screen.getByRole('button', { name: 'count: 3' }),
    ).toBeInTheDocument()
  })
})

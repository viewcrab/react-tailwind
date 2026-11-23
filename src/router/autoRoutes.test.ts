import { describe, expect, it } from 'vitest'

import { autoRoutes } from './autoRoutes'

function toUrl(route: (typeof autoRoutes)[number]): string {
  return route.index ? '/' : `/${route.path}`
}

describe('autoRoutes', () => {
  it('扫描 src/pages 并生成对应路由', () => {
    const paths = autoRoutes.map(toUrl)

    expect(paths).toEqual(
      expect.arrayContaining([
        '/',
        '/about',
        '/company',
        '/company/:id',
        '/new/list/:id',
      ]),
    )
  })

  it('index 路由排在首位', () => {
    expect(autoRoutes[0]?.index).toBe(true)
  })

  it('静态路由排在动态路由之前', () => {
    const paths = autoRoutes.map(toUrl)
    const aboutIndex = paths.indexOf('/about')
    const companyIndex = paths.indexOf('/company')
    const dynamicIndex = paths.indexOf('/company/:id')

    expect(aboutIndex).toBeGreaterThan(-1)
    expect(companyIndex).toBeGreaterThan(aboutIndex)
    expect(dynamicIndex).toBeGreaterThan(companyIndex)
  })
})

import { describe, expect, it } from 'vitest'

import { isDynamicSegment, toPathSegments, toRouteSegment } from './routePath'

describe('toRouteSegment', () => {
  it('普通片段保持不变', () => {
    expect(toRouteSegment('company')).toBe('company')
  })

  it('把 [id] 转为动态参数 :id', () => {
    expect(toRouteSegment('[id]')).toBe(':id')
    expect(toRouteSegment('[slug]')).toBe(':slug')
  })

  it('兼容 [:id] 写法', () => {
    expect(toRouteSegment('[:id]')).toBe(':id')
  })
})

describe('toPathSegments', () => {
  it('index.page.tsx 生成根路径', () => {
    expect(toPathSegments('/src/pages/index.page.tsx')).toEqual([])
  })

  it('普通文件名生成一级路径', () => {
    expect(toPathSegments('/src/pages/about.page.tsx')).toEqual(['about'])
  })

  it('文件夹 + index.page.tsx 生成文件夹路径', () => {
    expect(toPathSegments('/src/pages/company/index.page.tsx')).toEqual([
      'company',
    ])
  })

  it('文件夹 + [id] + index.page.tsx 生成动态路径', () => {
    expect(
      toPathSegments('/src/pages/company/[id]/index.page.tsx'),
    ).toEqual(['company', ':id'])
  })

  it('文件名按点拆分：new.list.[id].page.tsx', () => {
    expect(toPathSegments('/src/pages/new.list.[id].page.tsx')).toEqual([
      'new',
      'list',
      ':id',
    ])
  })

  it('文件名开头的 index 片段被忽略：index.[id].page.tsx', () => {
    expect(toPathSegments('/src/pages/index.[id].page.tsx')).toEqual([':id'])
  })

  it('支持混合动态文件夹与文件名', () => {
    expect(
      toPathSegments('/src/pages/user/[:id]/edit.page.tsx'),
    ).toEqual(['user', ':id', 'edit'])
  })

  it('同时兼容不带 /src/pages 前缀的相对路径', () => {
    expect(toPathSegments('company/[id]/detail.page.tsx')).toEqual([
      'company',
      ':id',
      'detail',
    ])
  })
})

describe('isDynamicSegment', () => {
  it('识别动态参数片段', () => {
    expect(isDynamicSegment(':id')).toBe(true)
    expect(isDynamicSegment('company')).toBe(false)
  })
})

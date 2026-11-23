import { describe, expect, it } from 'vitest'

import reducer, {
  clearUser,
  defaultUser,
  setUser,
  updateUser,
  type UserInfo,
} from './userSlice'

const initialState = reducer(undefined, { type: '@@INIT' })

describe('userSlice', () => {
  it('初始状态包含默认用户信息', () => {
    expect(initialState.info).toEqual({
      name: '名称',
      userId: 'emafj24554521',
      mobile: 13265155297,
    })
    expect(initialState.info).toEqual(defaultUser)
  })

  it('setUser 整体替换用户信息', () => {
    const nextUser: UserInfo = {
      name: '张三',
      userId: 'u-1001',
      mobile: 13800000000,
    }

    expect(reducer(initialState, setUser(nextUser)).info).toEqual(nextUser)
  })

  it('updateUser 只更新传入的字段', () => {
    const state = reducer(initialState, updateUser({ name: '李四' }))

    expect(state.info).toEqual({ ...defaultUser, name: '李四' })
    expect(state.info?.userId).toBe(defaultUser.userId)
  })

  it('clearUser 清空用户信息', () => {
    expect(reducer(initialState, clearUser()).info).toBeNull()
  })

  it('用户信息为空时 updateUser 不报错，仍保持 null', () => {
    const cleared = reducer(initialState, clearUser())
    const state = reducer(cleared, updateUser({ name: '王五' }))

    expect(state.info).toBeNull()
  })
})

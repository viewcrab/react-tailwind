import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

/** 用户信息结构 */
export interface UserInfo {
  name: string
  userId: string
  mobile: number
}

interface UserState {
  info: UserInfo | null
}

/** 默认用户信息（可替换为登录接口返回值） */
export const defaultUser: UserInfo = {
  name: '名称',
  userId: 'emafj24554521',
  mobile: 13265155297,
}

const initialState: UserState = {
  info: defaultUser,
}

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    /** 登录 / 拉取用户信息后整体写入 */
    setUser(state, action: PayloadAction<UserInfo>) {
      state.info = action.payload
    },
    /** 局部更新，例如修改昵称 */
    updateUser(state, action: PayloadAction<Partial<UserInfo>>) {
      if (state.info) {
        state.info = { ...state.info, ...action.payload }
      }
    },
    /** 退出登录时清空 */
    clearUser(state) {
      state.info = null
    },
  },
})

export const { setUser, updateUser, clearUser } = userSlice.actions

export default userSlice.reducer

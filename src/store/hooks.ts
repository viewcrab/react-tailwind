import { useDispatch, useSelector } from 'react-redux'

import type { AppDispatch, RootState } from './index'

/** 带类型的 dispatch，用法与 useDispatch 一致 */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()

/** 带类型的 selector，用法与 useSelector 一致 */
export const useAppSelector = useSelector.withTypes<RootState>()

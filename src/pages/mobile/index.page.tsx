import {
  Button,
  Card,
  Input,
  List,
  Switch,
  Tag,
  Toast,
} from 'antd-mobile'

import { useTheme } from '@/theme/theme'
import '@/theme/antdMobile'

export default function MobilePage() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="page container">
      <span className="badge">antd-mobile 5</span>
      <h1 className="section__title">Ant Design Mobile</h1>
      <p className="section__desc">
        移动端组件库。组件通过 <code>--adm-*</code> CSS 变量取色，这里已映射到{' '}
        <code>shared/styles/tokens.css</code> 的站点令牌，浅色 / 深色自动跟随。
      </p>

      <div className="mobile-demo">
        <Card
          title="主题联动"
          extra={<Tag color="primary">{theme === 'dark' ? 'Dark' : 'Light'}</Tag>}
        >
          <List>
            <List.Item
              extra={
                <Switch
                  checked={theme === 'dark'}
                  onChange={toggleTheme}
                />
              }
            >
              深色模式
            </List.Item>
          </List>

          <div className="mobile-demo__actions">
            <Button
              color="primary"
              onClick={() => {
                Toast.show('antd-mobile 与站点主题已联动')
              }}
            >
              主要按钮
            </Button>
            <Button
              onClick={() => {
                Toast.show('默认按钮')
              }}
            >
              默认按钮
            </Button>
            <Button color="danger" fill="outline">
              危险按钮
            </Button>
          </div>

          <div className="mobile-demo__input">
            <Input placeholder="输入框（背景 / 边框 / 文字跟随主题）" />
          </div>
        </Card>
      </div>
    </div>
  )
}

import {
  App,
  Button,
  Card,
  Flex,
  Input,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd'

import { useTheme } from '@/theme/theme'

export default function AntdPage() {
  const { theme, toggleTheme } = useTheme()
  const { message } = App.useApp()

  return (
    <div className="page container">
      <span className="badge">Ant Design 6</span>
      <h1 className="section__title">Ant Design</h1>
      <p className="section__desc">
        antd 的主题 token 直接读取 <code>shared/styles/tokens.css</code>{' '}
        中的 CSS 变量，与站点的浅色 / 深色主题保持一致；修改设计令牌后 antd
        会自动跟随。
      </p>

      <Card
        title="主题联动"
        extra={<Tag color="blue">{theme === 'dark' ? 'Dark' : 'Light'}</Tag>}
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Flex align="center" gap={12}>
            <span>深色模式</span>
            <Switch
              checked={theme === 'dark'}
              onChange={toggleTheme}
              checkedChildren="开"
              unCheckedChildren="关"
            />
          </Flex>

          <Space wrap>
            <Button
              type="primary"
              onClick={() => message.success('Ant Design 与站点主题已联动')}
            >
              主要按钮
            </Button>
            <Button onClick={() => message.info('默认按钮')}>默认按钮</Button>
            <Button danger>危险按钮</Button>
          </Space>

          <Input placeholder="输入框（背景 / 边框 / 文字跟随主题）" />

          <Typography.Paragraph style={{ margin: 0 }}>
            Typography 的文字颜色同样来自站点 token。
          </Typography.Paragraph>
        </Space>
      </Card>
    </div>
  )
}

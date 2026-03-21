// AI超新星 - 根布局（带 AuthProvider 和 ThemeProvider）

import './globals.css'
import { ThemeProvider } from '../lib/theme/ThemeContext'
import { AuthProvider } from '../lib/auth/AuthContext'

export const metadata = {
  title: 'AI超新星 - 自主AI公司运营系统',
  description: '由6个AI Agent自主运营的闭环系统',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}

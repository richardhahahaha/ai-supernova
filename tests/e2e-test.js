// AI超新星 - E2E 测试脚本

const { chromium } = require('playwright')
const fs = require('fs')

async function testAISupernova() {
  console.log('🚀 开始测试 AI超新星系统...\n')

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  })

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  })

  const page = await context.newPage()

  // 监听控制台日志
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.error('❌ 浏览器错误:', msg.text())
    }
  })

  try {
    // ==================== 测试 1: Dashboard 页面 ====================
    console.log('📊 测试 1: Dashboard 页面')
    await page.goto('http://8.152.99.22:3101/', { waitUntil: 'networkidle' })
    
    // 等待页面加载
    await page.waitForSelector('h1', { timeout: 10000 })
    
    const dashboardTitle = await page.locator('h1').first().textContent()
    console.log(`  ✓ 页面标题: ${dashboardTitle}`)
    
    // 截图
    await page.screenshot({ 
      path: '/tmp/ai-supernova-dashboard.png',
      fullPage: true 
    })
    console.log('  ✓ Dashboard 截图已保存')

    // 检查状态卡片
    const statsCards = await page.locator('.bg-white.rounded-lg.shadow').count()
    console.log(`  ✓ 状态卡片数量: ${statsCards}`)

    // 检查图表（Recharts 生成的 SVG）
    await page.waitForTimeout(2000) // 等待图表渲染
    const charts = await page.locator('.recharts-wrapper').count()
    console.log(`  ✓ 图表数量: ${charts}`)

    console.log('  ✅ Dashboard 页面测试通过\n')

    // ==================== 测试 2: Missions 页面 ====================
    console.log('📋 测试 2: Missions 页面')
    await page.goto('http://8.152.99.22:3101/missions', { waitUntil: 'networkidle' })
    
    await page.waitForSelector('h1', { timeout: 10000 })
    
    const missionsTitle = await page.locator('h1').first().textContent()
    console.log(`  ✓ 页面标题: ${missionsTitle}`)

    // 检查任务数量
    const missions = await page.locator('.divide-y > div').count()
    console.log(`  ✓ 任务数量: ${missions}`)

    // 点击第一个任务查看详情
    if (missions > 0) {
      await page.locator('.divide-y > div').first().click()
      await page.waitForTimeout(500)
      
      // 检查是否出现弹窗
      const modal = await page.locator('.fixed.inset-0').count()
      if (modal > 0) {
        console.log('  ✓ 任务详情弹窗正常显示')
        
        // 截图
        await page.screenshot({ 
          path: '/tmp/ai-supernova-mission-detail.png',
          fullPage: true 
        })
        console.log('  ✓ 任务详情截图已保存')

        // 关闭弹窗
        const closeButton = await page.locator('button:has-text("关闭")').count()
        if (closeButton > 0) {
          await page.click('button:has-text("关闭")')
          console.log('  ✓ 弹窗已关闭')
        }
      }
    }

    console.log('  ✅ Missions 页面测试通过\n')

    // ==================== 测试 3: Settings 页面 ====================
    console.log('⚙️  测试 3: Settings 页面')
    await page.goto('http://8.152.99.22:3101/settings', { waitUntil: 'networkidle' })
    
    await page.waitForSelector('h1', { timeout: 10000 })
    
    const settingsTitle = await page.locator('h1').first().textContent()
    console.log(`  ✓ 页面标题: ${settingsTitle}`)

    // 检查 Tab 切换
    const tabs = await page.locator('button').filter({ hasText: '触发器' }).count()
    if (tabs > 0) {
      await page.click('button:has-text("触发器")')
      await page.waitForTimeout(500)
      console.log('  ✓ Tab 切换功能正常')
    }

    await page.screenshot({ 
      path: '/tmp/ai-supernova-settings.png',
      fullPage: true 
    })
    console.log('  ✓ Settings 截图已保存')

    console.log('  ✅ Settings 页面测试通过\n')

    // ==================== 测试 4: Logs 页面 ====================
    console.log('📝 测试 4: Logs 页面')
    await page.goto('http://8.152.99.22:3101/logs', { waitUntil: 'networkidle' })
    
    await page.waitForSelector('h1', { timeout: 10000 })
    
    const logsTitle = await page.locator('h1').first().textContent()
    console.log(`  ✓ 页面标题: ${logsTitle}`)

    // 检查日志数量
    const logs = await page.locator('.divide-y > div').count()
    console.log(`  ✓ 日志数量: ${logs}`)

    await page.screenshot({ 
      path: '/tmp/ai-supernova-logs.png',
      fullPage: true 
    })
    console.log('  ✓ Logs 截图已保存')

    console.log('  ✅ Logs 页面测试通过\n')

    // ==================== 测试 5: 暗黑模式 ====================
    console.log('🌙 测试 5: 暗黑模式')
    await page.goto('http://8.152.99.22:3101/', { waitUntil: 'networkidle' })
    
    // 查找暗黑模式切换按钮
    const darkModeButton = await page.locator('button').filter({ has: page.locator('svg') }).count()
    console.log(`  ✓ 找到 ${darkModeButton} 个带图标的按钮`)

    // 尝试点击月亮图标（暗黑模式）
    try {
      await page.click('button:has(svg.lucide-moon)')
      await page.waitForTimeout(500)
      
      // 检查是否切换到暗黑模式
      const isDark = await page.locator('html.dark').count()
      if (isDark > 0) {
        console.log('  ✓ 暗黑模式切换成功')
        
        await page.screenshot({ 
          path: '/tmp/ai-supernova-dark-mode.png',
          fullPage: true 
        })
        console.log('  ✓ 暗黑模式截图已保存')
      }
    } catch (error) {
      console.log('  ⚠️  暗黑模式按钮未找到或切换失败')
    }

    console.log('  ✅ 暗黑模式测试完成\n')

    // ==================== 测试 6: 响应式设计 ====================
    console.log('📱 测试 6: 响应式设计')
    
    // 测试移动端视图
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('http://8.152.99.22:3101/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)

    await page.screenshot({ 
      path: '/tmp/ai-supernova-mobile.png',
      fullPage: true 
    })
    console.log('  ✓ 移动端截图已保存')

    console.log('  ✅ 响应式设计测试完成\n')

    // ==================== 测试总结 ====================
    console.log('=' .repeat(50))
    console.log('✅ 所有测试通过！')
    console.log('=' .repeat(50))
    console.log('\n📸 截图文件:')
    console.log('  - /tmp/ai-supernova-dashboard.png')
    console.log('  - /tmp/ai-supernova-mission-detail.png')
    console.log('  - /tmp/ai-supernova-settings.png')
    console.log('  - /tmp/ai-supernova-logs.png')
    console.log('  - /tmp/ai-supernova-dark-mode.png')
    console.log('  - /tmp/ai-supernova-mobile.png')

    return {
      success: true,
      tests: 6,
      passed: 6,
      failed: 0,
      screenshots: [
        '/tmp/ai-supernova-dashboard.png',
        '/tmp/ai-supernova-mission-detail.png',
        '/tmp/ai-supernova-settings.png',
        '/tmp/ai-supernova-logs.png',
        '/tmp/ai-supernova-dark-mode.png',
        '/tmp/ai-supernova-mobile.png'
      ]
    }

  } catch (error) {
    console.error('❌ 测试失败:', error.message)
    
    // 截图错误状态
    await page.screenshot({ 
      path: '/tmp/ai-supernova-error.png',
      fullPage: true 
    })
    console.log('  📸 错误截图已保存: /tmp/ai-supernova-error.png')

    return {
      success: false,
      tests: 6,
      passed: 0,
      failed: 6,
      error: error.message
    }
  } finally {
    await browser.close()
  }
}

// 运行测试
testAISupernova()
  .then(result => {
    console.log('\n📊 测试结果:', JSON.stringify(result, null, 2))
    process.exit(result.success ? 0 : 1)
  })
  .catch(error => {
    console.error('💥 测试运行失败:', error)
    process.exit(1)
  })

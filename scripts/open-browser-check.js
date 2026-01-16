#!/usr/bin/env node

/**
 * 使用 Playwright 打开浏览器并检查控制台错误
 * 用法: node scripts/open-browser-check.js
 */

const { chromium } = require('playwright');

(async () => {
  console.log('🚀 启动浏览器...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 100 // 减慢操作速度，方便观察
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  // 收集所有消息
  const messages = {
    errors: [],
    warnings: [],
    logs: [],
    pageErrors: [],
    requestFailures: []
  };
  
  // 监听控制台
  page.on('console', msg => {
    const type = msg.type();
    const text = msg.text();
    
    const timestamp = new Date().toLocaleTimeString();
    const prefix = `[${timestamp}] [${type.toUpperCase()}]`;
    
    if (type === 'error') {
      messages.errors.push({ time: timestamp, text });
      console.error(`\x1b[31m${prefix}\x1b[0m ${text}`);
    } else if (type === 'warning') {
      messages.warnings.push({ time: timestamp, text });
      console.warn(`\x1b[33m${prefix}\x1b[0m ${text}`);
    } else {
      messages.logs.push({ time: timestamp, text });
      console.log(`${prefix} ${text}`);
    }
  });
  
  // 监听页面错误
  page.on('pageerror', error => {
    const timestamp = new Date().toLocaleTimeString();
    messages.pageErrors.push({ time: timestamp, error: error.message, stack: error.stack });
    console.error(`\x1b[31m[${timestamp}] [PAGE ERROR]\x1b[0m ${error.message}`);
    if (error.stack) {
      console.error(error.stack);
    }
  });
  
  // 监听请求失败
  page.on('requestfailed', request => {
    const timestamp = new Date().toLocaleTimeString();
    const failure = request.failure();
    const errorText = failure ? failure.errorText : 'Unknown error';
    messages.requestFailures.push({ 
      time: timestamp, 
      url: request.url(), 
      error: errorText 
    });
    console.error(`\x1b[31m[${timestamp}] [REQUEST FAILED]\x1b[0m ${request.url()}`);
    console.error(`  错误: ${errorText}`);
  });
  
  // Mock API（如果需要）
  await page.route('**/auth/login', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ 
        access_token: 'mock-token-12345', 
        username: 'admin', 
        user_id: 1 
      })
    });
  });
  
  await page.route('**/admin/dashboard/metrics', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        consults: 2845,
        consults_growth: "12.5%",
        reports: 2418,
        reports_growth: "8.2%",
        converting_reports: 1620,
        total_clicks: 4110,
        conversion_rate: 67.0,
        click_density: 1.7
      })
    });
  });
  
  await page.route('**/admin/dashboard/funnel', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        v1: 2845,
        v2: 2418,
        v3: 1620
      })
    });
  });
  
  await page.route('**/admin/dashboard/distribution', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        distribution: [
          { name: "免疫及血液赛道", value: 50, color: "bg-primary" },
          { name: "神经赛道", value: 13, color: "bg-success" },
          { name: "无（话题无关）", value: 3, color: "bg-warning" },
          { name: "骨骼与代谢赛道", value: 3, color: "bg-secondary" }
        ]
      })
    });
  });
  
  try {
    console.log('📄 打开登录页面...');
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
    
    console.log('✅ 登录页面已加载\n');
    console.log('⏳ 等待 2 秒...\n');
    await page.waitForTimeout(2000);
    
    console.log('🔐 填写登录信息...');
    await page.fill('input[type="text"]', 'admin');
    await page.fill('input[type="password"]', 'admin123');
    
    console.log('🖱️  点击登录按钮...\n');
    await page.click('button.submit-btn');
    
    console.log('⏳ 等待页面跳转...\n');
    await page.waitForURL('http://localhost:5173/', { timeout: 10000 });
    await page.waitForLoadState('networkidle');
    
    console.log('✅ 已登录并跳转到首页\n');
    console.log('⏳ 等待页面内容加载（5秒）...\n');
    await page.waitForTimeout(5000);
    
    // 检查页面内容
    const pageTitle = await page.locator('.page-title').textContent().catch(() => null);
    const bodyText = await page.textContent('body');
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 页面状态检查');
    console.log('='.repeat(60));
    console.log(`页面标题: ${pageTitle || '未找到'}`);
    console.log(`页面内容长度: ${bodyText?.length || 0} 字符`);
    console.log(`页面是否为空: ${!bodyText || bodyText.length < 100 ? '❌ 是' : '✅ 否'}`);
    
    // 汇总消息
    console.log('\n' + '='.repeat(60));
    console.log('📋 控制台消息汇总');
    console.log('='.repeat(60));
    console.log(`总日志数: ${messages.logs.length}`);
    console.log(`警告数: ${messages.warnings.length}`);
    console.log(`错误数: ${messages.errors.length}`);
    console.log(`页面错误数: ${messages.pageErrors.length}`);
    console.log(`请求失败数: ${messages.requestFailures.length}`);
    
    if (messages.warnings.length > 0) {
      console.log('\n⚠️  警告详情:');
      messages.warnings.forEach((warn, i) => {
        console.log(`  ${i + 1}. [${warn.time}] ${warn.text}`);
      });
    }
    
    if (messages.errors.length > 0) {
      console.log('\n❌ 控制台错误详情:');
      messages.errors.forEach((err, i) => {
        console.log(`  ${i + 1}. [${err.time}] ${err.text}`);
      });
    }
    
    if (messages.pageErrors.length > 0) {
      console.log('\n💥 页面错误详情:');
      messages.pageErrors.forEach((err, i) => {
        console.log(`  ${i + 1}. [${err.time}] ${err.error}`);
        if (err.stack) {
          console.log(`     堆栈: ${err.stack.split('\n')[1]?.trim()}`);
        }
      });
    }
    
    if (messages.requestFailures.length > 0) {
      console.log('\n🔴 请求失败详情:');
      messages.requestFailures.forEach((req, i) => {
        console.log(`  ${i + 1}. [${req.time}] ${req.url}`);
        console.log(`     错误: ${req.error}`);
      });
    }
    
    // 过滤关键错误
    const criticalErrors = [
      ...messages.errors,
      ...messages.pageErrors.map(e => ({ time: e.time, text: e.error }))
    ].filter(err => {
      const text = err.text.toLowerCase();
      return !text.includes('favicon') && 
             !text.includes('404') &&
             !text.includes('failed to load resource') &&
             !text.includes('net::err');
    });
    
    console.log('\n' + '='.repeat(60));
    if (criticalErrors.length === 0 && messages.requestFailures.length === 0) {
      console.log('✅ 未发现关键错误！页面运行正常。');
    } else {
      console.log(`⚠️  发现 ${criticalErrors.length} 个关键错误`);
    }
    console.log('='.repeat(60));
    
    console.log('\n💡 提示: 浏览器窗口将保持打开 30 秒，您可以手动检查。');
    console.log('   按 Ctrl+C 可以提前关闭。\n');
    
    // 保持浏览器打开 30 秒
    await page.waitForTimeout(30000);
    
  } catch (error) {
    console.error('\n❌ 发生错误:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
  } finally {
    await browser.close();
    console.log('\n👋 浏览器已关闭');
  }
})();


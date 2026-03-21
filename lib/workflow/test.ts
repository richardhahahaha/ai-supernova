// 工作流引擎测试脚本（无数据库依赖）
// 验证核心功能是否正常工作

console.log('='.repeat(60));
console.log('工作流引擎测试（无数据库）');
console.log('='.repeat(60));

// 测试1: 简单工作流
async function testSimpleFlow() {
  console.log('\n测试1: 简单工作流');
  console.log('-'.repeat(60));
  
  // 内联定义，避免导入依赖
  const { createFlow, FlowEngine } = await import('./workflow-engine');
  const { FlowState, StepContext } = await import('./types');
  
  const definition = createFlow('test-simple', '简单测试')
    .start('step1', async (ctx: any) => {
      console.log('  ✓ Step 1 执行');
      return { step1: 'completed' };
    })
    .step('step2', async (ctx: any) => {
      console.log('  ✓ Step 2 执行');
      return { step2: 'completed' };
    })
    .persist(false) // 测试时不持久化
    .build();

  const engine = new FlowEngine(definition, {
    persistToDatabase: false, // 关键：不连接数据库
    emitEvents: false
  });

  const instance = await engine.start({ test: true });
  
  if (instance.status === 'completed') {
    console.log('  ✅ 简单工作流测试通过');
    return true;
  } else {
    console.log('  ❌ 简单工作流测试失败');
    return false;
  }
}

// 测试2: 条件分支
async function testRouter() {
  console.log('\n测试2: 条件分支');
  console.log('-'.repeat(60));
  
  const { createFlow, FlowEngine } = await import('./workflow-engine');
  
  const definition = createFlow('test-router', '条件分支测试')
    .start('check', async (ctx: any) => {
      const value = 0.7; // 固定值，确保走 valid 路径
      console.log(`  ✓ Check: ${value}`);
      return { value, isValid: value > 0.5 };
    })
    .router('check', (state: any) => {
      return state.isValid ? 'valid' : 'invalid';
    })
    .step('valid', async (ctx: any) => {
      console.log('  ✓ Valid 路径执行');
      return { path: 'valid' };
    })
    .step('invalid', async (ctx: any) => {
      console.log('  ✓ Invalid 路径执行');
      return { path: 'invalid' };
    })
    .persist(false)
    .build();

  const engine = new FlowEngine(definition, {
    persistToDatabase: false,
    emitEvents: false
  });

  const instance = await engine.start();
  
  if (instance.status === 'completed' && (instance.state as any).path === 'valid') {
    console.log('  ✅ 条件分支测试通过');
    return true;
  } else {
    console.log('  ❌ 条件分支测试失败');
    return false;
  }
}

// 测试3: 事件监听
async function testEvents() {
  console.log('\n测试3: 事件监听');
  console.log('-'.repeat(60));
  
  const { createFlow, FlowEngine } = await import('./workflow-engine');
  
  const definition = createFlow('test-events', '事件监听测试')
    .start('step1', async (ctx: any) => {
      return { step1: 'done' };
    })
    .persist(false)
    .build();

  const engine = new FlowEngine(definition, {
    persistToDatabase: false,
    emitEvents: true
  });

  let eventReceived = false;

  engine.on('step:start', (event) => {
    if (event.payload.stepId === 'step1') {
      console.log('  ✓ step:start 事件接收');
      eventReceived = true;
    }
  });

  engine.on('step:complete', (event) => {
    if (event.payload.stepId === 'step1') {
      console.log('  ✓ step:complete 事件接收');
    }
  });

  engine.on('flow:complete', (event) => {
    console.log('  ✓ flow:complete 事件接收');
  });

  const instance = await engine.start();
  
  if (instance.status === 'completed' && eventReceived) {
    console.log('  ✅ 事件监听测试通过');
    return true;
  } else {
    console.log('  ❌ 事件监听测试失败');
    return false;
  }
}

// 测试4: 状态传递
async function testStatePropagation() {
  console.log('\n测试4: 状态传递');
  console.log('-'.repeat(60));
  
  const { createFlow, FlowEngine } = await import('./workflow-engine');
  
  const definition = createFlow('test-state', '状态传递测试')
    .start('step1', async (ctx: any) => {
      return { count: 1 };
    })
    .step('step2', async (ctx: any) => {
      const state = ctx.state as any;
      return { count: state.count + 1 };
    })
    .step('step3', async (ctx: any) => {
      const state = ctx.state as any;
      return { count: state.count + 1 };
    })
    .persist(false)
    .build();

  const engine = new FlowEngine(definition, {
    persistToDatabase: false,
    emitEvents: false
  });

  const instance = await engine.start();
  
  if (instance.status === 'completed' && (instance.state as any).count === 3) {
    console.log('  ✅ 状态传递测试通过');
    return true;
  } else {
    console.log('  ❌ 状态传递测试失败');
    console.log('  Expected count: 3, Actual:', (instance.state as any).count);
    return false;
  }
}

// 运行所有测试
async function runTests() {
  try {
    const results = [
      await testSimpleFlow(),
      await testRouter(),
      await testEvents(),
      await testStatePropagation()
    ];

    console.log('\n' + '='.repeat(60));
    console.log('测试结果汇总');
    console.log('='.repeat(60));
    
    const passed = results.filter(r => r).length;
    const total = results.length;
    
    console.log(`通过: ${passed}/${total}`);
    
    if (passed === total) {
      console.log('✅ 所有测试通过！');
      process.exit(0);
    } else {
      console.log('❌ 部分测试失败');
      process.exit(1);
    }
  } catch (error) {
    console.error('测试执行错误:', error);
    process.exit(1);
  }
}

// 运行
runTests();

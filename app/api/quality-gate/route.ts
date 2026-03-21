// 强制质量门控 - 确保每步产出真实可验证
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { stepId, agentId, output, deliverables } = body;

  const validations: any[] = [];
  let passed = true;

  // 根据步骤类型进行验证
  switch (stepId) {
    case 'backend-develop':
      // 验证Backend开发产出
      const hasCode = deliverables?.files?.length > 0;
      const hasAPI = deliverables?.apis?.length > 0;
      
      validations.push({
        check: '文件创建',
        passed: hasCode,
        details: hasCode ? `创建了 ${deliverables.files.length} 个文件` : '未创建任何文件'
      });

      validations.push({
        check: 'API实现',
        passed: hasAPI,
        details: hasAPI ? `实现了 ${deliverables.apis.length} 个API` : '未实现任何API'
      });

      passed = hasCode || hasAPI;
      break;

    case 'qa-test':
      // 验证QA测试结果
      const allTestsPassed = output?.report?.summary?.failedTests === 0;
      const hasCoverage = (output?.report?.summary?.coverage || 0) >= 50;

      validations.push({
        check: '测试通过',
        passed: allTestsPassed,
        details: allTestsPassed ? '所有测试通过' : `${output?.report?.summary?.failedTests} 个测试失败`
      });

      validations.push({
        check: '代码覆盖率',
        passed: hasCoverage,
        details: `覆盖率: ${output?.report?.summary?.coverage || 0}%`
      });

      passed = allTestsPassed; // 强制：测试必须全部通过
      break;

    case 'cto-review':
      // 验证CTO审查
      const approved = output?.report?.status === 'approved';
      const codeQuality = (output?.report?.summary?.codeQualityScore || 0) >= 70;

      validations.push({
        check: '代码审查通过',
        passed: approved,
        details: approved ? 'CTO批准' : 'CTO未批准'
      });

      validations.push({
        check: '代码质量分数',
        passed: codeQuality,
        details: `质量分: ${output?.report?.summary?.codeQualityScore || 0}/100`
      });

      passed = approved && codeQuality;
      break;

    default:
      // 默认验证：有产出即可
      const hasOutput = output !== undefined && output !== null;
      validations.push({
        check: '产出验证',
        passed: hasOutput,
        details: hasOutput ? '有产出' : '无产出'
      });
      passed = hasOutput;
  }

  return NextResponse.json({
    stepId,
    agentId,
    passed,
    validations,
    action: passed ? 'continue' : 'block',
    message: passed 
      ? '质量门控通过，可以继续' 
      : '质量门控未通过，需要返工',
    timestamp: new Date().toISOString()
  });
}

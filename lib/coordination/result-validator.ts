/**
 * 结果验证机制
 * 
 * 核心功能：
 * 1. 多维度验证（功能、质量、性能、安全等）
 * 2. 自动化检查
 * 3. 反馈生成
 * 4. 修订建议
 */

import {
  Task,
  ValidationResult,
  ValidationCheck,
  ValidationType
} from './types';

// ============================================================================
// 验证配置
// ============================================================================

const VALIDATION_CONFIG = {
  // 最低通过分数
  min_pass_score: 0.7,
  
  // 各类验证的权重
  weights: {
    [ValidationType.FUNCTIONAL]: 0.30,
    [ValidationType.CODE_QUALITY]: 0.20,
    [ValidationType.COMPLETENESS]: 0.20,
    [ValidationType.PERFORMANCE]: 0.15,
    [ValidationType.SECURITY]: 0.10,
    [ValidationType.USER_ACCEPTANCE]: 0.05
  },
  
  // 是否需要修订的阈值
  revision_threshold: 0.5
};

// ============================================================================
// 验证器接口
// ============================================================================

interface Validator {
  type: ValidationType;
  validate(task: Task, result: any): Promise<ValidationCheck>;
}

// ============================================================================
// 功能性验证器
// ============================================================================

class FunctionalValidator implements Validator {
  type = ValidationType.FUNCTIONAL;
  
  async validate(task: Task, result: any): Promise<ValidationCheck> {
    const checks: string[] = [];
    let score = 1.0;
    
    // 检查是否满足任务描述中的功能需求
    if (task.description) {
      // 关键词检查
      const keywords = this.extractKeywords(task.description);
      const resultStr = JSON.stringify(result).toLowerCase();
      
      for (const keyword of keywords) {
        if (!resultStr.includes(keyword)) {
          checks.push(`缺少关键内容: ${keyword}`);
          score -= 0.2;
        }
      }
    }
    
    // 检查是否有输出
    if (!result || Object.keys(result).length === 0) {
      checks.push('结果为空');
      score = 0.0;
    }
    
    // 检查是否有错误
    if (result.error) {
      checks.push(`执行错误: ${result.error}`);
      score -= 0.5;
    }
    
    return {
      name: '功能性验证',
      passed: score >= 0.6,
      score: Math.max(0, score),
      details: checks.length > 0 ? checks.join('; ') : '功能验证通过'
    };
  }
  
  private extractKeywords(text: string): string[] {
    // 简单的关键词提取（实际应使用 NLP）
    const stopWords = new Set(['的', '了', '在', '是', '和', '与', '或', '等', '为', '对']);
    const words = text.toLowerCase().split(/\s+/);
    return words.filter(w => w.length > 2 && !stopWords.has(w)).slice(0, 10);
  }
}

// ============================================================================
// 代码质量验证器
// ============================================================================

class CodeQualityValidator implements Validator {
  type = ValidationType.CODE_QUALITY;
  
  async validate(task: Task, result: any): Promise<ValidationCheck> {
    let score = 1.0;
    const checks: string[] = [];
    
    // 如果结果是代码，进行质量检查
    if (result.code || result.files) {
      const code = result.code || JSON.stringify(result.files);
      
      // 检查代码长度（过长或过短）
      const lineCount = code.split('\n').length;
      if (lineCount < 5) {
        checks.push('代码过短，可能不完整');
        score -= 0.3;
      } else if (lineCount > 500) {
        checks.push('代码过长，建议拆分');
        score -= 0.1;
      }
      
      // 检查是否有注释
      if (!code.includes('//') && !code.includes('/*') && !code.includes('#')) {
        checks.push('缺少代码注释');
        score -= 0.1;
      }
      
      // 检查是否有错误处理
      if (!code.includes('try') && !code.includes('catch') && !code.includes('error')) {
        checks.push('缺少错误处理');
        score -= 0.1;
      }
    } else {
      // 非代码任务，给予默认高分
      checks.push('非代码任务，跳过代码质量检查');
      score = 0.9;
    }
    
    return {
      name: '代码质量验证',
      passed: score >= 0.7,
      score: Math.max(0, score),
      details: checks.length > 0 ? checks.join('; ') : '代码质量良好'
    };
  }
}

// ============================================================================
// 性能验证器
// ============================================================================

class PerformanceValidator implements Validator {
  type = ValidationType.PERFORMANCE;
  
  async validate(task: Task, result: any): Promise<ValidationCheck> {
    let score = 1.0;
    const checks: string[] = [];
    
    // 检查执行时间
    if (result.execution_time) {
      const execTime = result.execution_time;
      
      if (execTime > 60000) { // 超过1分钟
        checks.push(`执行时间过长: ${(execTime / 1000).toFixed(2)}s`);
        score -= 0.3;
      } else if (execTime > 30000) { // 超过30秒
        checks.push(`执行时间较长: ${(execTime / 1000).toFixed(2)}s`);
        score -= 0.1;
      }
    }
    
    // 检查资源使用
    if (result.memory_usage) {
      const memMB = result.memory_usage / (1024 * 1024);
      if (memMB > 500) {
        checks.push(`内存使用过高: ${memMB.toFixed(2)}MB`);
        score -= 0.2;
      }
    }
    
    if (checks.length === 0) {
      checks.push('性能验证通过');
    }
    
    return {
      name: '性能验证',
      passed: score >= 0.7,
      score: Math.max(0, score),
      details: checks.join('; ')
    };
  }
}

// ============================================================================
// 安全性验证器
// ============================================================================

class SecurityValidator implements Validator {
  type = ValidationType.SECURITY;
  
  async validate(task: Task, result: any): Promise<ValidationCheck> {
    let score = 1.0;
    const checks: string[] = [];
    
    // 检查是否包含敏感信息
    const resultStr = JSON.stringify(result);
    
    // API密钥检查
    if (/sk-[a-zA-Z0-9]{32,}/.test(resultStr)) {
      checks.push('可能泄露API密钥');
      score -= 0.5;
    }
    
    // 密码检查
    if (/password\s*[=:]\s*['"][^'"]{8,}['"]/.test(resultStr)) {
      checks.push('可能泄露密码');
      score -= 0.5;
    }
    
    // SQL注入检查（针对代码输出）
    if (result.code && result.code.includes('query + ')) {
      checks.push('可能存在SQL注入风险');
      score -= 0.3;
    }
    
    if (checks.length === 0) {
      checks.push('安全验证通过');
    }
    
    return {
      name: '安全性验证',
      passed: score >= 0.7,
      score: Math.max(0, score),
      details: checks.join('; ')
    };
  }
}

// ============================================================================
// 完整性验证器
// ============================================================================

class CompletenessValidator implements Validator {
  type = ValidationType.COMPLETENESS;
  
  async validate(task: Task, result: any): Promise<ValidationCheck> {
    let score = 1.0;
    const checks: string[] = [];
    
    // 检查任务是否完成
    if (result.status === 'incomplete') {
      checks.push('任务未完成');
      score = 0.0;
    }
    
    // 检查是否有待办事项
    if (result.todos && result.todos.length > 0) {
      const incompleteTodos = result.todos.filter((t: any) => !t.completed);
      if (incompleteTodos.length > 0) {
        checks.push(`还有${incompleteTodos.length}个待办事项未完成`);
        score -= 0.2;
      }
    }
    
    // 检查是否有依赖未满足
    if (task.dependencies && task.dependencies.length > 0) {
      if (!result.dependencies_satisfied) {
        checks.push('依赖未满足');
        score -= 0.3;
      }
    }
    
    if (checks.length === 0) {
      checks.push('完整性验证通过');
    }
    
    return {
      name: '完整性验证',
      passed: score >= 0.7,
      score: Math.max(0, score),
      details: checks.join('; ')
    };
  }
}

// ============================================================================
// 用户验收验证器
// ============================================================================

class UserAcceptanceValidator implements Validator {
  type = ValidationType.USER_ACCEPTANCE;
  
  async validate(task: Task, result: any): Promise<ValidationCheck> {
    let score = 0.8; // 默认给予较高分数
    const checks: string[] = [];
    
    // 检查是否满足用户故事（如果有）
    if (task.description.toLowerCase().includes('作为')) {
      // 简单的用户故事格式检查
      if (!result.user_story_satisfied) {
        checks.push('可能未满足用户故事要求');
        score -= 0.2;
      }
    }
    
    // 检查是否有用户反馈
    if (result.user_feedback) {
      if (result.user_feedback.positive) {
        score = 1.0;
        checks.push('用户反馈积极');
      } else {
        score -= 0.3;
        checks.push('用户反馈需要关注');
      }
    }
    
    if (checks.length === 0) {
      checks.push('用户验收验证通过（自动化）');
    }
    
    return {
      name: '用户验收验证',
      passed: score >= 0.7,
      score: Math.max(0, score),
      details: checks.join('; ')
    };
  }
}

// ============================================================================
// 验证管理器
// ============================================================================

export class ResultValidator {
  private validators: Validator[];
  
  constructor() {
    this.validators = [
      new FunctionalValidator(),
      new CodeQualityValidator(),
      new PerformanceValidator(),
      new SecurityValidator(),
      new CompletenessValidator(),
      new UserAcceptanceValidator()
    ];
  }
  
  /**
   * 验证任务结果
   */
  async validateTask(task: Task, result: any): Promise<ValidationResult> {
    // 并行执行所有验证器
    const checkPromises = this.validators.map(v => v.validate(task, result));
    const checks = await Promise.all(checkPromises);
    
    // 计算总分数
    let totalScore = 0;
    for (const check of checks) {
      const weight = VALIDATION_CONFIG.weights[check.name as ValidationType] || 0.1;
      totalScore += check.score * weight;
    }
    
    // 收集反馈
    const feedback = checks
      .filter(c => !c.passed)
      .map(c => `${c.name}: ${c.details}`);
    
    // 判断是否需要修订
    const requiresRevision = totalScore < VALIDATION_CONFIG.revision_threshold;
    
    return {
      task_id: task.id,
      passed: totalScore >= VALIDATION_CONFIG.min_pass_score,
      score: totalScore,
      checks,
      feedback,
      requires_revision: requiresRevision
    };
  }
  
  /**
   * 快速验证（仅功能性和完整性）
   */
  async quickValidate(task: Task, result: any): Promise<ValidationResult> {
    const functionalValidator = new FunctionalValidator();
    const completenessValidator = new CompletenessValidator();
    
    const checks = await Promise.all([
      functionalValidator.validate(task, result),
      completenessValidator.validate(task, result)
    ]);
    
    const totalScore = (checks[0].score + checks[1].score) / 2;
    
    return {
      task_id: task.id,
      passed: totalScore >= VALIDATION_CONFIG.min_pass_score,
      score: totalScore,
      checks,
      feedback: checks.filter(c => !c.passed).map(c => c.details),
      requires_revision: totalScore < VALIDATION_CONFIG.revision_threshold
    };
  }
  
  /**
   * 自定义验证
   */
  async customValidate(
    task: Task,
    result: any,
    validationTypes: ValidationType[]
  ): Promise<ValidationResult> {
    const validators = this.validators.filter(v => 
      validationTypes.includes(v.type)
    );
    
    const checks = await Promise.all(
      validators.map(v => v.validate(task, result))
    );
    
    const totalScore = checks.reduce((sum, check) => sum + check.score, 0) / checks.length;
    
    return {
      task_id: task.id,
      passed: totalScore >= VALIDATION_CONFIG.min_pass_score,
      score: totalScore,
      checks,
      feedback: checks.filter(c => !c.passed).map(c => c.details),
      requires_revision: totalScore < VALIDATION_CONFIG.revision_threshold
    };
  }
}

// 导出单例
export const resultValidator = new ResultValidator();

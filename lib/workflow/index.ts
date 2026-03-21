/**
 * 工作流引擎
 * 参考 CrewAI Flows
 */

export { WorkflowEngine } from './engine';
export type { FlowDefinition, FlowContext, FlowStep, FlowStatus } from './types';
export { start, listen, router, persist } from './decorators';

/**
 * 示例：产品开发工作流
 */
import { FlowDefinition } from './types';

export const PRODUCT_DEV_WORKFLOW: FlowDefinition = {
  id: 'product-development',
  name: '产品开发工作流',
  description: '完整的产品开发流程',
  steps: [
    {
      id: 'review',
      name: '需求审查',
      type: 'start',
      status: 'pending',
      handler: 'ceo'
    },
    {
      id: 'analysis',
      name: '需求分析',
      type: 'listen',
      status: 'pending',
      handler: 'pm',
      dependencies: ['review']
    },
    {
      id: 'design',
      name: '产品设计',
      type: 'listen',
      status: 'pending',
      handler: 'ux',
      dependencies: ['analysis']
    },
    {
      id: 'develop',
      name: '技术开发',
      type: 'listen',
      status: 'pending',
      handler: 'backend',
      dependencies: ['design']
    },
    {
      id: 'test',
      name: '质量测试',
      type: 'listen',
      status: 'pending',
      handler: 'qa',
      dependencies: ['develop']
    },
    {
      id: 'deploy',
      name: '部署上线',
      type: 'listen',
      status: 'pending',
      handler: 'devops',
      dependencies: ['test']
    }
  ],
  persistence: true
};

/**
 * 工作流装饰器
 * 参考 CrewAI Flows
 */

/**
 * 标记流程起始点
 */
export function start(): MethodDecorator {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    return {
      ...descriptor,
      value: function (...args: any[]) {
        return target.apply(this, args);
      }
    };
  };
}

/**
 * 监听上游步骤
 */
export function listen(upstreamStep: string): MethodDecorator {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    return {
      ...descriptor,
      value: function (...args: any[]) {
        return target.apply(this, args);
      }
    };
  };
}

/**
 * 条件路由
 */
export function router(upstreamStep: string): MethodDecorator {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    return {
      ...descriptor,
      value: function (...args: any[]) {
        return target.apply(this, args);
      }
    };
  };
}

/**
 * 持久化装饰器
 */
export function persist(): ClassDecorator {
  return function (constructor: Function) {
    return class extends constructor {
      constructor(...args: any[]) {
        super(...args);
        // 自动加载持久化状态
      }
    };
  };
}

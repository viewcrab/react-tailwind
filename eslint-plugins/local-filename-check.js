// eslint-plugins/local-filename-check.js
import path from 'path';

export default {
  rules: {
    'check-filename': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Custom filename validation supporting dynamic routes like [id]',
        },
        schema: [
          {
            type: 'object',
            properties: {
              pattern: { type: 'string' }
            },
            additionalProperties: false,
          },
        ],
      },
      create(context) {
        return {
          Program(node) {
            const filename = context.filename || context.getFilename();
            const basename = path.basename(filename);

            // 获取配置的正则字符串
            const options = context.options[0] || {};
            const patternStr = options.pattern || '.*';
            const regex = new RegExp(patternStr);
            
            if (!regex.test(basename) && basename.indexOf('.page.tsx') > 1) {
              context.report({
                node,
                message: `文件名 "${basename}" 不符合规范，必须匹配正则: ${patternStr}`,
              });
            }
          }
        };
      }
    }
  }
};
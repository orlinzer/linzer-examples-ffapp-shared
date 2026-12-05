/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'layer0-contracts-pure-ts',
      severity: 'error',
      comment: '@ffapp/contracts (Layer 0) must stay pure TS + zod with zero Node builtins, NestJS, DB, DOM, or RN.',
      from: { path: '^packages/contracts/src' },
      to: {
        path: '^(node:|packages/(tokens|api-client|core|ui-web))|node_modules/(@nestjs|react|react-dom|react-native|pg|drizzle-orm|ioredis)',
      },
    },
    {
      name: 'layer1-no-dom-rn-nestjs',
      severity: 'error',
      comment: 'Layer 1 packages (@ffapp/tokens, @ffapp/api-client, @ffapp/core) cannot import DOM, React DOM, React Native, or NestJS.',
      from: { path: '^packages/(tokens|api-client|core)/src' },
      to: {
        path: '^packages/ui-web|node_modules/(@nestjs|react-dom|react-native|next|electron)',
      },
    },
    {
      name: 'layer2-ui-web-no-rn-nestjs',
      severity: 'error',
      comment: '@ffapp/ui-web (Layer 2) is for React DOM / Web / Desktop only; no React Native or NestJS.',
      from: { path: '^packages/ui-web/src' },
      to: {
        path: 'node_modules/(@nestjs|react-native)',
      },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.base.json' },
  },
};

/**
 * Removes every `dlog.<level>(...)` call (and its arguments) from store builds,
 * so no debug logging code or data gathering ships. Debug builds keep them:
 * Metro development bundles, or release bundles made with EXPO_PUBLIC_RB_DEBUG=1.
 */
module.exports = function stripDebug(api) {
  const isDev = api.caller((caller) => Boolean(caller && caller.isDev));
  const keep = isDev || process.env.EXPO_PUBLIC_RB_DEBUG === '1';
  api.cache.using(() => `${isDev}|${process.env.EXPO_PUBLIC_RB_DEBUG}`);
  const t = api.types;
  return {
    name: 'rb-strip-debug',
    visitor: keep ? {} : {
      CallExpression(path) {
        const callee = path.node.callee;
        if (!t.isMemberExpression(callee) || !t.isIdentifier(callee.object, { name: 'dlog' })) return;
        if (t.isExpressionStatement(path.parent)) path.parentPath.remove();
        else path.replaceWith(t.unaryExpression('void', t.numericLiteral(0)));
      },
    },
  };
};

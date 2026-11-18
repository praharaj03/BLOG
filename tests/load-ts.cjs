const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');

// Run application modules with explicit dependency substitutes, without a live database.
exports.loadTs = function loadTs(file, mocks = {}, cache = new Map()) {
  const filename = path.resolve(root, file);
  if (cache.has(filename)) return cache.get(filename).exports;
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  cache.set(filename, module);
  const nativeRequire = createRequire(filename);
  function requireModule(specifier) {
    if (Object.hasOwn(mocks, specifier)) return mocks[specifier];
    const local = specifier.startsWith('@/') ? path.join(root, specifier.slice(2)) : specifier.startsWith('.') ? path.resolve(path.dirname(filename), specifier) : null;
    if (local) {
      const target = [local, `${local}.ts`, `${local}.tsx`, path.join(local, 'index.ts')].find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      if (target?.endsWith('.ts') || target?.endsWith('.tsx')) return loadTs(target, mocks, cache);
    }
    return nativeRequire(specifier);
  }
  vm.runInThisContext(`(function(require,module,exports,__filename,__dirname){${output}\n})`, { filename })(requireModule, module, module.exports, filename, path.dirname(filename));
  return module.exports;
};

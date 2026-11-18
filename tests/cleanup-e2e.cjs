const fs = require('node:fs');
const path = require('node:path');

module.exports = function cleanup() {
  const root = path.resolve(__dirname, '..');
  const directory = path.join(root, 'app', 'qa-regression-preview');
  const page = path.join(directory, 'page.tsx');
  if (fs.existsSync(page)) {
    const fixture = fs.readFileSync(path.join(__dirname, 'fixtures', 'qa-page.tsx.txt'), 'utf8');
    if (fs.readFileSync(page, 'utf8') !== fixture) throw new Error('Preserving an unexpectedly changed QA file.');
    fs.unlinkSync(page);
  }
  if (fs.existsSync(directory) && fs.readdirSync(directory).length === 0) fs.rmdirSync(directory);
  const typesDirectory = path.join(root, '.next', 'types', 'app', 'qa-regression-preview');
  const generatedPage = path.join(typesDirectory, 'page.ts');
  if (fs.existsSync(generatedPage)) {
    if (!fs.readFileSync(generatedPage, 'utf8').includes('qa-regression-preview')) throw new Error('Unexpected generated QA types.');
    fs.unlinkSync(generatedPage);
  }
  if (fs.existsSync(typesDirectory) && fs.readdirSync(typesDirectory).length === 0) fs.rmdirSync(typesDirectory);
};

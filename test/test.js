import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import detective from '../index.js';

function test(source, dependencies, options) {
  assert.equal(detective(source, options), dependencies);
}

const errorSuite = suite('error handling');

errorSuite('does not throw for empty files', () => {
  assert.not.throws(() => {
    detective('');
  });
});

errorSuite('throws if the given content is not a string', () => {
  assert.throws(() => {
    detective(() => {});
  }, err => err instanceof Error && err.message === 'content is not a string');
});

errorSuite('throws if called with no arguments', () => {
  assert.throws(() => {
    detective();
  }, err => err instanceof Error && err.message === 'content not given');
});

errorSuite('does not throw on broken syntax', () => {
  assert.not.throws(() => {
    detective('@');
  });
});

errorSuite('supplies an empty object as the "parsed" ast when there is a parse error', () => {
  test('|', []);
  assert.equal(detective.ast, {});
});

errorSuite.run();

const sassSuite = suite('sass');

sassSuite('exposes the parsed AST without circular references', () => {
  test('@import "_foo.sass"', ['_foo.sass']);
  assert.is(detective.ast.type, 'stylesheet');
  assert.not.throws(() => JSON.stringify(detective.ast));
});

sassSuite('preserves nested imports, duplicate paths and URL order', () => {
  const source = `@import "a", "b"
.card
  background: url(icon.png)
  @import "nested"
@import "a"`;

  test(source, ['a', 'b', 'nested', 'a']);
  test(source, ['a', 'b', 'icon.png', 'nested', 'a'], { url: true });
});

sassSuite('returns the dependencies of the given .sass file content', () => {
  test('@import _foo', ['_foo']);
  test('@import        _foo', ['_foo']);
  test('@import reset', ['reset']);
});

sassSuite('returns the url dependencies when url is enabled', () => {
  test(
    `@font-face
  font-family: "Trickster"
  src: local("Trickster"), url("trickster-COLRv1.otf") format("opentype") tech(color-COLRv1), url("trickster-outline.otf") format("opentype"), url("trickster-outline.woff") format("woff")`,
    [
      'trickster-COLRv1.otf',
      'trickster-outline.otf',
      'trickster-outline.woff'
    ],
    { url: true }
  );

  test(
    'body\n  div\n    background: no-repeat center/80% url("foo.png")',
    ['foo.png'],
    { url: true }
  );

  test(
    'body\n  div\n    background: no-repeat center/80% url(foo.png)',
    ['foo.png'],
    { url: true }
  );
});

sassSuite.run();

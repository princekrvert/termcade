import test from 'node:test';
import assert from 'node:assert/strict';
import { GO_PROJECT_FILES } from '../data/goProjectFiles';
import {
  generateBashBootstrapScript,
  generatePowerShellBootstrapScript,
} from './scaffoldGenerator';

test('bootstrap script generators include all Go files and go mod tidy', () => {
  const bash = generateBashBootstrapScript(GO_PROJECT_FILES);
  const ps = generatePowerShellBootstrapScript(GO_PROJECT_FILES);

  assert.ok(bash.includes('README.md'));
  assert.ok(bash.includes('cmd/termcade/main.go'));
  assert.ok(bash.includes('internal/security/integrity.go'));
  assert.ok(bash.includes('internal/games/snake/model.go'));
  assert.ok(bash.includes('internal/games/pokemon/model.go'));
  assert.ok(bash.includes('go mod tidy'));

  assert.ok(ps.includes('README.md'));
  assert.ok(ps.includes('cmd\\termcade\\main.go'));
  assert.ok(ps.includes('internal\\storage\\sqlite.go'));
  assert.ok(ps.includes('go mod tidy'));
});

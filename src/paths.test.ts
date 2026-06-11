import * as os from 'os';
import * as path from 'path';
import { _expandTilde, _resolvePathInput, COMPANY_SUBDIR, _getBrainDir, getCompanyDir } from './paths';
import { __setConfig, __clearConfig } from './__mocks__/vscode';

// Grab system homedir for assertions
const HOME = os.homedir();

describe('_expandTilde', () => {
  it('returns empty string for empty input', () => {
    expect(_expandTilde('')).toBe('');
  });

  it('returns empty string for whitespace-only input', () => {
    expect(_expandTilde('   ')).toBe('');
  });

  it('expands ~ to home directory', () => {
    expect(_expandTilde('~')).toBe(HOME);
  });

  it('expands ~/ prefix to home directory', () => {
    const result = _expandTilde('~/Documents/brain');
    expect(result).toBe(path.join(HOME, 'Documents/brain'));
  });

  it('does not expand ~ in the middle of a path', () => {
    expect(_expandTilde('/some/~path')).toBe('/some/~path');
  });

  it('trims whitespace before processing', () => {
    expect(_expandTilde('  ~/foo  ')).toBe(path.join(HOME, 'foo'));
  });

  it('returns absolute paths unchanged', () => {
    expect(_expandTilde('/usr/local/bin')).toBe('/usr/local/bin');
  });
});

describe('_resolvePathInput', () => {
  it('returns empty string for null/undefined/empty', () => {
    expect(_resolvePathInput('')).toBe('');
    expect(_resolvePathInput('   ')).toBe('');
  });

  it('expands ~ and returns normalized absolute path', () => {
    const result = _resolvePathInput('~/my-brain');
    expect(result).toBe(path.normalize(path.join(HOME, 'my-brain')));
  });

  it('expands ~/ prefix', () => {
    const result = _resolvePathInput('~/a/b/c');
    expect(result).toBe(path.normalize(path.join(HOME, 'a/b/c')));
  });

  it('returns normalized absolute paths as-is', () => {
    const result = _resolvePathInput('/home/user/brain');
    expect(result).toBe(path.normalize('/home/user/brain'));
  });

  it('rejects relative paths (returns empty string)', () => {
    expect(_resolvePathInput('relative/path')).toBe('');
    expect(_resolvePathInput('./local')).toBe('');
    expect(_resolvePathInput('../parent')).toBe('');
  });

  it('normalizes redundant separators and dots', () => {
    const result = _resolvePathInput('/home/user//brain/./docs');
    expect(result).toBe(path.normalize('/home/user/brain/docs'));
  });
});

describe('COMPANY_SUBDIR', () => {
  it('is "_company"', () => {
    expect(COMPANY_SUBDIR).toBe('_company');
  });
});

describe('_getBrainDir', () => {
  afterEach(() => {
    __clearConfig();
  });

  it('returns default ~/.connect-ai-brain when no config is set', () => {
    expect(_getBrainDir()).toBe(path.join(HOME, '.connect-ai-brain'));
  });

  it('uses config value when set to absolute path', () => {
    __setConfig('connectAiLab', 'localBrainPath', '/custom/brain');
    expect(_getBrainDir()).toBe(path.normalize('/custom/brain'));
  });

  it('expands tilde in config value', () => {
    __setConfig('connectAiLab', 'localBrainPath', '~/my-brain');
    expect(_getBrainDir()).toBe(path.normalize(path.join(HOME, 'my-brain')));
  });

  it('ignores relative path in config (falls back to default)', () => {
    __setConfig('connectAiLab', 'localBrainPath', 'relative/path');
    expect(_getBrainDir()).toBe(path.join(HOME, '.connect-ai-brain'));
  });
});

describe('getCompanyDir', () => {
  afterEach(() => {
    __clearConfig();
  });

  it('returns <brainDir>/_company by default', () => {
    expect(getCompanyDir()).toBe(path.join(HOME, '.connect-ai-brain', '_company'));
  });

  it('uses companyDir config when set to absolute path', () => {
    __setConfig('connectAiLab', 'companyDir', '/my/company');
    expect(getCompanyDir()).toBe(path.normalize('/my/company'));
  });

  it('ignores relative companyDir config (falls back to brain/_company)', () => {
    __setConfig('connectAiLab', 'companyDir', 'relative');
    expect(getCompanyDir()).toBe(path.join(HOME, '.connect-ai-brain', '_company'));
  });
});

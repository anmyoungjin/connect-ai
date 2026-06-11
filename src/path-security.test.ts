import * as os from 'os';
import * as path from 'path';
import { safeResolveInside, resolveFlexiblePath, SYSTEM_PATH_BLOCKLIST } from './path-security';

const HOME = os.homedir();

describe('safeResolveInside', () => {
  const root = '/home/user/project';

  it('resolves a simple relative path inside root', () => {
    const result = safeResolveInside(root, 'src/index.ts');
    expect(result).toBe(path.resolve(root, 'src/index.ts'));
  });

  it('returns null for empty relPath', () => {
    expect(safeResolveInside(root, '')).toBeNull();
  });

  it('returns null for non-string relPath', () => {
    expect(safeResolveInside(root, null as any)).toBeNull();
    expect(safeResolveInside(root, undefined as any)).toBeNull();
  });

  it('blocks path traversal via ../', () => {
    expect(safeResolveInside(root, '../etc/passwd')).toBeNull();
    expect(safeResolveInside(root, '../../root/.ssh')).toBeNull();
  });

  it('blocks absolute paths that escape root', () => {
    expect(safeResolveInside(root, '/etc/passwd')).toBeNull();
  });

  it('allows nested subdirectories', () => {
    const result = safeResolveInside(root, 'a/b/c/d.txt');
    expect(result).toBe(path.resolve(root, 'a/b/c/d.txt'));
  });

  it('handles paths with redundant ./ prefix', () => {
    const result = safeResolveInside(root, './src/file.ts');
    expect(result).toBe(path.resolve(root, 'src/file.ts'));
  });

  it('normalizes path with intermediate ..', () => {
    // src/../lib should resolve to lib which is still inside root
    const result = safeResolveInside(root, 'src/../lib/util.ts');
    expect(result).toBe(path.resolve(root, 'lib/util.ts'));
  });

  it('blocks path that resolves outside via complex traversal', () => {
    // Going up more levels than the depth of root
    expect(safeResolveInside(root, 'a/../../../../../../etc')).toBeNull();
  });
});

describe('resolveFlexiblePath', () => {
  const root = '/home/user/workspace';

  it('returns null for empty string', () => {
    expect(resolveFlexiblePath('', root)).toBeNull();
  });

  it('returns null for whitespace-only string', () => {
    expect(resolveFlexiblePath('   ', root)).toBeNull();
  });

  it('returns null for non-string input', () => {
    expect(resolveFlexiblePath(null as any, root)).toBeNull();
    expect(resolveFlexiblePath(123 as any, root)).toBeNull();
  });

  it('expands ~ to home directory', () => {
    const result = resolveFlexiblePath('~', root);
    expect(result).toEqual({ abs: HOME });
  });

  it('expands ~/ prefix', () => {
    const result = resolveFlexiblePath('~/Documents/file.md', root);
    expect(result).toEqual({ abs: path.normalize(path.join(HOME, 'Documents/file.md')) });
  });

  it('expands $HOME variable', () => {
    const result = resolveFlexiblePath('$HOME/test', root);
    expect(result).toEqual({ abs: path.normalize(path.join(HOME, 'test')) });
  });

  it('expands ${HOME} variable', () => {
    const result = resolveFlexiblePath('${HOME}/test', root);
    expect(result).toEqual({ abs: path.normalize(path.join(HOME, 'test')) });
  });

  it('resolves relative paths against root', () => {
    const result = resolveFlexiblePath('src/file.ts', root);
    expect(result).toEqual({ abs: path.normalize(path.resolve(root, 'src/file.ts')) });
  });

  it('resolves absolute paths as-is', () => {
    const result = resolveFlexiblePath('/home/user/docs/file.md', root);
    expect(result).toEqual({ abs: path.normalize('/home/user/docs/file.md') });
  });

  it('blocks /etc system path', () => {
    const result = resolveFlexiblePath('/etc/passwd', root);
    expect(result).not.toBeNull();
    expect(result!.reason).toBeDefined();
    expect(result!.reason).toContain('/etc');
  });

  it('blocks /bin system path', () => {
    const result = resolveFlexiblePath('/bin/sh', root);
    expect(result).not.toBeNull();
    expect(result!.reason).toBeDefined();
    expect(result!.reason).toContain('/bin');
  });

  it('blocks /usr/bin system path', () => {
    const result = resolveFlexiblePath('/usr/bin/node', root);
    expect(result).not.toBeNull();
    expect(result!.reason).toBeDefined();
  });

  it('blocks /System path', () => {
    const result = resolveFlexiblePath('/System/Library', root);
    expect(result).not.toBeNull();
    expect(result!.reason).toBeDefined();
  });

  it('allows user home directories', () => {
    const result = resolveFlexiblePath('/home/user/brain/notes.md', root);
    expect(result).toEqual({ abs: path.normalize('/home/user/brain/notes.md') });
    expect(result!.reason).toBeUndefined();
  });

  it('allows /tmp paths', () => {
    const result = resolveFlexiblePath('/tmp/test.md', root);
    expect(result).toEqual({ abs: path.normalize('/tmp/test.md') });
    expect(result!.reason).toBeUndefined();
  });

  it('SYSTEM_PATH_BLOCKLIST contains expected entries', () => {
    expect(SYSTEM_PATH_BLOCKLIST).toContain('/etc');
    expect(SYSTEM_PATH_BLOCKLIST).toContain('/bin');
    expect(SYSTEM_PATH_BLOCKLIST).toContain('/sbin');
    expect(SYSTEM_PATH_BLOCKLIST).toContain('/usr/bin');
  });
});

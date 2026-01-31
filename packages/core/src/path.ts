// eslint-disable-next-line no-restricted-imports
import type { ParsedPath } from 'node:path';
// eslint-disable-next-line no-restricted-imports
import nodePath from 'node:path';

/**
 * Normalize path separators to forward slashes and normalize the path.
 * This is equivalent to ts.server.toNormalizedPath but without TypeScript dependency.
 *
 * The implementation follows TypeScript's normalizePath function which:
 * 1. Converts backslashes to forward slashes
 * 2. Normalizes the path (removes redundant slashes, resolves . and ..)
 */
export function slash(path: string): string {
  // First, convert all backslashes to forward slashes
  path = path.replace(/\\/g, '/');

  // Then normalize the path to handle redundant slashes and . / ..
  // This matches TypeScript's normalizePath behavior
  return normalizePath(path);
}

/**
 * Normalize a path by removing redundant slashes and resolving . and ..
 * This is a simplified version of TypeScript's path normalization.
 */
function normalizePath(path: string): string {
  // Handle empty path
  if (!path) return path;

  // Check for Windows drive letter first (C:/ or C://)
  // This must be checked before URL-like paths because C:// looks like a URL
  const driveMatch = path.match(/^([a-zA-Z]:)\//);
  if (driveMatch) {
    const drive = driveMatch[1]!;
    // Find the end of the drive prefix (skip all leading slashes after the colon)
    let restStart = drive.length;
    while (restStart < path.length && path[restStart] === '/') {
      restStart++;
    }
    const rest = path.slice(restStart);
    return drive + '/' + normalizePathSegments(rest);
  }

  // Check for URL-like paths (e.g., https://, file://)
  // URL protocols must be at least 2 characters to distinguish from Windows drive letters
  const urlMatch = path.match(/^([a-zA-Z][a-zA-Z0-9+.-]+:\/\/)/);
  if (urlMatch) {
    const protocol = urlMatch[1]!;
    const rest = path.slice(protocol.length);
    return protocol + normalizePathSegments(rest);
  }

  // Check for UNC path (//server/share or //?/...)
  if (path.startsWith('//')) {
    return '//' + normalizePathSegments(path.slice(2));
  }

  // Check for absolute path
  if (path.startsWith('/')) {
    return '/' + normalizePathSegments(path.slice(1));
  }

  // Relative path
  return normalizePathSegments(path);
}

/**
 * Normalize path segments by removing redundant slashes and resolving . and ..
 */
function normalizePathSegments(path: string): string {
  // Split by slashes, filter out empty segments (caused by //)
  const segments = path.split('/');
  const result: string[] = [];

  for (const segment of segments) {
    if (segment === '' || segment === '.') {
      // Skip empty segments and current directory markers
      continue;
    }
    if (segment === '..') {
      // Go up one directory if possible
      if (result.length > 0 && result[result.length - 1] !== '..') {
        result.pop();
      } else {
        result.push('..');
      }
    } else {
      result.push(segment);
    }
  }

  return result.join('/');
}

export function join(...paths: string[]): string {
  return slash(nodePath.join(...paths));
}

export function resolve(...paths: string[]): string {
  return slash(nodePath.resolve(...paths));
}

export function relative(from: string, to: string): string {
  return slash(nodePath.relative(from, to));
}

export function dirname(path: string): string {
  return slash(nodePath.dirname(path));
}

export function basename(path: string): string {
  return slash(nodePath.basename(path));
}

export function parse(path: string): ParsedPath {
  const { root, dir, base, name, ext } = nodePath.parse(path);
  return { root: slash(root), dir: slash(dir), base, name, ext };
}

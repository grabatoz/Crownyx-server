import { existsSync, mkdirSync } from 'fs';
import { resolve } from 'path';

function uniqueExisting(paths: string[]): string[] {
  return [...new Set(paths)].filter((path) => existsSync(path));
}

export function getUploadsPath(): string {
  const candidates = [
    resolve(process.cwd(), 'uploads'),
    resolve(__dirname, '..', '..', 'uploads'),
    resolve(__dirname, '..', '..', '..', 'uploads'),
  ];

  return uniqueExisting(candidates)[0] ?? candidates[0];
}

export function ensureUploadsPath(): string {
  const uploadPath = getUploadsPath();
  if (!existsSync(uploadPath)) {
    mkdirSync(uploadPath, { recursive: true });
  }
  return uploadPath;
}

export function getStaticUploadRoots(): string[] {
  const roots = [
    getUploadsPath(),
    resolve(process.cwd(), 'uploads'),
    resolve(__dirname, '..', '..', 'uploads'),
    resolve(__dirname, '..', '..', '..', 'uploads'),
  ];

  return uniqueExisting([...roots, ...roots.map((root) => resolve(root, 'uploads'))]);
}

export function getStaticPublicRoots(): string[] {
  return uniqueExisting([
    resolve(process.cwd(), 'public'),
    resolve(__dirname, '..', '..', 'public'),
    resolve(__dirname, '..', '..', '..', 'public'),
  ]);
}

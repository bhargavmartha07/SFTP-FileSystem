export function validatePath(path: string): string {

  if (!path.startsWith("/upload")) {
    throw new Error("Invalid path");
  }

  if (path.includes("..")) {
    throw new Error("Path traversal detected");
  }

  return path;

}
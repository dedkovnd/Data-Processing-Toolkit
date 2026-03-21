import fs from 'fs/promises';
import path from 'path';

let currentDirectory = process.cwd();

export const setCurrentDir = (dir) => {
  currentDirectory = dir;
};

export const getCurrentDir = () => currentDirectory;

export const resolvePath = (inputPath) => {
  if (path.isAbsolute(inputPath)) {
    return inputPath;
  }
  return path.resolve(currentDirectory, inputPath);
};

export const up = async () => {
  const parentDir = path.dirname(currentDirectory);
  if (parentDir !== currentDirectory) {
    currentDirectory = parentDir;
  }
  console.log(currentDirectory);
};

export const cd = async (targetPath) => {
  try {
    const resolvedPath = resolvePath(targetPath);
    const stats = await fs.stat(resolvedPath);
    
    if (!stats.isDirectory()) {
      throw new Error('Not a directory');
    }
    
    currentDirectory = resolvedPath;
    console.log(currentDirectory);
  } catch (error) {
    console.log('Operation failed');
  }
};

export const ls = async () => {
  try {
    const items = await fs.readdir(currentDirectory);
    const itemsWithType = await Promise.all(
      items.map(async (item) => {
        const fullPath = path.join(currentDirectory, item);
        const stats = await fs.stat(fullPath);
        return {
          name: item,
          type: stats.isDirectory() ? 'folder' : 'file'
        };
      })
    );

    const sorted = itemsWithType.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'folder' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });

    const maxNameLength = Math.max(...sorted.map(item => item.name.length));
    sorted.forEach(item => {
      const paddedName = item.name.padEnd(maxNameLength + 2);
      console.log(`${paddedName}[${item.type}]`);
    });
  } catch (error) {
    console.log('Operation failed');
  }
};

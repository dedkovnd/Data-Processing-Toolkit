import fs from 'fs';
import path from 'path';
import os from 'os';
import { Worker } from 'worker_threads';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const findLineBoundaries = async (filePath, numChunks) => {
  const stats = await fs.promises.stat(filePath);
  const fileSize = stats.size;
  const chunkSize = Math.ceil(fileSize / numChunks);
  const boundaries = [{ start: 0, end: 0 }];
  
  const fd = await fs.promises.open(filePath, 'r');
  
  for (let i = 1; i < numChunks; i++) {
    const pos = i * chunkSize;
    
    // Ищем ближайший символ новой строки
    const buffer = Buffer.alloc(1024);
    const { bytesRead } = await fd.read(buffer, 0, 1024, pos);
    
    let newlinePos = -1;
    for (let j = 0; j < bytesRead; j++) {
      if (buffer[j] === 10) { // \n
        newlinePos = pos + j + 1;
        break;
      }
    }
    
    if (newlinePos !== -1) {
      boundaries[i - 1].end = newlinePos;
      boundaries.push({ start: newlinePos, end: 0 });
    }
  }
  
  boundaries[boundaries.length - 1].end = fileSize;
  await fd.close();
  
  return boundaries;
};

export const logStats = async ({ input, output }) => {
  try {
    await fs.promises.access(input);
  } catch {
    throw new Error('Input file not found');
  }

  const numCores = os.cpus().length;
  const boundaries = await findLineBoundaries(input, numCores);
  
  const workers = boundaries.map((boundary, index) => {
    return new Promise((resolve, reject) => {
      const workerPath = path.join(__dirname, '../workers/logWorker.js');
      const worker = new Worker(workerPath);
      
      worker.on('message', resolve);
      worker.on('error', reject);
      worker.on('exit', (code) => {
        if (code !== 0) {
          reject(new Error(`Worker stopped with exit code ${code}`));
        }
      });
      
      worker.postMessage({
        filePath: input,
        start: boundary.start,
        end: boundary.end,
        workerId: index + 1
      });
    });
  });

  const results = await Promise.all(workers);
  
  // Объединение результатов от всех воркеров
  const finalStats = {
    total: 0,
    levels: { INFO: 0, WARN: 0, ERROR: 0 },
    status: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
    pathCounts: {},
    totalResponseTime: 0
  };

  for (const result of results) {
    finalStats.total += result.total;
    finalStats.levels.INFO += result.levels.INFO;
    finalStats.levels.WARN += result.levels.WARN;
    finalStats.levels.ERROR += result.levels.ERROR;
    finalStats.status['2xx'] += result.status['2xx'];
    finalStats.status['3xx'] += result.status['3xx'];
    finalStats.status['4xx'] += result.status['4xx'];
    finalStats.status['5xx'] += result.status['5xx'];
    finalStats.totalResponseTime += result.totalResponseTime;
    
    for (const [path, count] of Object.entries(result.pathCounts)) {
      finalStats.pathCounts[path] = (finalStats.pathCounts[path] || 0) + count;
    }
  }

  const topPaths = Object.entries(finalStats.pathCounts)
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const avgResponseTimeMs = finalStats.totalResponseTime / finalStats.total;

  const outputStats = {
    total: finalStats.total,
    levels: finalStats.levels,
    status: finalStats.status,
    topPaths,
    avgResponseTimeMs
  };

  await fs.promises.writeFile(output, JSON.stringify(outputStats, null, 2));
  console.log(`Statistics written to: ${output}`);
};

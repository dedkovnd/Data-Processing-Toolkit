import { parentPort } from 'worker_threads';
import fs from 'fs';

parentPort.on('message', async ({ filePath, start, end, workerId }) => {
  const stats = {
    total: 0,
    levels: { INFO: 0, WARN: 0, ERROR: 0 },
    status: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
    pathCounts: {},
    totalResponseTime: 0
  };

  const stream = fs.createReadStream(filePath, {
    start,
    end: end - 1,
    encoding: 'utf8'
  });

  let leftover = '';

  const processLine = (line) => {
    const parts = line.split(' ');
    if (parts.length < 7) return;

    const level = parts[1];
    const statusCode = parseInt(parts[3], 10);
    const responseTime = parseInt(parts[4], 10);
    const path = parts[6];

    // Обновление статистики
    stats.total++;
    
    if (stats.levels[level] !== undefined) {
      stats.levels[level]++;
    }
    
    const statusClass = Math.floor(statusCode / 100) + 'xx';
    if (stats.status[statusClass] !== undefined) {
      stats.status[statusClass]++;
    }
    
    stats.pathCounts[path] = (stats.pathCounts[path] || 0) + 1;
    stats.totalResponseTime += responseTime;
  };

  await new Promise((resolve, reject) => {
    stream.on('data', (chunk) => {
      const data = leftover + chunk;
      const lines = data.split('\n');
      
      leftover = lines.pop() || '';
      
      for (const line of lines) {
        if (line.trim()) {
          processLine(line);
        }
      }
    });

    stream.on('end', () => {
      if (leftover.trim()) {
        processLine(leftover);
      }
      resolve();
    });

    stream.on('error', reject);
  });

  parentPort.postMessage(stats);
});

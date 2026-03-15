import fs from 'fs';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';

export const csvToJson = async ({ input, output }) => {
  return new Promise(async (resolve, reject) => {
    try {
      await fs.promises.access(input);
    } catch {
      throw new Error('Input file not found');
    }

    let headers = [];
    let isFirstLine = true;
    let isHeaderProcessed = false;

    const transformStream = new Transform({
      objectMode: true,
      transform(chunk, encoding, callback) {
        const lines = chunk.toString().split('\n');
        
        for (const line of lines) {
          if (!line.trim()) continue;
          
          if (isFirstLine) {
            headers = line.split(',').map(h => h.trim());
            isFirstLine = false;
            this.push('[\n');
            continue;
          }
          
          const values = line.split(',').map(v => v.trim());
          const obj = {};
          headers.forEach((header, index) => {
            obj[header] = values[index] || '';
          });
          
          const jsonLine = JSON.stringify(obj, null, 2);
          this.push(isHeaderProcessed ? `,\n${jsonLine}` : jsonLine);
          isHeaderProcessed = true;
        }
        
        callback();
      },
      
      flush(callback) {
        this.push('\n]');
        callback();
      }
    });

    const readStream = fs.createReadStream(input, { encoding: 'utf8' });
    const writeStream = fs.createWriteStream(output);

    try {
      await pipeline(readStream, transformStream, writeStream);
      console.log(`CSV converted to JSON: ${output}`);
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};

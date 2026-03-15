import fs from 'fs';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';

export const jsonToCsv = async ({ input, output }) => {
  try {
    await fs.promises.access(input);
  } catch {
    throw new Error('Input file not found');
  }

  let headers = [];
  let isFirstObject = true;
  let buffer = '';
  let inString = false;
  let escapeNext = false;
  let objectCount = 0;

  const transformStream = new Transform({
    transform(chunk, encoding, callback) {
      buffer += chunk.toString();
      
      let i = 0;
      while (i < buffer.length) {
        const char = buffer[i];
        
        if (char === '"' && !escapeNext) {
          inString = !inString;
        }
        
        if (char === '\\' && !escapeNext) {
          escapeNext = true;
          i++;
          continue;
        } else {
          escapeNext = false;
        }
        
        // Поиск начала объекта
        if (!inString && char === '{') {
          objectCount++;
          if (objectCount === 1) {
            buffer = buffer.slice(i);
            i = 0;
          }
        }
        
        if (!inString && char === '}') {
          objectCount--;
          
          if (objectCount === 0) {
            const objectStr = buffer.slice(0, i + 1);
            
            try {
              const obj = JSON.parse(objectStr);
              
              if (isFirstObject) {
                headers = Object.keys(obj);
                this.push(headers.join(',') + '\n');
                isFirstObject = false;
              }
              
              const values = headers.map(header => {
                const value = obj[header];
                
                if (value === null || value === undefined) {
                  return '';
                }
                
                if (typeof value === 'string') {
                  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
                    return `"${value.replace(/"/g, '""')}"`;
                  }
                  return value;
                }
                
                if (typeof value === 'object') {
                  return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
                }
                
                return String(value);
              });
              
              this.push(values.join(',') + '\n');
            } catch (error) {
              console.error('Error parsing JSON object:', error);
            }
            
            // Удаляем обработанный объект из буфера
            buffer = buffer.slice(i + 1);
            i = -1;
          }
        }
        
        i++;
      }
      
      callback();
    }
  });

  const readStream = fs.createReadStream(input, { encoding: 'utf8' });
  const writeStream = fs.createWriteStream(output);

  try {
    await pipeline(readStream, transformStream, writeStream);
    console.log(`JSON converted to CSV: ${output}`);
  } catch (error) {
    throw new Error('Failed to convert JSON to CSV');
  }
};

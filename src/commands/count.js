import fs from 'fs';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';

export const count = async ({ input }) => {
  try {
    await fs.promises.access(input);
  } catch {
    throw new Error('Input file not found');
  }

  let lines = 0;
  let words = 0;
  let chars = 0;
  let leftover = '';

  const transformStream = new Transform({
    transform(chunk, encoding, callback) {
      const data = leftover + chunk.toString();
      const chunks = data.split('\n');
      
      leftover = chunks.pop() || '';
      
      for (const line of chunks) {
        lines++;
        chars += line.length;
        
        const wordMatches = line.match(/\S+/g);
        if (wordMatches) {
          words += wordMatches.length;
        }
      }
      
      callback();
    },
    
    flush(callback) {
      if (leftover.length > 0) {
        lines++;
        chars += leftover.length;
        const wordMatches = leftover.match(/\S+/g);
        if (wordMatches) {
          words += wordMatches.length;
        }
      }
      
      console.log(`Lines: ${lines}`);
      console.log(`Words: ${words}`);
      console.log(`Characters: ${chars}`);
      callback();
    }
  });

  const readStream = fs.createReadStream(input, { encoding: 'utf8' });
  await pipeline(readStream, transformStream);
};

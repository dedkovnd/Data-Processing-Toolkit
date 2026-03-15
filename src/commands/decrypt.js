import fs from 'fs';
import crypto from 'crypto';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';

export const decrypt = async ({ input, output, password }) => {
 
  try {
    await fs.promises.access(input);
  } catch {
    throw new Error('Input file not found');
  }

  const stats = await fs.promises.stat(input);
  const fileSize = stats.size;

  if (fileSize < 44) {
    throw new Error('Invalid encrypted file: too small');
  }

  const headerBuffer = Buffer.alloc(28);
  const headerFd = await fs.promises.open(input, 'r');
  await headerFd.read(headerBuffer, 0, 28, 0);
  await headerFd.close();

  const salt = headerBuffer.slice(0, 16);
  const iv = headerBuffer.slice(16, 28);

  const authTagBuffer = Buffer.alloc(16);
  const authTagFd = await fs.promises.open(input, 'r');
  await authTagFd.read(authTagBuffer, 0, 16, fileSize - 16);
  await authTagFd.close();

  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTagBuffer);

  const decryptStream = new Transform({
    transform(chunk, encoding, callback) {
      try {
        const decrypted = decipher.update(chunk);
        callback(null, decrypted);
      } catch (error) {
        callback(error);
      }
    },
    flush(callback) {
      try {
        const final = decipher.final();
        callback(null, final);
      } catch (error) {
        callback(new Error('Authentication failed: invalid password or corrupted file'));
      }
    }
  });

  const readStream = fs.createReadStream(input, {
    start: 28,
    end: fileSize - 17
  });

  const writeStream = fs.createWriteStream(output);

  try {
    await pipeline(readStream, decryptStream, writeStream);
    console.log(`File decrypted successfully: ${output}`);
  } catch (error) {
    if (error.message.includes('Authentication failed')) {
      throw new Error('Authentication failed: incorrect password or corrupted file');
    }
    throw error;
  }
};

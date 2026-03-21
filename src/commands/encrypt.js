import fs from 'fs';
import crypto from 'crypto';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';

export const encrypt = async ({ input, output, password }) => {
 
  try {
    await fs.promises.access(input);
  } catch {
    throw new Error('Input file not found');
  }

  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);

  const header = Buffer.concat([salt, iv]);
  const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  let authTag = null;

  const encryptStream = new Transform({
    transform(chunk, encoding, callback) {
      const encrypted = cipher.update(chunk);
      callback(null, encrypted);
    },
    flush(callback) {
      try {
        const final = cipher.final();
        authTag = cipher.getAuthTag();
        callback(null, final);
      } catch (error) {
        callback(error);
      }
    }
  });

  const readStream = fs.createReadStream(input);
  const writeStream = fs.createWriteStream(output);

  writeStream.write(header);

  await pipeline(readStream, encryptStream, writeStream);

  if (authTag) {
    writeStream.write(authTag);
  }

  console.log(`File encrypted successfully: ${output}`);
  console.log(`Encryption details: AES-256-GCM, salt: ${salt.toString('hex').slice(0, 8)}..., iv: ${iv.toString('hex').slice(0, 8)}...`);
};

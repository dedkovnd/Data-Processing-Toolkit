import fs from 'fs';
import crypto from 'crypto';

export const calculateHash = async ({ input, algorithm = 'sha256', save }) => {
  const supportedAlgorithms = ['sha256', 'md5', 'sha512'];
  
  if (!supportedAlgorithms.includes(algorithm)) {
    throw new Error('Unsupported algorithm');
  }

  try {
    await fs.promises.access(input);
  } catch {
    throw new Error('Input file not found');
  }

  const hash = crypto.createHash(algorithm);
  const readStream = fs.createReadStream(input);

  await new Promise((resolve, reject) => {
    readStream.on('data', chunk => hash.update(chunk));
    readStream.on('end', resolve);
    readStream.on('error', reject);
  });

  const hashValue = hash.digest('hex');
  console.log(`${algorithm}: ${hashValue}`);

  if (save) {
    const hashFilePath = `${input}.${algorithm}`;
    await fs.promises.writeFile(hashFilePath, hashValue);
    console.log(`Hash saved to: ${hashFilePath}`);
  }
};

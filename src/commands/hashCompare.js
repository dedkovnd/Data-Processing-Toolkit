import fs from 'fs';
import crypto from 'crypto';

export const hashCompare = async ({ input, hash: hashFilePath, algorithm = 'sha256' }) => {
  const supportedAlgorithms = ['sha256', 'md5', 'sha512'];
  
  if (!supportedAlgorithms.includes(algorithm)) {
    throw new Error('Unsupported algorithm');
  }

  try {
    await fs.promises.access(input);
  } catch {
    throw new Error('Input file not found');
  }

  try {
    await fs.promises.access(hashFilePath);
  } catch {
    throw new Error('Hash file not found');
  }

  let expectedHash;
  try {
    expectedHash = await fs.promises.readFile(hashFilePath, 'utf-8');
    expectedHash = expectedHash.trim();
  } catch {
    throw new Error('Failed to read hash file');
  }
  const actualHash = await calculateFileHash(input, algorithm);

  if (actualHash.toLowerCase() === expectedHash.toLowerCase()) {
    console.log('OK');
  } else {
    console.log('MISMATCH');
  }
};

const calculateFileHash = (filePath, algorithm) => {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash(algorithm);
    const stream = fs.createReadStream(filePath);
    
    stream.on('data', (chunk) => {
      hash.update(chunk);
    });
    
    stream.on('end', () => {
      resolve(hash.digest('hex'));
    });
    
    stream.on('error', (error) => {
      reject(error);
    });
  });
};

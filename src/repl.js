import { parseArgs, validateRequiredArgs } from './utils/argParser.js';
import { up, cd, ls, getCurrentDir, resolvePath } from './navigation.js';
import { csvToJson } from './commands/csvToJson.js';
import { jsonToCsv } from './commands/jsonToCsv.js';
import { count } from './commands/count.js';
import { calculateHash } from './commands/hash.js';
import { hashCompare } from './commands/hashCompare.js';
import { encrypt } from './commands/encrypt.js';
import { decrypt } from './commands/decrypt.js';
import { logStats } from './commands/logStats.js';

export const handleCommand = async (input) => {
  const { command, args } = parseArgs(input);
  
  if (command === 'up') {
    await up();
    return;
  }
  
  if (command === 'cd') {
    const parts = input.split(' ');
    const targetPath = parts[1];
    if (!targetPath) {
      throw new Error('Path required');
    }
    await cd(targetPath);
    return;
  }
  
  if (command === 'ls') {
    await ls();
    return;
  }
  
  const commandHandlers = {
    'csv-to-json': {
      handler: csvToJson,
      required: ['input', 'output']
    },
    'json-to-csv': {
      handler: jsonToCsv,
      required: ['input', 'output']
    },
    'count': {
      handler: count,
      required: ['input']
    },
    'hash': {
      handler: calculateHash,
      required: ['input']
    },
    'hash-compare': {
      handler: hashCompare,
      required: ['input', 'hash']
    },
    'encrypt': {
      handler: encrypt,
      required: ['input', 'output', 'password']
    },
    'decrypt': {
      handler: decrypt,
      required: ['input', 'output', 'password']
    },
    'log-stats': {
      handler: logStats,
      required: ['input', 'output']
    }
  };
  
  const handler = commandHandlers[command];
  if (!handler) {
    console.log('Invalid input');
    return;
  }
  
  if (!validateRequiredArgs(args, handler.required)) {
    console.log('Invalid input');
    return;
  }

  const resolvedArgs = {};
  for (const [key, value] of Object.entries(args)) {
    if (key === 'input' || key === 'output' || key === 'hash') {
      resolvedArgs[key] = resolvePath(value);
    } else {
      resolvedArgs[key] = value;
    }
  }
  
  try {
    await handler.handler(resolvedArgs);
  } catch (error) {
    console.log('Operation failed');
  }
};

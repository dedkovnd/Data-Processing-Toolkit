import readline from 'readline';
import process from 'process';
import { homedir } from 'os';
import { handleCommand } from './repl.js';
import { setCurrentDir, getCurrentDir } from './navigation.js';

let rl = null;

const displayPrompt = () => {
  if (rl) {
    console.log(`You are currently in ${getCurrentDir()}`);
    rl.prompt();
  }
};

const initializeREPL = () => {
  setCurrentDir(homedir());

  console.log('Welcome to Data Processing CLI!');

  rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> ',
    removeHistoryDuplicates: true
  });

  rl.on('line', async (input) => {
    const trimmed = input.trim();
    
    if (trimmed === '.exit') {
      handleExit();
      return;
    }

    try {
      await handleCommand(trimmed);
    } catch (error) {
      console.log('Operation failed');
    }
    
    displayPrompt();
  });

  rl.on('SIGINT', handleExit);
  rl.on('close', handleExit);

  displayPrompt();
};

const handleExit = () => {
  console.log('\nThank you for using Data Processing CLI!');
  if (rl) {
    rl.close();
  }
  process.exit(0);
};

initializeREPL();

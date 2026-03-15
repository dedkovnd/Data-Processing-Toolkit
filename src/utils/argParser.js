export const parseArgs = (input) => {
  const parts = input.split(' ');
  const command = parts[0];
  const args = {};
  
  for (let i = 1; i < parts.length; i++) {
    const arg = parts[i];
    if (arg.startsWith('--')) {
      const next = parts[i + 1];
      if (next && !next.startsWith('--')) {
        args[arg.slice(2)] = next;
        i++;
      } else {
        args[arg.slice(2)] = true;
      }
    }
  }
  
  return { command, args };
};

export const validateRequiredArgs = (args, required) => {
  return required.every(req => args[req] !== undefined);
};

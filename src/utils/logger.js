// src/utils/logger.js
// Clean, colored CLI output using chalk

import chalk from 'chalk';

const ts = () => new Date().toISOString().slice(11, 19); // HH:MM:SS

export const logger = {
  info:    (msg) => console.log(`${chalk.gray(ts())}  ${chalk.cyan('ℹ')}  ${msg}`),
  success: (msg) => console.log(`${chalk.gray(ts())}  ${chalk.green('✔')}  ${chalk.green(msg)}`),
  warn:    (msg) => console.log(`${chalk.gray(ts())}  ${chalk.yellow('⚠')}  ${chalk.yellow(msg)}`),
  error:   (msg) => console.log(`${chalk.gray(ts())}  ${chalk.red('✖')}  ${chalk.red(msg)}`),
  step:    (n, total, label) => console.log(`\n${chalk.bgCyan.black(` STAGE ${n}/${total} `)}  ${chalk.bold(label)}`),
  data:    (label, val) => console.log(`  ${chalk.gray('→')}  ${chalk.gray(label + ':')} ${chalk.white(val)}`),
  divider: () => console.log(chalk.gray('─'.repeat(60))),
  blank:   () => console.log(),
};

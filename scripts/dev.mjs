import { spawn } from 'node:child_process';
const pnpm = process.env.npm_execpath;
if (!pnpm) throw new Error('Run this command through pnpm');
const command = (exe, args) =>
  spawn(exe, args, { stdio: 'inherit', windowsHide: true });
const run = (exe, args) =>
  new Promise((resolve, reject) => {
    const child = command(exe, args);
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${exe} exited ${code}`)),
    );
  });
await run('docker', ['compose', 'up', '-d', '--wait']);
await run(process.execPath, [pnpm, 'db:migrate']);
const children = [
  command(process.execPath, [pnpm, 'dev:server']),
  command(process.execPath, [pnpm, 'dev']),
];
const stop = () => children.forEach((child) => child.kill());
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop);
for (const child of children) child.on('exit', stop);

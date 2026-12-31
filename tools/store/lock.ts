// One writer at a time, for the moment in which files are replaced.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const running = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as { code?: string }).code === 'EPERM';
  }
};

// Of several processes that find the lock of a stopped one, only one may remove it, and only while it is still that
// lock: otherwise the slower one would delete the new lock of the faster one.
function removeLeft(file: string, holder: number) {
  const turn = `${file}.left`;
  try {
    writeFileSync(turn, `${process.pid}`, { flag: 'wx' });
  } catch {
    return; // another process is doing it
  }
  try {
    if (Number(readFileSync(file, 'utf8')) === holder) rmSync(file, { force: true });
  } catch {
    // gone already
  } finally {
    rmSync(turn, { force: true });
  }
}

export async function locked(dir: string, run: () => void) {
  const folder = join(tmpdir(), 'qs-locks');
  mkdirSync(folder, { recursive: true });
  const file = join(folder, Bun.hash(resolve(dir).toLowerCase()).toString(36));
  for (let waited = 0; ; waited += 50) {
    try {
      writeFileSync(file, `${process.pid}`, { flag: 'wx' });
      break;
    } catch (e) {
      const { code } = e as { code?: string };
      if (code !== 'EEXIST' && code !== 'EPERM' && code !== 'EBUSY') throw e;
    }
    let holder = 0;
    try {
      holder = Number(readFileSync(file, 'utf8'));
    } catch {} // released in the meantime
    // Left by a process that was stopped.
    if (holder && !running(holder)) removeLeft(file, holder);
    if (waited > 15_000)
      throw new Error(`Another qs has been writing for 15 seconds. If none runs, delete ${file} and ${file}.left.`);
    await Bun.sleep(50);
  }
  try {
    run();
  } finally {
    rmSync(file, { force: true });
  }
}

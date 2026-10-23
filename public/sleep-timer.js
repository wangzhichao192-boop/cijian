export function createSleepTimer({
  now = Date.now,
  schedule = setTimeout,
  cancel = clearTimeout,
  onExpire = () => {},
  onTick = () => {},
} = {}) {
  let deadline = 0;
  let timeout = null;
  let generation = 0;

  function cancelPending() {
    if (timeout !== null) cancel(timeout);
    timeout = null;
  }

  function remaining() {
    return deadline === 0 ? 0 : Math.max(0, deadline - now());
  }

  function check() {
    if (deadline === 0 || now() < deadline) return false;
    deadline = 0;
    generation += 1;
    cancelPending();
    onTick(0);
    onExpire();
    return true;
  }

  function scheduleTick(token) {
    timeout = schedule(() => {
      if (token !== generation || deadline === 0) return;
      timeout = null;
      if (check()) return;
      onTick(remaining());
      if (token === generation && deadline !== 0) scheduleTick(token);
    }, Math.min(1000, remaining()));
  }

  function start(minutes) {
    if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 180) {
      throw new RangeError('Sleep timer minutes must be greater than 0 and at most 180.');
    }
    generation += 1;
    cancelPending();
    deadline = now() + minutes * 60_000;
    const token = generation;
    onTick(remaining());
    if (token === generation && deadline !== 0) scheduleTick(token);
  }

  function clear() {
    generation += 1;
    deadline = 0;
    cancelPending();
    onTick(0);
  }

  return {
    start,
    clear,
    check,
    remaining,
    get deadline() { return deadline; },
  };
}

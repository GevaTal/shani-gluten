// Says everything once before anything comes twice, also over many games: what was said is kept in the save.
/** said: {key: [indexes already used]}, any junk is fine. changed(): called after each choice, to save. */
export function createVariety(said, changed = () => {}, rand = Math.random) {
  const memo = said && typeof said === 'object' && !Array.isArray(said) ? said : {};
  const used = (key, n) => (Array.isArray(memo[key]) ? memo[key].filter((i) => Number.isInteger(i) && i >= 0 && i < n) : []);
  /** An index below n that was not used lately. */
  function index(key, n) {
    if (n < 2) return 0; let done = used(key, n), last = -1; if (new Set(done).size >= n) { last = done.at(-1); done = []; } // a new round, not starting with the last one
    const free = [...Array(n).keys()].filter((i) => i !== last && !done.includes(i)), i = free[Math.floor(rand() * free.length)]; memo[key] = [...done, i]; changed(); return i;
  }
  return { memo, index, pick: (key, list) => list[index(key, list.length)], fresh: (key, n) => new Set(used(key, n)).size < n };
}

// Bosses: createBoss('challah'|'spagthulhu'|'ex') and the things they throw. See DESIGN.md.
import { Boss } from './bosses/rig.js';
import { challah } from './bosses/challah.js';
import { spagthulhu } from './bosses/spagthulhu.js';
import { ex } from './bosses/ex.js';
export { createShot } from './bosses/shots.js';

const SPECS = { challah, spagthulhu, ex };
/** Builds in a few hundred ms the first time (geometry is then shared): call it behind a loading screen or world card. */
export const createBoss = (id) => new Boss(id, SPECS[id]());

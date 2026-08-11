import { registerPlugin } from '@capacitor/core';

import type { PushctlPlugin } from './definitions';

const Pushctl = registerPlugin<PushctlPlugin>('Pushctl');

export * from './definitions';
export { Pushctl };

// In-memory demo dataset used by the mock adapter (the only module that reads it).
// Generated once when the app loads, anchored to the current time.
// M3 adds mutations (create/edit/archive) on top of this same object.

import { createDemoDataset } from './demoDataset.js'

const dataset = createDemoDataset()

export const getDemoDataset = () => dataset

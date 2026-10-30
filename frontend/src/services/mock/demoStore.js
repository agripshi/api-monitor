// In-memory demo dataset used by the mock adapter (the only module that reads it).
// Created lazily on first use, anchored to the current time. Mock mutations (create / edit /
// archive) change this same object, so they last until the page is reloaded.

import { createDemoDataset } from './demoDataset.js'

let dataset = null

export function getDemoDataset() {
  dataset ??= createDemoDataset()
  return dataset
}

/** Forgets every mutation: the next call to getDemoDataset() builds a fresh dataset (tests). */
export function resetDemoDataset() {
  dataset = null
}

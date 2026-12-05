import type { AlgorithmDefinition } from './types';
import sampleBinarySearch from './sample-binary-search';
import sampleDeque from './sample-deque';
import sampleDp from './sample-dp';
import sampleHashmap from './sample-hashmap';
import sampleLinkedList from './sample-linked-list';
import sampleMultiArray from './sample-multi-array';
import sampleSet from './sample-set';
import sampleStack from './sample-stack';
import sampleTree from './sample-tree';

export * from './types';
export * from './builder';

export const algorithms: Record<string, AlgorithmDefinition> = {
  'sample-binary-search': sampleBinarySearch,
  'sample-deque': sampleDeque,
  'sample-dp': sampleDp,
  'sample-hashmap': sampleHashmap,
  'sample-linked-list': sampleLinkedList,
  'sample-multi-array': sampleMultiArray,
  'sample-set': sampleSet,
  'sample-stack': sampleStack,
  'sample-tree': sampleTree,

  // Backward Compatibility Aliases
  'binary-search': sampleBinarySearch,
  'reverse-linked-list': sampleLinkedList,
  'valid-parentheses': sampleStack,
  'contains-duplicate': sampleSet,
  'climbing-stairs': sampleDp,
  'tree-with-array': sampleTree,
  'sliding-window-maximum': sampleDeque,
  'merge-sorted-arrays': sampleMultiArray,
};

export function getAlgorithm(id: string): AlgorithmDefinition | undefined {
  return algorithms[id];
}

export default algorithms;

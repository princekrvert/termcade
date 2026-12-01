import { GO_CORE_FILES } from './goProjectCoreFiles';
import { GO_GAME_FILES } from './goProjectGameFiles';
import { README_FILE } from './readmeFile';
import type { GoProjectFile } from '../lib/scaffoldGenerator';

export const GO_PROJECT_FILES: GoProjectFile[] = [
  README_FILE,
  ...GO_CORE_FILES,
  ...GO_GAME_FILES,
];

export const LAYER_ORDER: GoProjectFile['layer'][] = [
  'Documentation',
  'Entry & CLI',
  'Core & Security',
  'Data & Services',
  'TUI & Games',
  'Build & Config',
];

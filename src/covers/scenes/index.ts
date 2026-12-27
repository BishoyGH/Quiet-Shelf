// The subject of each kind of cover. The kinds that are not here are landscapes (landscape.ts).
import type { SceneKind } from '../../data/scenes';
import type { Scene } from '../draw';
import { birch } from './birch';
import { bridge } from './bridge';
import { cat } from './cat';
import { chess } from './chess';
import { corridor } from './corridor';
import { desk } from './desk';
import { field } from './field';
import { flowers } from './flowers';
import { lamp } from './lamp';
import { lighthouse } from './lighthouse';
import { planet } from './planet';
import { ruins } from './ruins';
import { sea } from './sea';
import { shroom } from './shroom';
import { stage } from './stage';
import { train } from './train';
import { under } from './under';
import { window } from './window';

export const scenes: Partial<Record<SceneKind, (x: Scene) => void>> = {
  birch,
  bridge,
  candle: desk,
  cat,
  chess,
  corridor,
  field,
  flowers,
  lamp,
  lighthouse,
  planet,
  ruins,
  sea,
  shroom,
  stage,
  train,
  under,
  window,
};

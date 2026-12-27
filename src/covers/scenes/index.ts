// The subject of each kind of cover. The kinds that are not here are landscapes (landscape.ts).
import type { SceneKind } from '../../data/scenes';
import type { Scene } from '../draw';
import { balloon } from './balloon';
import { birch } from './birch';
import { bridge } from './bridge';
import { cat } from './cat';
import { chess } from './chess';
import { corridor } from './corridor';
import { desk } from './desk';
import { field } from './field';
import { flowers } from './flowers';
import { harbour } from './harbour';
import { lamp } from './lamp';
import { library } from './library';
import { lighthouse } from './lighthouse';
import { nile } from './nile';
import { planet } from './planet';
import { ruins } from './ruins';
import { sea } from './sea';
import { shroom } from './shroom';
import { stage } from './stage';
import { train } from './train';
import { under } from './under';
import { waterfall } from './waterfall';
import { window } from './window';

export const scenes: Partial<Record<SceneKind, (x: Scene) => void>> = {
  balloon,
  birch,
  bridge,
  candle: desk,
  cat,
  chess,
  corridor,
  field,
  flowers,
  harbour,
  lamp,
  library,
  lighthouse,
  nile,
  planet,
  ruins,
  sea,
  shroom,
  stage,
  train,
  under,
  waterfall,
  window,
};

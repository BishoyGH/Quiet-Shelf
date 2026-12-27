// The subject of each kind of cover. The kinds that are not here are landscapes (landscape.ts).
import type { SceneKind } from '../../data/scenes';
import type { Scene } from '../draw';
import { balloon } from './balloon';
import { birch } from './birch';
import { bridge } from './bridge';
import { campfire } from './campfire';
import { cat } from './cat';
import { cave } from './cave';
import { chess } from './chess';
import { clock } from './clock';
import { corridor } from './corridor';
import { desk } from './desk';
import { field } from './field';
import { flowers } from './flowers';
import { harbour } from './harbour';
import { lamp } from './lamp';
import { library } from './library';
import { lighthouse } from './lighthouse';
import { mirror } from './mirror';
import { nile } from './nile';
import { planet } from './planet';
import { pond } from './pond';
import { ruins } from './ruins';
import { samovar } from './samovar';
import { sea } from './sea';
import { shroom } from './shroom';
import { sleigh } from './sleigh';
import { stage } from './stage';
import { swamp } from './swamp';
import { train } from './train';
import { under } from './under';
import { violin } from './violin';
import { waterfall } from './waterfall';
import { window } from './window';

export const scenes: Partial<Record<SceneKind, (x: Scene) => void>> = {
  balloon,
  birch,
  bridge,
  campfire,
  candle: desk,
  cat,
  cave,
  chess,
  clock,
  corridor,
  field,
  flowers,
  harbour,
  lamp,
  library,
  lighthouse,
  mirror,
  nile,
  planet,
  pond,
  ruins,
  samovar,
  sea,
  shroom,
  sleigh,
  stage,
  swamp,
  train,
  under,
  violin,
  waterfall,
  window,
};

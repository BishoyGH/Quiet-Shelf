import { bible } from './bible';
import { completeness } from './completeness';
import { dialect } from './dialect';
import { glossary } from './glossary';
import { leftovers } from './leftovers';
import { length } from './length';
import { metadata } from './metadata';
import type { Check } from './types';

export const CHECKS: Check[] = [dialect, completeness, length, glossary, leftovers, bible, metadata];

/**
 * Lender calculators: each exports `rules` that override the engine's standard rules
 * (see standardRules in src/services/realLoanService.js) only where the lender differs.
 */
import { rules as kotak } from './kotak/calculator.js';
import { rules as tata } from './tata/calculator.js';
import { rules as poonawala } from './poonawala/calculator.js';
import { rules as abfl } from './abfl/calculator.js';
import { rules as chola } from './chola/calculator.js';
import { rules as bandhan } from './bandhan/calculator.js';
import { rules as auBank } from './au/calculator.js';
import { rules as smfg } from './smfg/calculator.js';
import { rules as incred } from './incred/calculator.js';
import { rules as hdfc } from './hdfc/calculator.js';
import { rules as icici } from './icici/calculator.js';
import { rules as idfc } from './idfc/calculator.js';
import { rules as axisBank } from './axis-bank/calculator.js';
import { rules as axisFin } from './axis-fin/calculator.js';
import { rules as indusind } from './indusind/calculator.js';
import { rules as piramal } from './piramal/calculator.js';
import { rules as lnt } from './lnt/calculator.js';

export const LENDER_RULES = {
  kotak,
  tata,
  poonawala,
  abfl,
  chola,
  bandhan,
  'au-bank': auBank,
  smfg,
  incred,
  hdfc,
  icici,
  idfc,
  'axis-bank': axisBank,
  'axis-fin': axisFin,
  indusind,
  piramal,
  lnt
};

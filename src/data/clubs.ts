import { Club } from '../types';

export const CLUBS: Club[] = [
  { id: '1W', name: '1 Wood', maxYards: 230, loftDeg: 13, spinFactor: 0.6 },
  { id: '2W', name: '2 Wood', maxYards: 210, loftDeg: 16, spinFactor: 0.7 },
  { id: '3I', name: '3 Iron', maxYards: 180, loftDeg: 22, spinFactor: 0.9 },
  { id: '5I', name: '5 Iron', maxYards: 155, loftDeg: 28, spinFactor: 1.1 },
  { id: 'PW', name: 'Pitching Wedge', maxYards: 115, loftDeg: 44, spinFactor: 1.5 },
  { id: 'PT', name: 'Putter', maxYards: 35, loftDeg: 2, spinFactor: 0.1 },
];

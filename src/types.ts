export type SurfaceType = 'tee' | 'fairway' | 'rough' | 'bunker' | 'green' | 'water';

export type ClubId = '1W' | '2W' | '3I' | '5I' | 'PW' | 'PT';

export interface Club {
  id: ClubId;
  name: string;
  maxYards: number;
  loftDeg: number;
  spinFactor: number;
}

export interface CharacterBuff {
  windReduction?: number;      // e.g. 0.5 = 50% less wind
  powerBonus?: number;         // e.g. 0.1 = +10% power
  gravityReduction?: number;   // e.g. 0.15 = 15% less gravity
  ignoreRough?: boolean;
  ignoreBunker?: boolean;
  pangyaZoneScale?: number;    // e.g. 2.0 = 2x wider Pangya zone
  rollBonus?: number;          // e.g. 0.2 = +20% roll distance
  gaugeChargeMult?: number;    // e.g. 2.0 = 2x special gauge gain
  spinMult?: number;           // e.g. 2.0 = 2x spin/curve
  barSpeedScale?: number;      // e.g. 0.75 = 25% slower bar
  showFullTrajectory?: boolean;
  greenSlopeReduction?: number;// e.g. 0.5 = 50% less slope effect
}

export interface CharacterDef {
  id: string;
  name: string;
  anime: string;
  buffTitle: string;
  buffDesc: string;
  price: number;
  colors: {
    skin: number;
    hair: number;
    top: number;
    bottom: number;
    accent: number;
  };
  accessory:
    | 'ribbon'
    | 'blindfold'
    | 'bell'
    | 'cap'
    | 'strawhat'
    | 'spiky'
    | 'headband'
    | 'haori'
    | 'cape';
  buff: CharacterBuff;
}

export type SwingPhase = 'idle' | 'power' | 'impact' | 'flying' | 'putting' | 'bot_turn' | 'hole_complete';

export interface BotState {
  name: string;
  characterId: string;
  strokes: number;
  distanceToPin: number;
  finished: boolean;
  position: { x: number; y: number; z: number };
}

import { GameConfig } from "./types";

export const DEFAULT_CONFIG: GameConfig = {
  duration: 60,
};

export const MIN_DURATION = 30;
export const MAX_DURATION = 180;
export const COUNTDOWN_DURATION = 10;

// Acceleration threshold to register a "shake"
export const SHAKE_THRESHOLD = 15;
// Minimum time (ms) between shakes to prevent noise
export const SHAKE_COOLDOWN = 100;

export const MOCK_PEER_NAMES = [
  "Device-X12",
  "Pixel-Pro",
  "iPhone-15",
  "Galaxy-S24"
];

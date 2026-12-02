export const K = {
  width: 360, lanes: 5, laneW: 72, itemSize: 34,
  catcherW: 84, catcherH: 30, catcherY: 70, // height above bottom
  catcherSpeed: 760, // max horizontal speed (units/s); full-width travel 0.47s
  startFall: 170, maxFall: 360, fallPerSec: 3.5,
  minRowTime: 0.85, // min seconds between rows at any speed -> any lane reachable
  lives: 3, shieldTime: 6, waveEvery: 12, waveRows: 4,
};
export const REACH_TIME = (K.lanes * K.laneW) / K.catcherSpeed;

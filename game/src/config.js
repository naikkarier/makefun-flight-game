// Terbang Nusantara: tuning in one place.
export const CFG = {
  viewW: 960,
  viewH: 640,
  horizonY: 520,
  planeScreenX: 300,
  step: 1 / 60,

  // Flight model.
  speedMin: 55,
  speedMax: 260,
  throttleAccel: 90,
  throttleDecel: 70,
  climbRate: 150,
  sinkRate: 55,
  liftSpeed: 120,

  // Fuel and lives.
  fuelMax: 100,
  fuelDrainIdle: 0.35,
  fuelDrainFull: 1.35,
  fuelPerRing: 12,
  fuelRespawn: 60,
  lives: 3,

  // Rings and runways.
  ringRadius: 34,
  ringScore: 100,
  ringsPerLeg: 6,
  runwayLength: 240,
  runwayScore: 250,
  legsToWin: 3,
  landSpeedMax: 140,
  landAltMax: 18,

  // Terrain.
  terrainMax: 120,
  seaLevel: 0,

  // Scoring.
  distanceScore: 1,
};

export const LEGS = [
  { name: 'Pulau Jawa', ringAlt: [150, 220, 300, 360, 180, 260] },
  { name: 'Pulau Bali', ringAlt: [180, 250, 330, 380, 210, 300] },
  { name: 'Pulau Lombok', ringAlt: [200, 280, 340, 400, 240, 320] },
];

export const MESSAGES = {
  title: 'TERBANG NUSANTARA',
  subtitle: 'Terbang melintasi kepulauan, lewati cincin, mendarat di landasan.',
  start: 'Tekan Spasi atau klik untuk lepas landas',
  controls: 'Atas/Bawah: naik turun  Kiri/Kanan: gas  P: jeda  M: suara',
  complete: 'MISI SELESAI!',
  over: 'PESAWAT JATUH',
};

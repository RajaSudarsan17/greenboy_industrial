import { GENERATED } from './generated';

const BASE_MEDIA = {
  heroSystem: '/media/gb/genset-gs500.webp',
  heroDawn: '/media/gb/genset-gs500.webp',
  scrExploded: '/media/gb/genset-gs500.webp',
  hcscr: '/media/gb/control-room.webp',
  dpf: '/media/gb/genset-gs500.webp',
  atcu: '/media/gb/control-room.webp',
  recd: '/media/gb/genset-gs500.webp',
  dosing: '/media/gb/control-room.webp',
  assemblyLine: '/media/gb/plant-floor.webp',
  testLab: '/media/gb/emission-lab.webp',
  compactScr: '/media/gb/control-room.webp',
  oxidationBooster: '/media/gb/emission-analysis.webp',
  canningWelding: '/media/gb/plant-floor.webp',
  qualityInspection: '/media/gb/emission-analysis.webp',
  fieldService: '/media/gb/control-room.webp',
  dataCentreGensets: '/media/gb/genset-gs1250.webp',
  plantExterior: '/media/gb/plant-floor.webp',
  indGensets: '/media/gb/genset-line.webp',
  indDatacentres: '/media/gb/control-room.webp',
  indConstruction: '/media/gb/engine-dg1000.webp',
  indAgriculture: '/media/gb/engine-series.webp',
  indIndustrial: '/media/gb/engine-dg750.webp',
  indExport: '/media/gb/genset-gs500.webp',
  detailHoneycomb: '/media/gb/emission-analysis.webp',
  detailDpfFace: '/media/gb/genset-gs500.webp',
  detailInjector: '/media/gb/control-room.webp',
  detailMixer: '/media/gb/emission-analysis.webp',
  detailSensor: '/media/gb/control-room.webp',
  detailVband: '/media/gb/genset-gs500.webp',
  detailTank: '/media/gb/genset-gs500.webp',
  detailEcuConnector: '/media/gb/control-room.webp',
};

export const MEDIA = { ...BASE_MEDIA, ...GENERATED.site } as typeof BASE_MEDIA;

export const lightMedia = (src: string): string | null =>
  src.startsWith('/media/') ? src.replace('/media/', '/media/light/') : null;

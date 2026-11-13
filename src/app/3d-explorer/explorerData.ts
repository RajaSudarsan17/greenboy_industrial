import type { ModelKey } from '@/components/three/models';

export interface ExplorerPart {
  id: string;
  title: string;
  role: string;
  points: string[];
  spec: string;
  image: string;
  detail?: string;
}

export interface ExplorerModel {
  key: ModelKey;
  name: string;
  tagline: string;
  overview: string;
  stats: { value: string; label: string }[];
  views: { label: string; image: string }[];
  steps: { title: string; body: string }[];
  parts: ExplorerPart[];
}

export const EXPLORER_MODELS: ExplorerModel[] = [
  {
    key: 'canopy',
    name: 'GB-GS500 Canopy Genset',
    tagline: '500 kVA acoustic canopy generator set',
    overview:
      'A complete prime-power set: six-cylinder diesel engine, brushless alternator, radiator, base-frame fuel tank and digital control panel inside a weather-proof acoustic canopy with emission control integrated.',
    stats: [
      {
        value: '500 kVA',
        label: 'Prime power',
      },
      {
        value: '415 V',
        label: '3-phase, 50 Hz',
      },
      {
        value: '1000 L',
        label: 'Fuel tank',
      },
      {
        value: 'CPCB IV+',
        label: 'Emission norm',
      },
    ],
    views: [
      {
        label: 'Product',
        image: '/media/gb/genset-gs500.webp',
      },
    ],
    steps: [
      {
        title: 'Start',
        body: 'The digital controller starts the engine automatically on mains failure and brings it to rated speed.',
      },
      {
        title: 'Generate',
        body: 'The brushless alternator converts engine torque to 415 V three-phase power.',
      },
      {
        title: 'Cool',
        body: 'The radiator and fan pull air through the louvres and push it out through the rain hood.',
      },
      {
        title: 'Monitor',
        body: 'Voltage, frequency, load and faults are shown on the panel and sent over RS485 Modbus.',
      },
    ],
    parts: [
      {
        id: 'base-tank',
        title: 'Base-frame fuel tank',
        role: 'Carries the set and stores the diesel for long unattended runs.',
        points: ['Fabricated steel base frame', 'Integral day tank', 'Anti-vibration mounts'],
        spec: '1000 L',
        image: '/media/gb/genset-gs500.webp',
      },
      {
        id: 'canopy',
        title: 'Acoustic canopy',
        role: 'Keeps rain and dust out and holds noise at the site limit.',
        points: ['Sound-absorbing lining', 'Powder-coated panels', 'Lift-off roof sections'],
        spec: 'Acoustic enclosure',
        image: '/media/gb/genset-gs500.webp',
      },
      {
        id: 'doors',
        title: 'Service doors',
        role: 'Gives access to the engine, alternator and batteries for routine service.',
        points: ['Lockable hinged doors', 'Gaskets for sealing', 'Full-length service access'],
        spec: 'Lockable',
        image: '/media/gb/genset-gs500.webp',
      },
      {
        id: 'louvres',
        title: 'Air-intake louvres',
        role: 'Lets cool air in while blocking rain and noise.',
        points: ['Acoustic louvres', 'Weather-sealed', 'Matched to the radiator airflow'],
        spec: 'Weather-proof',
        image: '/media/gb/genset-gs500.webp',
      },
      {
        id: 'radiator-grille',
        title: 'Radiator outlet & rain hood',
        role: 'Sends hot air out of the canopy without letting rain in.',
        points: ['Hooded outlet', 'Low-noise discharge', 'Matched to fan airflow'],
        spec: 'Rain hood',
        image: '/media/gb/genset-gs500.webp',
      },
      {
        id: 'control-panel',
        title: 'Control panel',
        role: 'Auto-start controller with protection and monitoring.',
        points: [
          'Digital auto start',
          'Over/under voltage and frequency protection',
          'RS485 Modbus',
        ],
        spec: 'Digital controller',
        image: '/media/gb/genset-gs500.webp',
      },
    ],
  },
  {
    key: 'open',
    name: 'GB-GS Open Skid Genset',
    tagline: 'Open-frame set for plant rooms',
    overview:
      'The same engine and alternator as the canopy set on an open base frame for indoor plant rooms, with the radiator, batteries, air cleaner and control panel in plain view for easy service.',
    stats: [
      {
        value: '25–1250 kVA',
        label: 'Range',
      },
      {
        value: '50 Hz',
        label: 'Frequency',
      },
      {
        value: '0.8 lag',
        label: 'Power factor',
      },
      {
        value: 'Modbus',
        label: 'Communication',
      },
    ],
    views: [
      {
        label: 'Product',
        image: '/media/gb/genset-line.webp',
      },
    ],
    steps: [
      {
        title: 'Mount',
        body: 'The engine and alternator sit on a rigid base frame on anti-vibration mounts.',
      },
      {
        title: 'Breathe',
        body: 'The air cleaner and turbocharger feed clean air to the engine.',
      },
      {
        title: 'Generate',
        body: 'The alternator delivers regulated three-phase power.',
      },
      {
        title: 'Control',
        body: 'The panel starts, protects and reports on the set.',
      },
    ],
    parts: [
      {
        id: 'frame',
        title: 'Base frame & mounts',
        role: 'Holds the whole set rigid and isolates vibration.',
        points: ['Welded steel frame', 'Anti-vibration mounts', 'Lifting points'],
        spec: 'Steel',
        image: '/media/gb/genset-line.webp',
      },
      {
        id: 'engine',
        title: 'Six-cylinder engine',
        role: 'The diesel engine that drives the alternator.',
        points: ['Common rail injection', 'Liquid cooled', 'CPCB IV+ ready'],
        spec: '6-cylinder',
        image: '/media/gb/genset-line.webp',
      },
      {
        id: 'exhaust-turbo',
        title: 'Exhaust manifold & turbocharger',
        role: 'Collects exhaust and drives the turbo for more power per litre.',
        points: ['Lagged manifold', 'Turbocharged', 'Flanged for the RECD'],
        spec: 'Turbocharged',
        image: '/media/gb/genset-line.webp',
      },
      {
        id: 'air-cleaner',
        title: 'Air cleaner',
        role: 'Protects the engine from dust.',
        points: ['Dry-type element', 'Service indicator', 'Easy element change'],
        spec: 'Dry type',
        image: '/media/gb/genset-line.webp',
      },
      {
        id: 'radiator',
        title: 'Radiator & fan',
        role: 'Rejects engine heat to the room air.',
        points: ['Engine-driven fan', 'Pressure cap', 'Guarded fan'],
        spec: 'Liquid cooling',
        image: '/media/gb/genset-line.webp',
      },
      {
        id: 'alternator',
        title: 'Alternator',
        role: 'Converts shaft power into electricity.',
        points: ['Brushless', 'PMG excitation', 'Class H insulation'],
        spec: 'Brushless',
        image: '/media/gb/genset-line.webp',
      },
      {
        id: 'batteries',
        title: 'Starting batteries',
        role: 'Start the engine on demand.',
        points: ['Maintenance-free', 'Float charger', 'Secure tray'],
        spec: '24 V',
        image: '/media/gb/genset-line.webp',
      },
      {
        id: 'control-panel',
        title: 'Control panel',
        role: 'Auto start and protection.',
        points: ['Digital controller', 'Protection suite', 'Remote monitoring'],
        spec: 'Digital',
        image: '/media/gb/genset-line.webp',
      },
    ],
  },
  {
    key: 'marine',
    name: 'GB-DG Heavy Duty Diesel Engine',
    tagline: 'Heavy-duty diesel engine platform',
    overview:
      'The large-frame diesel engine platform behind the Green Boy heavy-duty range: rigid block, turbocharged, electronically controlled and built for long service intervals.',
    stats: [
      {
        value: '750–1000 kW',
        label: 'Power',
      },
      {
        value: 'Common rail',
        label: 'Fuel system',
      },
      {
        value: 'Liquid cooled',
        label: 'Cooling',
      },
      {
        value: 'BS-VI',
        label: 'Emission norm',
      },
    ],
    views: [
      {
        label: 'Product',
        image: '/media/gb/engine-dg1000.webp',
      },
    ],
    steps: [
      {
        title: 'Breathe',
        body: 'The turbocharger forces charge air into the cylinders.',
      },
      {
        title: 'Burn',
        body: 'Electronically controlled injection burns the fuel in each cylinder.',
      },
      {
        title: 'Drive',
        body: 'The crankshaft delivers torque to the flywheel and driven equipment.',
      },
      {
        title: 'Clean',
        body: 'The exhaust manifold feeds the emission control device.',
      },
    ],
    parts: [
      {
        id: 'bedplate',
        title: 'Bedplate & mounts',
        role: 'Foundation of the engine.',
        points: ['Cast bedplate', 'Rigid mounting', 'Vibration isolation'],
        spec: 'Cast iron',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'block',
        title: 'Engine block & crankcase',
        role: 'Holds the cylinders and crankshaft.',
        points: ['High-strength casting', 'Wet liners', 'Oil galleries'],
        spec: 'Cast',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'cylinder-heads',
        title: 'Cylinder covers',
        role: 'Seal the cylinders and carry the valves.',
        points: ['Four valves per cylinder', 'Common-rail injector seat', 'Easy access'],
        spec: 'Per cylinder',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'exhaust-manifold',
        title: 'Lagged exhaust manifold',
        role: 'Collects exhaust from all cylinders.',
        points: ['Insulated', 'Low heat loss', 'Flanged outlet'],
        spec: 'Lagged',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'turbocharger',
        title: 'Turbocharger',
        role: 'Raises charge-air pressure.',
        points: ['High-efficiency compressor', 'Water-cooled', 'Waste-gate control'],
        spec: 'Turbo',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'flywheel',
        title: 'Flywheel & turning gear',
        role: 'Smooths torque and couples to the load.',
        points: ['Balanced', 'Turning gear', 'SAE housing'],
        spec: 'SAE',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'pumps',
        title: 'Engine-driven pumps',
        role: 'Circulate coolant, oil and fuel.',
        points: ['Gear-driven', 'Priming', 'Serviceable'],
        spec: 'Engine driven',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'walkways',
        title: 'Walkways & handrails',
        role: 'Give safe access for service.',
        points: ['Anti-slip', 'Handrails', 'Removable'],
        spec: 'Safe access',
        image: '/media/gb/engine-dg1000.webp',
      },
      {
        id: 'local-panel',
        title: 'Local control panel',
        role: 'Shows engine data at the engine.',
        points: ['Gauges', 'Alarms', 'Emergency stop'],
        spec: 'Local',
        image: '/media/gb/engine-dg1000.webp',
      },
    ],
  },
];

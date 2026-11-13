export interface Product {
  id: string;
  name: string;
  category: string;
  image: string;
  alt: string;
  power: string;
  emissionNorm: string;
  certifications: string[];
  description: string;
  specifications: {
    label: string;
    value: string;
  }[];
  technicalDetails: {
    section: string;
    items: { label: string; value: string }[];
  }[];
}

export const PRODUCTS: Product[] = [
  {
    id: 'gb-dg750',
    name: 'GB-DG750 Diesel Engine',
    category: 'Engines',
    image: '/media/gb/engine-dg750.webp',
    alt: 'Green Boy GB-DG750 industrial diesel engine',
    power: '750 kW',
    emissionNorm: 'BS-VI',
    certifications: ['CPCB', 'ICAT', 'ISO 9001'],
    description:
      'High-performance diesel engine designed for industrial applications with advanced emission control technology and superior fuel efficiency.',
    specifications: [
      {
        label: 'Displacement',
        value: '12.5 L',
      },
      {
        label: 'Cylinders',
        value: '6 inline',
      },
      {
        label: 'Fuel system',
        value: 'Common rail',
      },
      {
        label: 'Cooling',
        value: 'Liquid cooled',
      },
    ],
    technicalDetails: [
      {
        section: 'Performance',
        items: [
          {
            label: 'Max torque',
            value: '3500 Nm @ 1400 rpm',
          },
          {
            label: 'Fuel consumption',
            value: '195 g/kWh',
          },
          {
            label: 'Oil capacity',
            value: '45 L',
          },
          {
            label: 'Operating temperature',
            value: '85–95 °C',
          },
        ],
      },
      {
        section: 'Dimensions & weight',
        items: [
          {
            label: 'Length',
            value: '1850 mm',
          },
          {
            label: 'Width',
            value: '950 mm',
          },
          {
            label: 'Height',
            value: '1200 mm',
          },
          {
            label: 'Dry weight',
            value: '1850 kg',
          },
        ],
      },
    ],
  },
  {
    id: 'gb-gs500',
    name: 'GB-GS500 Genset',
    category: 'Gensets',
    image: '/media/gb/genset-gs500.webp',
    alt: 'Green Boy GB-GS500 canopy generator set',
    power: '500 kVA',
    emissionNorm: 'CPCB-IV+',
    certifications: ['CPCB', 'ARAI', 'ISO 9001'],
    description:
      'Reliable power generation with integrated emission control and advanced monitoring for continuous industrial operations.',
    specifications: [
      {
        label: 'Voltage',
        value: '415 V 3-phase',
      },
      {
        label: 'Frequency',
        value: '50 Hz',
      },
      {
        label: 'Power factor',
        value: '0.8 lagging',
      },
      {
        label: 'Fuel tank',
        value: '1000 L',
      },
    ],
    technicalDetails: [
      {
        section: 'Electrical',
        items: [
          {
            label: 'Prime power',
            value: '500 kVA / 400 kW',
          },
          {
            label: 'Standby power',
            value: '550 kVA / 440 kW',
          },
          {
            label: 'Current rating',
            value: '695 A',
          },
          {
            label: 'Alternator',
            value: 'Brushless PMG',
          },
        ],
      },
      {
        section: 'Control & monitoring',
        items: [
          {
            label: 'Control panel',
            value: 'Digital auto start',
          },
          {
            label: 'Protection',
            value: 'Over/under voltage and frequency',
          },
          {
            label: 'Monitoring',
            value: 'Real-time parameter display',
          },
          {
            label: 'Communication',
            value: 'RS485 Modbus',
          },
        ],
      },
    ],
  },
  {
    id: 'gb-dg1000',
    name: 'GB-DG1000 Heavy Duty Engine',
    category: 'Engines',
    image: '/media/gb/engine-dg1000.webp',
    alt: 'Green Boy GB-DG1000 heavy duty diesel engine',
    power: '1000 kW',
    emissionNorm: 'Euro-V',
    certifications: ['CPCB', 'ICAT', 'ISO 9001', 'CE'],
    description:
      'Heavy-duty diesel engine for demanding industrial applications with enhanced durability and extended service intervals.',
    specifications: [
      {
        label: 'Displacement',
        value: '18.0 L',
      },
      {
        label: 'Cylinders',
        value: '8 V-type',
      },
      {
        label: 'Fuel system',
        value: 'Electronic control',
      },
      {
        label: 'Cooling',
        value: 'Liquid cooled',
      },
    ],
    technicalDetails: [
      {
        section: 'Performance',
        items: [
          {
            label: 'Max torque',
            value: '5200 Nm @ 1300 rpm',
          },
          {
            label: 'Fuel consumption',
            value: '185 g/kWh',
          },
          {
            label: 'Oil capacity',
            value: '65 L',
          },
          {
            label: 'Operating temperature',
            value: '80–95 °C',
          },
        ],
      },
      {
        section: 'Dimensions & weight',
        items: [
          {
            label: 'Length',
            value: '2200 mm',
          },
          {
            label: 'Width',
            value: '1100 mm',
          },
          {
            label: 'Height',
            value: '1400 mm',
          },
          {
            label: 'Dry weight',
            value: '2650 kg',
          },
        ],
      },
    ],
  },
  {
    id: 'gb-gs1250',
    name: 'GB-GS1250 Prime Genset',
    category: 'Gensets',
    image: '/media/gb/genset-gs1250.webp',
    alt: 'Green Boy GB-GS1250 prime generator set',
    power: '1250 kVA',
    emissionNorm: 'Tier-4',
    certifications: ['CPCB', 'ARAI', 'ISO 9001'],
    description:
      'High-capacity prime power genset with advanced load management and remote monitoring for critical applications.',
    specifications: [
      {
        label: 'Voltage',
        value: '11 kV 3-phase',
      },
      {
        label: 'Frequency',
        value: '50 / 60 Hz',
      },
      {
        label: 'Power factor',
        value: '0.8 lagging',
      },
      {
        label: 'Fuel tank',
        value: '2500 L',
      },
    ],
    technicalDetails: [
      {
        section: 'Electrical',
        items: [
          {
            label: 'Prime power',
            value: '1250 kVA / 1000 kW',
          },
          {
            label: 'Standby power',
            value: '1375 kVA / 1100 kW',
          },
          {
            label: 'Current rating',
            value: '65.6 A',
          },
          {
            label: 'Alternator',
            value: 'Brushless synchronous',
          },
        ],
      },
      {
        section: 'Control & monitoring',
        items: [
          {
            label: 'Control panel',
            value: 'PLC-based auto control',
          },
          {
            label: 'Protection',
            value: 'Comprehensive protection suite',
          },
          {
            label: 'Monitoring',
            value: 'IoT cloud monitoring',
          },
          {
            label: 'Communication',
            value: 'Ethernet + 4G LTE',
          },
        ],
      },
    ],
  },
  {
    id: 'gb-hybrid',
    name: 'GB Custom Hybrid System',
    category: 'Custom Solutions',
    image: '/media/gb/hybrid.webp',
    alt: 'Green Boy hybrid power system with solar and battery storage',
    power: '500 kW + 250 kWh',
    emissionNorm: 'BS-VI',
    certifications: ['CPCB', 'ICAT', 'ISO 9001'],
    description:
      'Custom-engineered hybrid power combining diesel generation with solar and battery storage for optimised efficiency.',
    specifications: [
      {
        label: 'Diesel capacity',
        value: '500 kW',
      },
      {
        label: 'Battery storage',
        value: '250 kWh',
      },
      {
        label: 'Solar integration',
        value: 'Up to 200 kWp',
      },
      {
        label: 'Grid sync',
        value: 'Bi-directional',
      },
    ],
    technicalDetails: [
      {
        section: 'System configuration',
        items: [
          {
            label: 'Operating modes',
            value: 'Grid / diesel / battery / hybrid',
          },
          {
            label: 'Load management',
            value: 'Intelligent auto-switching',
          },
          {
            label: 'Efficiency',
            value: '92% system efficiency',
          },
          {
            label: 'Switchover',
            value: '<50 ms',
          },
        ],
      },
      {
        section: 'Smart features',
        items: [
          {
            label: 'Energy management',
            value: 'Load-profile optimisation',
          },
          {
            label: 'Remote control',
            value: 'Mobile app and web portal',
          },
          {
            label: 'Analytics',
            value: 'Real-time energy analytics',
          },
          {
            label: 'Integration',
            value: 'BMS / SCADA compatible',
          },
        ],
      },
    ],
  },
];

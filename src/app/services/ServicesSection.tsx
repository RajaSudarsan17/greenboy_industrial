import ServicesInteractive from './components/ServicesInteractive';

export default function ServicesSection() {
  const services = [
    {
      icon: 'CogIcon',
      title: 'Engine & Genset Manufacturing',
      description:
        'Assembly of industrial diesel engines and generator sets at our SIPCOT Sriperumbudur plant near Chennai, built to standard ratings or to your duty cycle.',
      features: [
        'Engines from 10 kW to 1000 kW',
        'Gensets from 25 kVA to 1250 kVA',
        'Dynamometer and load-bank test on every unit',
        'Canopy, open-skid and containerised builds',
        'Serial-number traceability',
      ],

      slaTime: '4-8 weeks',
    },
    {
      icon: 'BeakerIcon',
      title: 'Emission Testing & Validation',
      description:
        'Engine-dynamometer emission runs and performance cycles to prove compliance before dispatch.',
      features: [
        'CPCB IV+ and BS-VI test cycles',
        'NOx, PM, CO and HC measurement',
        'Load-bank and transient response runs',
        'Noise checks on acoustic canopies',
        'Test reports for certification agencies',
      ],

      slaTime: '2-4 weeks',
    },
    {
      icon: 'WrenchScrewdriverIcon',
      title: 'Installation & Commissioning',
      description:
        'Site survey, delivery, positioning, cabling and commissioning of engines and gensets, with operator training and a handover file.',
      features: [
        'Site survey and foundation guidance',
        'Crane lift, positioning and alignment',
        'Fuel, exhaust and electrical connections',
        'Load test and commissioning report',
        'Operator training',
      ],

      slaTime: '1-3 weeks',
    },
    {
      icon: 'CpuChipIcon',
      title: 'Hybrid Systems & Monitoring',
      description:
        'Diesel, solar and battery systems engineered around your load profile, with remote monitoring across every set in the field.',
      features: [
        'Hybrid sizing from the site load profile',
        'Grid, diesel, battery and solar switching',
        'Remote monitoring over Ethernet and 4G',
        'Alerts and run-hour reports',
        'Preventive maintenance planning',
      ],

      slaTime: '6-12 weeks',
    },
  ];

  return <ServicesInteractive services={services} />;
}

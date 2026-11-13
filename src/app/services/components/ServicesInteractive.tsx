'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import ServiceCard from './ServiceCard';
import ServiceRequestForm from './ServiceRequestForm';

interface Service {
  icon: string;
  title: string;
  description: string;
  features: string[];
  slaTime: string;
}

interface ServicesInteractiveProps {
  services: Service[];
}

export default function ServicesInteractive({ services }: ServicesInteractiveProps) {
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const reduce = useReducedMotion();

  const handleInquire = (serviceTitle: string) => {
    setSelectedService(serviceTitle);
    setShowRequestForm(true);
  };

  const handleCloseForm = () => {
    setShowRequestForm(false);
    setSelectedService(null);
  };

  return (
    <>
      <section id="services" className="scroll-mt-24 py-20 px-6 md:px-16 lg:px-20">
        <div style={{ perspective: 1200 }}>
          <motion.header
            initial={reduce ? false : { opacity: 0, z: -320, rotateX: 10 }}
            whileInView={{ opacity: 1, z: 0, rotateX: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.9, ease: [0.22, 0.61, 0.36, 1] }}
            className="mb-10"
          >
            <p className="text-sm text-ink/70">▪ Services</p>
            <h2 className="mt-4 text-[clamp(2.2rem,4.4vw,4rem)] leading-[0.95] text-ink">
              Engineering <em>services</em> suite
            </h2>
          </motion.header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((service, index) => (
              <ServiceCard
                key={service.title}
                index={index}
                {...service}
                onInquire={() => handleInquire(service.title)}
              />
            ))}
          </div>
        </div>
      </section>

      {showRequestForm && selectedService && (
        <ServiceRequestForm serviceType={selectedService} onClose={handleCloseForm} />
      )}
    </>
  );
}

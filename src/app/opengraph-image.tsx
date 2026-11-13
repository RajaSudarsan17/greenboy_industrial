import { ImageResponse } from 'next/og';

export const alt =
  'Green Boy India — Engines, gensets and RECD built for CPCB IV+';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  const lines = Array.from({ length: 14 }, (_, i) => i);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: 'radial-gradient(ellipse 70% 60% at 60% 70%, #244d1a 0%, #070c05 70%)',
        color: '#f1f6ee',
        position: 'relative',
      }}
    >
      {lines.map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 300 + i * 18 + Math.sin(i) * 20,
            height: 1,
            background: `rgba(43,143,224,${0.06 + (i % 4) * 0.04})`,
            transform: `rotate(${-3 + i * 0.4}deg)`,
          }}
        />
      ))}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontSize: 26,
          letterSpacing: 6,
          color: '#96d879',
        }}
      >
        GREEN BOY MOTOR WORKS
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ fontSize: 76, lineHeight: 1.02, fontStyle: 'italic', maxWidth: 900 }}>
          Precision Engineering for a Regulated World
        </div>
        <div style={{ fontSize: 28, color: 'rgba(241,246,238,0.75)' }}>
          Engines · Gensets · Retrofit RECD · Hybrid systems
        </div>
      </div>
      <div style={{ display: 'flex', gap: 28, fontSize: 24, color: 'rgba(241,246,238,0.7)' }}>
        <span>CPCB IV+</span>
        <span>Stage V</span>
        <span>Euro VI</span>
        <span>ISO 9001:2015</span>
        <span>greenboy.co.in</span>
      </div>
    </div>,
    size
  );
}

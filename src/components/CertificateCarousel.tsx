import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Award, ArrowUpRight, X } from 'lucide-react';

export interface CertificateCardItem {
  id: string;
  image?: string;
  title: string;
  description: string;
  issuer?: string;
  year?: string;
  alt?: string;
}

export const DEFAULT_CERTIFICATES: CertificateCardItem[] = [
  {
    id: 'certificate-1',
    image: '/Certificates/182804170.png',
    title: 'Business Leadership Course',
    issuer: 'iampm.club · IAM.Leader',
    year: '2026',
    description:
      'Equivalent of 16 professional units — Motivation, Team Coaching, Interpersonal Coaching, Emotional Intelligence.',
    alt: 'Business Leadership Course certificate — Igor Yukhnin, iampm.club',
  },
  {
    id: 'certificate-2',
    image: '/Certificates/Sert_PM.png',
    title: 'IT Product Management Course',
    issuer: 'iampm.club · ProductMan',
    year: '2024',
    description:
      'Equivalent of 21 professional units — Marketing, Design Thinking, UX Research, MVP Building, Business Modeling, Customer Development.',
    alt: 'IT Product Management Course certificate — Igor Yukhnin, iampm.club',
  },
];

interface CertificateCarouselProps {
  certificates?: CertificateCardItem[];
}

export default function CertificateCarousel({
  certificates = DEFAULT_CERTIFICATES,
}: CertificateCarouselProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const sliderCertificates = certificates.filter((c) => Boolean(c.image));
  const isModalOpen = selectedIndex !== null && sliderCertificates.length > 0;
  const activeCertificate = isModalOpen ? sliderCertificates[selectedIndex] : null;

  const handlePrev = () => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + sliderCertificates.length) % sliderCertificates.length
    );
  };

  const handleNext = () => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + 1) % sliderCertificates.length
    );
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (sliderCertificates.length > 1) {
        if (e.key === 'ArrowLeft') handlePrev();
        if (e.key === 'ArrowRight') handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModalOpen, sliderCertificates.length]);

  return (
    <>
      {/* Calm editorial index rows — keeps visual balance so the photo strip below stays the hero */}
      <div className="w-full">
        {certificates.map((item, index) => {
          const sliderIdx = sliderCertificates.findIndex((c) => c.id === item.id);
          const isInteractive = sliderIdx !== -1;
          const RowTag = isInteractive ? 'button' : 'div';
          const headingText = [item.title, item.issuer, item.year].filter(Boolean).join(' · ');
          const isFirst = index === 0;
          const isLast = index === certificates.length - 1;

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{
                duration: 0.65,
                delay: Math.min(index * 0.08, 0.32),
                ease: [0.16, 1, 0.3, 1],
              }}
              className={!isLast ? 'border-b border-white/[0.08]' : ''}
            >
              <RowTag
                type={isInteractive ? 'button' : undefined}
                onClick={isInteractive ? () => setSelectedIndex(sliderIdx) : undefined}
                aria-label={isInteractive ? `View ${item.title} certificate` : undefined}
                className={`group w-full ${isFirst ? 'pt-0' : 'pt-6'} ${isLast ? 'pb-0' : 'pb-6'} flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff6900] focus-visible:ring-inset ${
                  isInteractive ? 'cursor-pointer' : ''
                }`}
              >
                {/* Compact muted thumbnail (+20%, 8px grid: 136x96px, A4 1.416:1) */}
                <div className="relative w-[136px] h-[96px] shrink-0 overflow-hidden rounded-[8px] bg-[#0c0c0e] after:content-[''] after:absolute after:inset-0 after:rounded-[8px] after:border after:border-white/[0.10] group-hover:after:border-white/[0.24] after:pointer-events-none after:transition-colors after:duration-200">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.alt || item.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="w-full h-full object-cover scale-[1.01] opacity-80 saturate-[0.28] brightness-[0.86] group-hover:opacity-100 group-hover:saturate-100 group-hover:brightness-100 transition-all duration-300 select-none pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/40 group-hover:text-[#ff6900] transition-colors duration-200">
                      <Award size={20} strokeWidth={1.5} />
                    </div>
                  )}
                </div>

                {/* Single unified white heading matching Experience company title */}
                <div className="flex-1 min-w-0">
                  <h4 className="text-[20px] leading-[28px] font-dm-sans font-bold text-white tracking-[0px] md:tracking-[-0.5px] transition-colors duration-200">
                    {headingText}
                  </h4>
                  <p className="text-[14px] leading-[24px] font-light text-white/50 mt-2 max-w-[64ch]">
                    {item.description}
                  </p>
                </div>

                {/* Subtle open-preview affordance (color change only, no motion) */}
                {isInteractive && (
                  <span
                    aria-hidden="true"
                    className="self-start sm:self-center w-10 h-10 rounded-full border border-white/[0.12] bg-white/[0.02] text-white/50 group-hover:border-[#ff6900]/60 group-hover:bg-[#ff6900]/10 group-hover:text-[#ff6900] flex items-center justify-center transition-colors duration-200 shrink-0"
                  >
                    <ArrowUpRight size={16} strokeWidth={1.75} />
                  </span>
                )}
              </RowTag>
            </motion.div>
          );
        })}
      </div>

      {/* Lightbox Slider Modal (portaled above Navbar, matching Diploma viewer) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isModalOpen && activeCertificate && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setSelectedIndex(null)}
                className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative max-w-[min(820px,calc(54vh*1.4+48px))] w-full rounded-[16px] border border-white/[0.12] bg-[#0c0c0e] p-6 shadow-2xl flex flex-col"
                >
                  {/* Header bar aligned flush with the certificate card edges */}
                  <div className="flex items-start justify-between gap-6 pb-6">
                    <div className="min-w-0">
                      <p className="text-[16px] leading-[24px] font-dm-sans font-medium text-[#f5f5f5]">
                        {[activeCertificate.title, activeCertificate.issuer, activeCertificate.year]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <p className="text-[14px] leading-[24px] text-white/50 font-light mt-1">
                        {activeCertificate.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedIndex(null)}
                      aria-label="Close certificate preview"
                      className="w-10 h-10 rounded-full border border-white/[0.14] bg-white/[0.04] text-white/75 hover:text-white hover:bg-white/[0.10] hover:border-white/30 flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff6900]"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Horizontal Certificate Slider matching exact A4 landscape ratio */}
                  <div className="relative w-full aspect-[1.4/1] overflow-hidden rounded-[12px] bg-[#0c0c0e]">
                    <div
                      className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ transform: `translate3d(-${selectedIndex * 100}%, 0, 0)` }}
                    >
                      {sliderCertificates.map((cert) => (
                        <div key={cert.id} className="w-full h-full shrink-0">
                          <img
                            src={cert.image}
                            alt={cert.alt || cert.title}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-cover scale-[1.005] select-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom-Left Numbered Controls (matching Diploma viewer & StatsStrip) */}
                  {sliderCertificates.length > 1 && (
                    <div className="flex items-center gap-3 pt-6">
                      {sliderCertificates.map((cert, idx) => (
                        <button
                          key={cert.id}
                          type="button"
                          onClick={() => setSelectedIndex(idx)}
                          aria-label={`View certificate ${idx + 1}`}
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-sans text-xs font-medium border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff6900] ${
                            selectedIndex === idx
                              ? 'border-[#ff6900] bg-[#ff6900]/10 text-[#ff6900]'
                              : 'border-white/[0.12] bg-transparent text-white/40 hover:border-white/30 hover:bg-white/5 hover:text-[#f9f9f9]'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

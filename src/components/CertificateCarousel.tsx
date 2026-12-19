import { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Award } from 'lucide-react';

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
    title: 'Certificate Title 01',
    issuer: 'Issuing Organization · Year',
    description:
      'Add a short two-line note describing the certification focus, completed coursework, and key takeaways.',
    alt: 'Certificate 01',
  },
  {
    id: 'certificate-2',
    title: 'Certificate Title 02',
    issuer: 'Issuing Organization · Year',
    description:
      'Add a short two-line note describing the certification focus, completed coursework, and key takeaways.',
    alt: 'Certificate 02',
  },
];

interface CertificateCarouselProps {
  certificates?: CertificateCardItem[];
}

export default function CertificateCarousel({
  certificates = DEFAULT_CERTIFICATES,
}: CertificateCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragConstraint, setDragConstraint] = useState<number>(0);

  useEffect(() => {
    const updateConstraints = () => {
      if (containerRef.current && trackRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        const trackWidth = trackRef.current.scrollWidth;
        const maxScroll = Math.min(0, containerWidth - trackWidth);
        setDragConstraint(maxScroll);
      }
    };

    updateConstraints();
    const timer = setTimeout(updateConstraints, 100);
    window.addEventListener('resize', updateConstraints);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateConstraints);
    };
  }, [certificates]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden select-none cursor-grab active:cursor-grabbing pt-0 pb-0"
      data-draggable="true"
    >
      <motion.div
        ref={trackRef}
        drag="x"
        dragConstraints={{ right: 0, left: dragConstraint }}
        dragElastic={0.15}
        dragTransition={{ bounceStiffness: 350, bounceDamping: 28, power: 0.25 }}
        whileTap={{ cursor: 'grabbing' }}
        className="flex gap-4 items-start w-max px-0.5"
      >
        {certificates.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.7,
              delay: Math.min(index * 0.08, 0.4),
              ease: [0.16, 1, 0.3, 1],
            }}
            className="w-[280px] sm:w-[380px] md:w-[440px] lg:w-[460px] xl:w-[500px] shrink-0 group"
          >
            {/* Certificate Visual Frame (4:3 Landscape) */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#0c0c0e] border border-white/[0.08] group-hover:border-white/[0.18] transition-colors duration-300">
              {item.image ? (
                <>
                  <img
                    src={item.image}
                    alt={item.alt || item.title}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  {/* Subtle dot pattern */}
                  <div className="absolute inset-0 pointer-events-none opacity-[0.03] overflow-hidden">
                    <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <pattern
                          id={`certDotGrid-${item.id}`}
                          width="16"
                          height="16"
                          patternUnits="userSpaceOnUse"
                        >
                          <circle cx="2" cy="2" r="1" fill="currentColor" className="text-white" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill={`url(#certDotGrid-${item.id})`} />
                    </svg>
                  </div>

                  {/* Corner crosshairs */}
                  <div className="absolute top-3 left-3 w-2 h-2 border-t border-l border-white/[0.14] pointer-events-none" />
                  <div className="absolute top-3 right-3 w-2 h-2 border-t border-r border-white/[0.14] pointer-events-none" />
                  <div className="absolute bottom-3 left-3 w-2 h-2 border-b border-l border-white/[0.14] pointer-events-none" />
                  <div className="absolute bottom-3 right-3 w-2 h-2 border-b border-r border-white/[0.14] pointer-events-none" />

                  <div className="w-11 h-11 rounded-full border border-white/[0.12] bg-white/[0.03] flex items-center justify-center text-white/45 group-hover:text-[#ff6900] group-hover:border-[#ff6900]/30 transition-colors duration-300 mb-3 relative z-10">
                    <Award size={20} strokeWidth={1.5} />
                  </div>
                  <span className="text-[11px] font-sans tracking-[0.14em] uppercase text-white/45 group-hover:text-white/70 transition-colors duration-300 relative z-10">
                    Certificate 0{index + 1} Placeholder
                  </span>
                </div>
              )}
            </div>

            {/* Caption underneath certificate */}
            <div className="mt-4 px-1">
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="text-[15px] sm:text-[16px] leading-[22px] font-dm-sans font-medium text-[#f5f5f5] tracking-tight truncate">
                  {item.title}
                </h4>
                {item.year && (
                  <span className="text-[12px] leading-[16px] font-light text-white/40 shrink-0">
                    {item.year}
                  </span>
                )}
              </div>
              {item.issuer && (
                <p className="text-[12px] sm:text-[13px] leading-[18px] font-light text-white/40 mt-0.5 truncate">
                  {item.issuer}
                </p>
              )}
              <p className="text-[14px] leading-[21px] font-light text-white/55 mt-2">
                {item.description}
              </p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

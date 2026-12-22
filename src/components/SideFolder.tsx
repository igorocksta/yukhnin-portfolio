import { useId, useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useInView, motion, AnimatePresence } from 'motion/react';
import { Award, X } from 'lucide-react';

export interface DiplomaItem {
  id: string;
  title: string;
  subtitle?: string;
  year?: string;
  image?: string;
}

export const DEFAULT_DIPLOMAS: DiplomaItem[] = [
  {
    id: 'diploma-cover',
    title: 'Specialist Diploma — Architect',
    subtitle: 'Kharkiv National Academy of Municipal Economy · Urban Planning',
    year: '2004-2010',
    image: `/Diploma/${encodeURIComponent('диплом_специалиста.jpg_f7b3bb2c 1.png')}`,
  },
  {
    id: 'diploma-inner',
    title: 'Specialist Diploma — Architect',
    subtitle: 'Kharkiv National Academy of Municipal Economy · Urban Planning',
    year: '2004-2010',
    image: `/Diploma/${encodeURIComponent('диплом_специалиста2.jpg_96a7439c 1.png')}`,
  },
];

export type SideFolderProps = {
  className?: string;
  /** Accessible description of the scene */
  label?: string;
  /** Diploma cards inside the folder (up to 3) */
  diplomas?: DiplomaItem[];
  /** Optional subtle caption below the folder */
  caption?: string;
};

/* Front pocket on a 380 × 520 grid: a narrow top part and a wider tab towards the bottom */
const FRONT =
  'M40 0H290Q330 0 330 40V318Q330 338 344 348L364 362Q380 372 380 396V480Q380 520 340 520H40Q0 520 0 480V40Q0 0 40 0Z';
const LINES = [52, 86, 68, 80, 60];
/* A mask (unlike clip-path: url()) also cuts the frosted blur to the pocket shape, and scales with the box */
const MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 380 520' preserveAspectRatio='none'><path d='${FRONT}'/></svg>`,
)}") 0 0 / 100% 100% no-repeat`;

export function SideFolder({
  className,
  label = 'Glass folder on its side, opening on scroll to reveal diplomas',
  diplomas = DEFAULT_DIPLOMAS,
  caption,
}: SideFolderProps) {
  const id = 'ui-sf' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(wrapperRef, { once: true, amount: 0.45 });
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const visibleDiplomas = diplomas.slice(0, 3);
  const sliderDiplomas = diplomas.filter((d) => Boolean(d.image));
  const isModalOpen = selectedIndex !== null && sliderDiplomas.length > 0;
  const activeDiploma = isModalOpen ? sliderDiplomas[selectedIndex] : null;

  const handlePrevDiploma = () => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + sliderDiplomas.length) % sliderDiplomas.length
    );
  };

  const handleNextDiploma = () => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + 1) % sliderDiplomas.length
    );
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (sliderDiplomas.length > 1) {
        if (e.key === 'ArrowLeft') handlePrevDiploma();
        if (e.key === 'ArrowRight') handleNextDiploma();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModalOpen, sliderDiplomas.length]);

  return (
    <>
      <div
        ref={wrapperRef}
        className={['flex flex-col items-start', className].filter(Boolean).join(' ')}
      >
        <div
          className={`ui-sf ${isInView ? 'is-open' : ''}`}
          role="img"
          aria-label={label}
        >
          {/* React 19 hoists this into <head> once, no matter how many instances render */}
          <style href="ui-side-folder-diplomas" precedence="default">
            {css}
          </style>

          <div className="ui-sf-icon">
            {/* Back of the folder */}
            <svg className="ui-sf-layer ui-sf-back" viewBox="0 0 440 520" aria-hidden="true">
              <defs>
                <filter id={`${id}-hl`} x="-10%" y="-10%" width="120%" height="120%">
                  <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="blur" />
                  <feOffset in="blur" dy="3" result="offset" />
                  <feComposite
                    in="blur"
                    in2="offset"
                    operator="arithmetic"
                    k2="1"
                    k3="-1"
                    result="diff"
                  />
                  <feFlood floodColor="#fff" floodOpacity="0.46" />
                  <feComposite in2="diff" operator="in" result="light" />
                  <feComposite in="light" in2="SourceAlpha" operator="in" />
                </filter>
              </defs>
              <rect x="0" y="18" width="440" height="486" rx="36" fill="#ff6900" />
              <rect x="0" y="18" width="440" height="486" rx="36" fill="#000" filter={`url(#${id}-hl)`} />
            </svg>

            {/* Diplomas – tucked inside initially, fanning out smoothly on scroll into view */}
            <div className="ui-sf-docs">
              {visibleDiplomas.map((item, idx) => {
                const slotClass =
                  visibleDiplomas.length === 2
                    ? idx === 0
                      ? 'ui-sf-doc--top'
                      : 'ui-sf-doc--bottom'
                    : idx === 0
                    ? 'ui-sf-doc--top'
                    : idx === 1
                    ? 'ui-sf-doc--bottom'
                    : 'ui-sf-doc--middle';

                const sliderIdx = sliderDiplomas.findIndex((d) => d.id === item.id);
                const clickable = sliderIdx !== -1;
                const CardTag = clickable ? 'button' : 'div';

                return (
                  <CardTag
                    key={item.id}
                    type={clickable ? 'button' : undefined}
                    onClick={clickable ? () => setSelectedIndex(sliderIdx) : undefined}
                    aria-label={clickable ? `Open ${item.title}` : undefined}
                    className={`ui-sf-doc ${slotClass} ${clickable ? 'cursor-pointer' : 'pointer-events-none'}`}
                  >
                    <div className="ui-sf-doc-placeholder">
                      <div className="ui-sf-doc-frame">
                        <div className="ui-sf-doc-head">
                          <span className="ui-sf-doc-seal">
                            <Award className="w-[55%] h-[55%]" strokeWidth={1.75} />
                          </span>
                          {item.year && <span className="ui-sf-doc-year">{item.year}</span>}
                        </div>
                        <div className="ui-sf-doc-lines" aria-hidden="true">
                          {LINES.map((w, lineIdx) => (
                            <span
                              key={lineIdx}
                              className="ui-sf-doc-line"
                              style={{ width: `${w}%` }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardTag>
                );
              })}
            </div>

            {/* Frosted front pocket */}
            <div className="ui-sf-front" aria-hidden="true">
              <svg viewBox="0 0 380 520">
                <path d={FRONT} fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="4" />
              </svg>
            </div>
          </div>
        </div>

        {caption && (
          <p className="mt-3 text-[12px] sm:text-[13px] xl:text-[14px] leading-[20px] text-white/25 font-sans font-light">
            {caption}
          </p>
        )}
      </div>

      {/* Lightbox Slider Modal for Original Diplomas (portaled above Navbar stacking context) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isModalOpen && activeDiploma && (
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
              className="relative max-w-[min(774px,calc(59vh*1.414+48px))] w-full rounded-2xl border border-white/[0.12] bg-[#0c0c0e] p-6 shadow-2xl flex flex-col"
            >
              {/* Header bar aligned flush with the diploma card edges */}
              <div className="flex items-start justify-between gap-6 pb-6">
                <div className="min-w-0">
                  <p className="text-base sm:text-lg font-dm-sans font-semibold text-white">
                    {activeDiploma.title}
                  </p>
                  <p className="text-xs sm:text-sm text-white/45 font-light mt-0.5 leading-[20px]">
                    {activeDiploma.subtitle}
                    {activeDiploma.year && (
                      <>
                        {activeDiploma.subtitle ? ' · ' : ''}
                        <span className="whitespace-nowrap">{activeDiploma.year}</span>
                      </>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label="Close diploma preview"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/[0.14] bg-white/[0.04] text-white/75 hover:text-white hover:bg-white/[0.10] hover:border-white/30 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Horizontal Diploma Slider matching exact diploma aspect ratio */}
              <div className="relative w-full aspect-[1803/1275] overflow-hidden rounded-xl bg-[#0c0c0e]">
                <div
                  className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `translate3d(-${selectedIndex * 100}%, 0, 0)` }}
                >
                  {sliderDiplomas.map((diploma) => (
                    <div
                      key={diploma.id}
                      className="w-full h-full shrink-0"
                    >
                      <img
                        src={diploma.image}
                        alt={diploma.title}
                        draggable={false}
                        className="w-full h-full object-cover select-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom-Left Numbered Controls (matching StatsStrip) */}
              {sliderDiplomas.length > 1 && (
                <div className="flex items-center gap-3 pt-6">
                  {sliderDiplomas.map((diploma, idx) => (
                    <button
                      key={diploma.id}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      aria-label={`View slide ${idx + 1}`}
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-sans text-xs font-medium border transition-all duration-300 cursor-pointer ${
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

export default SideFolder;

/* ---------- Styles ---------- */

const css = /* css */ `
.ui-sf {
  --ui-sf-ease: cubic-bezier(0.2, 0.85, 0.25, 1);
  --ui-sf-spring: cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: visible;
  container-type: inline-size;
}

/* Anchored towards the left so diplomas fan out comfortably within the left column */
.ui-sf-icon {
  position: absolute;
  left: 2%;
  top: 50%;
  width: 50.3%;
  aspect-ratio: 440 / 520;
  container-type: inline-size;
  perspective: 260cqw;
  perspective-origin: 40% 50%;
  transform: translate(0, -50%);
  transition: transform 0.65s var(--ui-sf-ease);
}
.ui-sf-icon:hover {
  transform: translate(0, -50%) scale(1.025);
}

.ui-sf-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.ui-sf-back {
  z-index: 1;
  filter:
    drop-shadow(0 5.4cqw 8cqw rgba(255, 105, 0, 0.26))
    drop-shadow(0 1.8cqw 3.2cqw rgba(255, 105, 0, 0.16))
    drop-shadow(0 0.45cqw 1cqw rgba(0, 0, 0, 0.42));
}

/* Diplomas stack container */
.ui-sf-docs {
  position: absolute;
  inset: 0;
  z-index: 2;
}

.ui-sf-doc {
  position: absolute;
  left: 16%;
  top: 10%;
  width: 72%;
  height: 78%;
  border-radius: 10cqw;
  padding: 0;
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: linear-gradient(180deg, #ffffff 0%, #f6efe9 100%);
  box-shadow: 0 2.5cqw 4cqw rgba(42, 14, 0, 0.28);
  transform-origin: 20% 70%;
  overflow: hidden;
  transition:
    transform 0.95s var(--ui-sf-spring),
    box-shadow 0.45s var(--ui-sf-ease);
}

/* Order inside folder */
.ui-sf-doc--top    { z-index: 1; transform: translate3d(-4%, -2%, 0) rotate(-1deg); }
.ui-sf-doc--bottom { z-index: 2; transform: translate3d(-6%, 2%, 0) rotate(0.5deg); }
.ui-sf-doc--middle { z-index: 3; transform: translate3d(-5%, 0%, 0) rotate(-2deg); }

/* Fan out nicely when scrolled into view */
.ui-sf.is-open .ui-sf-doc--top {
  transition-delay: 0.22s;
  transform: translate3d(52%, -18%, 0) rotate(11deg);
}
.ui-sf.is-open .ui-sf-doc--middle {
  transition-delay: 0.34s;
  transform: translate3d(68%, -1%, 0) rotate(2deg);
}
.ui-sf.is-open .ui-sf-doc--bottom {
  transition-delay: 0.46s;
  transform: translate3d(50%, 16%, 0) rotate(-6deg);
}

/* Extra gentle lift on hover */
.ui-sf.is-open .ui-sf-icon:hover .ui-sf-doc--top {
  transition-delay: 0s;
  transform: translate3d(60%, -22%, 0) rotate(13deg);
}
.ui-sf.is-open .ui-sf-icon:hover .ui-sf-doc--middle {
  transition-delay: 0s;
  transform: translate3d(78%, -1%, 0) rotate(3deg);
}
.ui-sf.is-open .ui-sf-icon:hover .ui-sf-doc--bottom {
  transition-delay: 0s;
  transform: translate3d(58%, 20%, 0) rotate(-8deg);
}

/* Highlight individual diploma slightly when hovered directly */
.ui-sf.is-open .ui-sf-doc.cursor-pointer:hover {
  z-index: 4;
  box-shadow: 0 4cqw 7cqw rgba(42, 14, 0, 0.38);
}

/* Minimal placeholder interior matching diploma card proportions */
.ui-sf-doc-placeholder {
  width: 100%;
  height: 100%;
  padding: 9%;
  display: flex;
  background: linear-gradient(180deg, #ffffff 0%, #f7efe8 100%);
}

.ui-sf-doc-frame {
  width: 100%;
  height: 100%;
  border: 1px solid rgba(36, 20, 10, 0.14);
  border-radius: 5cqw;
  padding: 12%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.ui-sf-doc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4cqw;
}

.ui-sf-doc-seal {
  width: 16cqw;
  height: 16cqw;
  border-radius: 9999px;
  background: rgba(255, 105, 0, 0.14);
  color: #e65c00;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ui-sf-doc-year {
  font-size: 4.8cqw;
  line-height: 1;
  letter-spacing: 0.04em;
  color: rgba(36, 20, 10, 0.48);
  font-weight: 500;
  white-space: nowrap;
}

.ui-sf-doc-lines {
  display: flex;
  flex-direction: column;
  gap: 5.5cqw;
}

.ui-sf-doc-line {
  display: block;
  height: 4.5cqw;
  border-radius: 9999px;
  background: rgba(36, 20, 10, 0.12);
}

/* Pocket: hinged on its left edge, swings forward when revealed on scroll */
.ui-sf-front {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 5;
  width: 86.3636%;
  height: 100%;
  pointer-events: none;
  -webkit-mask: ${MASK};
  mask: ${MASK};
  background:
    linear-gradient(180deg, rgba(64, 20, 0, 0) 76%, rgba(64, 20, 0, 0.30) 100%),
    linear-gradient(160deg, rgba(255, 152, 74, 0.48) 0%, rgba(255, 105, 0, 0.46) 100%);
  -webkit-backdrop-filter: blur(4.5cqw) saturate(1.1);
  backdrop-filter: blur(4.5cqw) saturate(1.1);
  transform-origin: 0 50%;
  transition: transform 0.85s var(--ui-sf-spring) 0.12s;
}
.ui-sf-front svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.ui-sf.is-open .ui-sf-front {
  transform: translateZ(3cqw) rotateY(-14deg);
}
.ui-sf.is-open .ui-sf-icon:hover .ui-sf-front {
  transition-delay: 0s;
  transform: translateZ(3.8cqw) rotateY(-18deg);
}

@media (prefers-reduced-motion: reduce) {
  .ui-sf-icon,
  .ui-sf-doc,
  .ui-sf-front {
    transition: none;
  }
}
`;

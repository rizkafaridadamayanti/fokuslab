import { useState } from 'react';
import { Compass } from 'lucide-react';
import dioramaCoverImg from '../assets/images/diorama_cover_hub_1796353804298.jpg';
import dioramaKecohImg from '../assets/images/diorama_world_kecoh_1796353804824.jpg';
import dioramaLogikaImg from '../assets/images/diorama_world_logika_1796353804832.jpg';
import dioramaMataImg from '../assets/images/diorama_world_mata_1796353803426.jpg';
import dioramaMemoriImg from '../assets/images/diorama_world_memori_1796353805104.jpg';

export type DioramaVariant = 'cover' | 'mata' | 'kecoh' | 'memori' | 'logika';

interface DioramaArtProps {
  variant: DioramaVariant;
  featured?: boolean;
  compactLandscape?: boolean;
  sizeClass?: string;
  className?: string;
}

const DIORAMA_ASSETS: Record<
  DioramaVariant,
  {
    src: string;
    alt: string;
    fallbackBg: string;
    label: string;
    ambientTopClass: string;
    ambientBottomClass: string;
  }
> = {
  cover: {
    src: dioramaCoverImg,
    alt: 'Diorama pulau melayang FokusLab dengan taman langit biru dan paviliun bermain',
    fallbackBg: 'from-[#E6F3FF] via-[#EFF6FF] to-[#D6EBFF]',
    label: 'Pulau Utama FokusLab',
    ambientTopClass: 'bg-white/75 dark:bg-white/15',
    ambientBottomClass: 'bg-[#A5D8FF]/50 dark:bg-[#2B7BF6]/25',
  },
  mata: {
    src: dioramaMataImg,
    alt: 'Diorama Pulau Mata Kilat dengan menara observasi biru pastel',
    fallbackBg: 'from-[#E9F1FE] via-[#F2F6FF] to-[#DCE8FD]',
    label: 'Pulau Mata Kilat',
    ambientTopClass: 'bg-white/75 dark:bg-white/15',
    ambientBottomClass: 'bg-[#B6CEFD]/45 dark:bg-[#2B7BF6]/25',
  },
  kecoh: {
    src: dioramaKecohImg,
    alt: 'Diorama Arena Anti Kecoh di langit biru cerah',
    fallbackBg: 'from-[#E8F6FE] via-[#F2FAFF] to-[#D2EEFC]',
    label: 'Arena Anti Kecoh',
    ambientTopClass: 'bg-white/75 dark:bg-white/15',
    ambientBottomClass: 'bg-[#A8DFFA]/45 dark:bg-[#0284C7]/25',
  },
  memori: {
    src: dioramaMemoriImg,
    alt: 'Diorama Taman Memori Pola bernuansa lavender dengan jalan batu bercahaya',
    fallbackBg: 'from-[#F1EEFD] via-[#F8F6FF] to-[#E5DFFC]',
    label: 'Taman Memori Pola',
    ambientTopClass: 'bg-white/75 dark:bg-white/15',
    ambientBottomClass: 'bg-[#C9C1FA]/45 dark:bg-[#6F68CE]/25',
  },
  logika: {
    src: dioramaLogikaImg,
    alt: 'Diorama Studio Kata dan Nada dengan panggung musik mint pastel',
    fallbackBg: 'from-[#EAF6F1] via-[#F4FBF8] to-[#D8EFE5]',
    label: 'Studio Kata & Nada',
    ambientTopClass: 'bg-white/75 dark:bg-white/15',
    ambientBottomClass: 'bg-[#AEE3CF]/45 dark:bg-[#48967D]/25',
  },
};

export function DioramaArt({
  variant,
  featured = false,
  compactLandscape = false,
  sizeClass,
  className = '',
}: DioramaArtProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const asset = DIORAMA_ASSETS[variant];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 7,
      ry: nx * 8,
      px: nx * 12,
      py: ny * 10,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, px: 0, py: 0 });
  };

  const isTilted = tilt.rx !== 0 || tilt.ry !== 0;

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full overflow-hidden rounded-2xl border-2 border-white/90 dark:border-slate-700/70 bg-gradient-to-br ${asset.fallbackBg} dark:from-slate-800/70 dark:to-slate-900/70 shadow-sm mx-auto ${
        sizeClass
          ? sizeClass
          : featured
            ? 'aspect-[4/3] max-w-[660px]'
            : compactLandscape
              ? 'aspect-[4/3] max-w-[104px] rounded-xl'
              : 'aspect-[4/3] max-w-[88px] @xl:max-w-[150px] @4xl:max-w-[380px]'
      } ${className}`}
      style={{ perspective: '1100px' }}
    >
      {/* Animated ambient drifting cloud puffs in outer depth */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-3 left-6 w-20 h-7 rounded-full blur-[1px] diorama-cloud-a ${asset.ambientTopClass}`}
        style={{ transform: `translate3d(${tilt.px * -0.5}px, ${tilt.py * -0.5}px, 0)` }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-4 right-6 w-24 h-8 rounded-full blur-[2px] diorama-cloud-b ${asset.ambientBottomClass}`}
        style={{ transform: `translate3d(${tilt.px * 0.6}px, ${tilt.py * 0.6}px, 0)` }}
      />

      {/* Interactive 3D Tilting + Breathing Diorama Stage */}
      <div
        className={`w-full h-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          !isTilted ? 'diorama-breathe' : ''
        }`}
        style={{
          transform: isTilted
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.03)`
            : undefined,
        }}
      >
        {!imgFailed ? (
          <img
            src={asset.src}
            alt={asset.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover select-none"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-slate-600 dark:text-slate-300">
            <Compass className="w-10 h-10 opacity-70" />
            <span className="font-display text-base font-bold">{asset.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}

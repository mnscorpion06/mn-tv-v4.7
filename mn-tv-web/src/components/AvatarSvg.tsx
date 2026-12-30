import React, { useId } from 'react';

interface AvatarSvgProps {
  avatarId: string;
  className?: string;
}

const SKIN = {
  light: '#FBD3B6',
  fair: '#F5C4A1',
  peach: '#F2B893',
  tan: '#D99B6E',
  brown: '#9C6140',
  deep: '#5C3725',
} as const;

/**
 * Renders crisp, resolution-independent vector artwork for all 56 MN TV profile avatars
 * across all 7 categories (Animals, Mascots, Hipster Hats, Hipster Casual, Line-Art,
 * Minimalist Portraits, and Minimalist Characters).
 */
export const AvatarSvg: React.FC<AvatarSvgProps> = ({ avatarId, className = 'w-full h-full' }) => {
  const clipId = useId();
  const renderIllustration = () => {
    switch (avatarId) {
      // ============================================================
      // ROW 1: ANIMALS (FLAT VECTOR)
      // ============================================================
      case 'animal-bram':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#EC4899" />
            <path d="M22 95 C24 77 36 71 50 71 C64 71 76 77 78 95 Z" fill="#1E293B" />
            <path d="M41 72 L50 86 L59 72 Z" fill="#FFFFFF" />
            <path d="M47.5 76 L52.5 76 L51.5 87 L48.5 87 Z" fill="#F43F5E" />
            <circle cx="30" cy="31" r="10.5" fill="#8D5524" />
            <circle cx="70" cy="31" r="10.5" fill="#8D5524" />
            <circle cx="30" cy="31" r="5.5" fill="#C68642" />
            <circle cx="70" cy="31" r="5.5" fill="#C68642" />
            <circle cx="50" cy="50" r="24" fill="#8D5524" />
            <ellipse cx="50" cy="57" rx="11.5" ry="9" fill="#E6B88A" />
            <circle cx="41" cy="46" r="2.8" fill="#1E1B18" />
            <circle cx="59" cy="46" r="2.8" fill="#1E1B18" />
            <ellipse cx="50" cy="54" rx="4.5" ry="3.2" fill="#2A1A10" />
            <path d="M46 60 Q50 63.5 54 60" stroke="#2A1A10" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'animal-clover':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#7C3AED" />
            <path d="M22 95 C24 78 36 72 50 72 C64 72 76 78 78 95 Z" fill="#1E293B" />
            <path d="M42 73 L50 84 L58 73 Z" fill="#FFFFFF" />
            <path d="M31 24 Q26 16 33 17 Q37 21 36 27 Z" fill="#FDE68A" />
            <path d="M69 24 Q74 16 67 17 Q63 21 64 27 Z" fill="#FDE68A" />
            <ellipse cx="25" cy="39" rx="9" ry="5" transform="rotate(-20 25 39)" fill="#1F2937" />
            <ellipse cx="75" cy="39" rx="9" ry="5" transform="rotate(20 75 39)" fill="#1F2937" />
            <rect x="28" y="27" width="44" height="44" rx="20" fill="#FFFFFF" />
            <path d="M29 36 C38 33 43 41 37 49 C33 53 28 50 28 45 Z" fill="#1F2937" />
            <path d="M62 28 C70 30 72 39 67 44 C61 46 58 37 62 28 Z" fill="#1F2937" />
            <circle cx="41" cy="45" r="2.7" fill="#111827" />
            <circle cx="59" cy="45" r="2.7" fill="#111827" />
            <ellipse cx="50" cy="59" rx="15" ry="10.5" fill="#F9A8D4" />
            <circle cx="44" cy="58" r="2.1" fill="#831843" />
            <circle cx="56" cy="58" r="2.1" fill="#831843" />
          </>
        );

      case 'animal-pip':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#38BDF8" />
            <path d="M22 95 C25 78 36 72 50 72 C64 72 75 78 78 95 Z" fill="#0F766E" />
            <path d="M41 72 L50 82 L59 72 Z" fill="#FFFFFF" />
            <path d="M26 30 Q20 18 35 23 L38 36 Z" fill="#F472B6" />
            <path d="M74 30 Q80 18 65 23 L62 36 Z" fill="#F472B6" />
            <circle cx="50" cy="50" r="24" fill="#FBCFE8" />
            <circle cx="40.5" cy="45" r="2.8" fill="#1F2937" />
            <circle cx="59.5" cy="45" r="2.8" fill="#1F2937" />
            <ellipse cx="50" cy="55.5" rx="11.5" ry="8" fill="#F472B6" />
            <ellipse cx="46" cy="55.5" rx="2" ry="3" fill="#9D174D" />
            <ellipse cx="54" cy="55.5" rx="2" ry="3" fill="#9D174D" />
            <path d="M45 66 Q50 69 55 66" stroke="#BE185D" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'animal-otto':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#0D9488" />
            <path d="M24 95 C26 78 36 72 50 72 C64 72 74 78 76 95 Z" fill="#1E293B" />
            <path d="M43 74 L50 80 L57 74 L57 82 L50 78 L43 82 Z" fill="#F59E0B" />
            <path d="M28 24 L39 32 L30 42 Z" fill="#78350F" />
            <path d="M72 24 L61 32 L70 42 Z" fill="#78350F" />
            <ellipse cx="50" cy="51" rx="23" ry="24" fill="#92400E" />
            <circle cx="40" cy="47" r="10.5" fill="#FEF3C7" />
            <circle cx="60" cy="47" r="10.5" fill="#FEF3C7" />
            <circle cx="40" cy="47" r="4.8" fill="#1F2937" />
            <circle cx="60" cy="47" r="4.8" fill="#1F2937" />
            <circle cx="41.5" cy="45.5" r="1.5" fill="#FFFFFF" />
            <circle cx="61.5" cy="45.5" r="1.5" fill="#FFFFFF" />
            <polygon points="50,51 45,59 55,59" fill="#F59E0B" />
          </>
        );

      case 'animal-milo':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#84CC16" />
            <path d="M24 95 C26 79 36 73 50 73 C64 73 74 79 76 95 Z" fill="#1E293B" />
            <circle cx="50" cy="49" r="30" fill="#92400E" />
            <circle cx="32" cy="30" r="7.5" fill="#D97706" />
            <circle cx="68" cy="30" r="7.5" fill="#D97706" />
            <circle cx="50" cy="50" r="20.5" fill="#F59E0B" />
            <ellipse cx="50" cy="57" rx="10" ry="7.5" fill="#FDE68A" />
            <circle cx="42" cy="46" r="2.6" fill="#1C1917" />
            <circle cx="58" cy="46" r="2.6" fill="#1C1917" />
            <polygon points="50,52 46,56 54,56" fill="#78350F" />
            <path d="M46 60 Q50 63 54 60" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'animal-miso':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#A3E635" />
            <path d="M24 95 C26 78 36 73 50 73 C64 73 74 78 76 95 Z" fill="#334155" />
            <polygon points="27,44 30,20 45,32" fill="#374151" />
            <polygon points="73,44 70,20 55,32" fill="#374151" />
            <polygon points="31,40 32.5,26 42,34" fill="#F9A8D4" />
            <polygon points="69,40 67.5,26 58,34" fill="#F9A8D4" />
            <ellipse cx="50" cy="52" rx="23" ry="21" fill="#374151" />
            <path d="M36 56 Q50 50 64 56 Q62 72 50 72 Q38 72 36 56 Z" fill="#F8FAFC" />
            <circle cx="41" cy="47" r="3" fill="#FDE047" />
            <circle cx="59" cy="47" r="3" fill="#FDE047" />
            <circle cx="41" cy="47" r="1.5" fill="#111827" />
            <circle cx="59" cy="47" r="1.5" fill="#111827" />
            <polygon points="50,53 47,56.5 53,56.5" fill="#F472B6" />
            <path d="M25 54 L36 55 M25 59 L36 58 M75 54 L64 55 M75 59 L64 58" stroke="#E5E7EB" strokeWidth="1.6" strokeLinecap="round" />
          </>
        );

      case 'animal-elio':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#FACC15" />
            <path d="M24 95 C26 79 36 73 50 73 C64 73 74 79 76 95 Z" fill="#334155" />
            <ellipse cx="22" cy="48" rx="14" ry="18" fill="#64748B" />
            <ellipse cx="78" cy="48" rx="14" ry="18" fill="#64748B" />
            <ellipse cx="23" cy="49" rx="8.5" ry="12" fill="#CBD5E1" />
            <ellipse cx="77" cy="49" rx="8.5" ry="12" fill="#CBD5E1" />
            <circle cx="50" cy="49" r="22" fill="#94A3B8" />
            <circle cx="41" cy="45" r="2.7" fill="#0F172A" />
            <circle cx="59" cy="45" r="2.7" fill="#0F172A" />
            <path d="M44 53 Q44 71 54 73 Q58 73 58 69 Q54 68 54 53 Z" fill="#64748B" />
            <path d="M36 59 Q38 66 43 64" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M64 59 Q62 66 57 64" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </>
        );

      case 'animal-finn':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#34D399" />
            <path d="M23 95 C25 78 36 72 50 72 C64 72 75 78 77 95 Z" fill="#DC2626" />
            <polygon points="27,45 27,19 44,32" fill="#EA580C" />
            <polygon points="73,45 73,19 56,32" fill="#EA580C" />
            <polygon points="29,39 30,24 41,33" fill="#FFF7ED" />
            <polygon points="71,39 70,24 59,33" fill="#FFF7ED" />
            <path d="M26 50 C26 33 74 33 74 50 C74 63 59 73 50 73 C41 73 26 63 26 50 Z" fill="#EA580C" />
            <path d="M26 52 C35 50 42 56 50 73 C37 71 27 62 26 52 Z" fill="#FFFFFF" />
            <path d="M74 52 C65 50 58 56 50 73 C63 71 73 62 74 52 Z" fill="#FFFFFF" />
            <circle cx="40.5" cy="48" r="2.7" fill="#1C1917" />
            <circle cx="59.5" cy="48" r="2.7" fill="#1C1917" />
            <circle cx="50" cy="60" r="3.6" fill="#1C1917" />
          </>
        );

      // ============================================================
      // ROW 2: ANIMALS (CLOTHED MASCOTS)
      // ============================================================
      case 'mascot-max':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#3B223B" />
            <path d="M18 96 C22 76 35 70 50 70 C65 70 78 76 82 96 Z" fill="#F59E0B" />
            <path d="M38 71 L50 85 L62 71 Z" fill="#FFFFFF" />
            <circle cx="25" cy="47" r="8.5" fill="#7C4A2D" />
            <circle cx="75" cy="47" r="8.5" fill="#7C4A2D" />
            <circle cx="25" cy="47" r="4.5" fill="#F3C6A5" />
            <circle cx="75" cy="47" r="4.5" fill="#F3C6A5" />
            <circle cx="50" cy="47" r="22.5" fill="#6D3F26" />
            <path d="M33 45 C33 36 45 36 50 42 C55 36 67 36 67 45 C67 59 60 68 50 68 C40 68 33 59 33 45 Z" fill="#F3C6A5" />
            <rect x="33" y="42" width="14" height="10" rx="3" fill="none" stroke="#1E1B18" strokeWidth="2.6" />
            <rect x="53" y="42" width="14" height="10" rx="3" fill="none" stroke="#1E1B18" strokeWidth="2.6" />
            <line x1="47" y1="47" x2="53" y2="47" stroke="#1E1B18" strokeWidth="2.4" />
            <circle cx="40" cy="47" r="2.2" fill="#1E1B18" />
            <circle cx="60" cy="47" r="2.2" fill="#1E1B18" />
            <path d="M44 59 Q50 63 56 59" stroke="#6D3F26" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'mascot-bruno':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#D97706" />
            <path d="M18 96 C22 76 35 70 50 70 C65 70 78 76 82 96 Z" fill="#0F766E" />
            <path d="M40 70 L50 82 L60 70 Z" fill="#FFFFFF" />
            <circle cx="30" cy="30" r="9.5" fill="#78350F" />
            <circle cx="70" cy="30" r="9.5" fill="#78350F" />
            <circle cx="50" cy="49" r="23" fill="#78350F" />
            <ellipse cx="50" cy="56" rx="11.5" ry="9" fill="#D6A57A" />
            <circle cx="41" cy="45" r="2.6" fill="#1C1917" />
            <circle cx="59" cy="45" r="2.6" fill="#1C1917" />
            <ellipse cx="50" cy="53" rx="4.2" ry="3" fill="#1C1917" />
            <path d="M46 59 Q50 62 54 59" stroke="#1C1917" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'mascot-leo':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#65A30D" />
            <path d="M20 96 C23 76 35 70 50 70 C65 70 77 76 80 96 Z" fill="#FFFFFF" />
            <path d="M47 73 L53 73 L52 92 L48 92 Z" fill="#16A34A" />
            <circle cx="50" cy="48" r="28" fill="#C2410C" />
            <circle cx="50" cy="49" r="19" fill="#F59E0B" />
            <ellipse cx="50" cy="56" rx="9" ry="7" fill="#FEF3C7" />
            <circle cx="42" cy="45" r="2.5" fill="#1C1917" />
            <circle cx="58" cy="45" r="2.5" fill="#1C1917" />
            <polygon points="50,51 46.5,55 53.5,55" fill="#7C2D12" />
          </>
        );

      case 'mascot-rajah':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#0F766E" />
            <path d="M18 96 C22 76 35 70 50 70 C65 70 78 76 82 96 Z" fill="#1E293B" />
            <path d="M42 71 L50 84 L58 71 Z" fill="#FFFFFF" />
            <circle cx="31" cy="31" r="8.5" fill="#EA580C" />
            <circle cx="69" cy="31" r="8.5" fill="#EA580C" />
            <circle cx="50" cy="49" r="22.5" fill="#F97316" />
            <path d="M44 27 L47 36 L50 27 L53 36 L56 27" stroke="#1E1B18" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M28 48 L36 49 M29 54 L36 53 M72 48 L64 49 M71 54 L64 53" stroke="#1E1B18" strokeWidth="2.6" strokeLinecap="round" />
            <ellipse cx="50" cy="58" rx="11" ry="8" fill="#FFF7ED" />
            <circle cx="41.5" cy="46" r="2.6" fill="#1E1B18" />
            <circle cx="58.5" cy="46" r="2.6" fill="#1E1B18" />
            <polygon points="50,53 46.5,57 53.5,57" fill="#1E1B18" />
          </>
        );

      case 'mascot-spots':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#EA580C" />
            <path d="M20 96 C23 77 35 71 50 71 C65 71 77 77 80 96 Z" fill="#451A03" />
            <circle cx="31" cy="31" r="8" fill="#F59E0B" />
            <circle cx="69" cy="31" r="8" fill="#F59E0B" />
            <circle cx="50" cy="49" r="22" fill="#FBBF24" />
            <circle cx="38" cy="36" r="2.2" fill="#78350F" />
            <circle cx="50" cy="33" r="2.2" fill="#78350F" />
            <circle cx="62" cy="36" r="2.2" fill="#78350F" />
            <circle cx="33" cy="52" r="2" fill="#78350F" />
            <circle cx="67" cy="52" r="2" fill="#78350F" />
            <ellipse cx="50" cy="57" rx="9.5" ry="7.5" fill="#FEF3C7" />
            <circle cx="42" cy="46" r="2.5" fill="#1C1917" />
            <circle cx="58" cy="46" r="2.5" fill="#1C1917" />
            <polygon points="50,52.5 46.5,56 53.5,56" fill="#78350F" />
          </>
        );

      case 'mascot-hoot':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#22C55E" />
            <path d="M20 96 C23 77 35 71 50 71 C65 71 77 77 80 96 Z" fill="#334155" />
            <ellipse cx="50" cy="50" rx="23" ry="24" fill="#92400E" />
            <circle cx="40" cy="46" r="10" fill="#FEF08A" />
            <circle cx="60" cy="46" r="10" fill="#FEF08A" />
            <circle cx="40" cy="46" r="4.5" fill="#0F172A" />
            <circle cx="60" cy="46" r="4.5" fill="#0F172A" />
            <polygon points="50,51 45,60 55,60" fill="#F59E0B" />
          </>
        );

      case 'mascot-king':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#16A34A" />
            <path d="M20 96 C23 76 35 71 50 71 C65 71 77 76 80 96 Z" fill="#F8FAFC" />
            <circle cx="50" cy="48" r="29" fill="#451A03" />
            <circle cx="50" cy="49" r="19" fill="#D97706" />
            <ellipse cx="50" cy="56" rx="9.5" ry="7.5" fill="#FDE68A" />
            <circle cx="42" cy="45" r="2.6" fill="#1C1917" />
            <circle cx="58" cy="45" r="2.6" fill="#1C1917" />
            <polygon points="50,51.5 46,55.5 54,55.5" fill="#451A03" />
          </>
        );

      case 'mascot-buddy':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#3B82F6" />
            <path d="M22 96 C25 78 36 72 50 72 C64 72 75 78 78 96 Z" fill="#F59E0B" />
            <rect x="33" y="69" width="34" height="6" rx="3" fill="#EF4444" />
            <circle cx="50" cy="76.5" r="3.8" fill="#FACC15" />
            <ellipse cx="26" cy="52" rx="9" ry="16" transform="rotate(14 26 52)" fill="#78350F" />
            <ellipse cx="74" cy="52" rx="9" ry="16" transform="rotate(-14 74 52)" fill="#78350F" />
            <circle cx="50" cy="48" r="21.5" fill="#D99B66" />
            <ellipse cx="50" cy="55" rx="10" ry="8" fill="#FEF3C7" />
            <circle cx="42" cy="44" r="2.6" fill="#1C1917" />
            <circle cx="58" cy="44" r="2.6" fill="#1C1917" />
            <ellipse cx="50" cy="52.5" rx="4.2" ry="3" fill="#1C1917" />
            <path d="M47 59 Q50 63 53 59" stroke="#EF4444" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </>
        );

      // ============================================================
      // ROW 3: MODERN HIPSTER (HATS)
      // ============================================================
      case 'hats-chloe':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#FB7185" />
            <path d="M22 96 C25 77 36 72 50 72 C64 72 75 77 78 96 Z" fill="#1E293B" />
            <path d="M28 48 C28 24 72 24 72 48 L70 70 L30 70 Z" fill="#FACC15" />
            <circle cx="50" cy="50" r="19" fill={SKIN.light} />
            <path d="M28 38 C32 23 68 23 72 38 Z" fill="#EAB308" />
            <rect x="26" y="34" width="48" height="6" rx="3" fill="#CA8A04" />
            <circle cx="42" cy="50" r="6.5" fill="#1E293B" />
            <circle cx="58" cy="50" r="6.5" fill="#1E293B" />
            <line x1="48.5" y1="50" x2="51.5" y2="50" stroke="#1E293B" strokeWidth="2" />
            <path d="M45 61 Q50 64.5 55 61" stroke="#BE123C" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'hats-hugo':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#F59E0B" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <circle cx="50" cy="52" r="19" fill={SKIN.fair} />
            <path d="M32 52 C32 69 41 74 50 74 C59 74 68 69 68 52 C64 60 56 62 50 62 C44 62 36 60 32 52 Z" fill="#1E293B" />
            <circle cx="43" cy="49" r="2.4" fill="#111827" />
            <circle cx="57" cy="49" r="2.4" fill="#111827" />
            <path d="M46 64 Q50 66 54 64" stroke="#F8FAFC" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M31 37 L35 20 L65 20 L69 37 Z" fill="#1E293B" />
            <ellipse cx="50" cy="38" rx="31" ry="5.5" fill="#0F172A" />
            <rect x="33" y="32" width="34" height="4" fill="#B45309" />
          </>
        );

      case 'hats-felix':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#14B8A6" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <path d="M42 72 L50 84 L58 72 Z" fill="#FFFFFF" />
            <circle cx="50" cy="52" r="19" fill={SKIN.fair} />
            <path d="M33 54 C33 68 41 73 50 73 C59 73 67 68 67 54 C63 60 56 61 50 61 C44 61 37 60 33 54 Z" fill="#27272A" />
            <circle cx="43" cy="49" r="2.3" fill="#111827" />
            <circle cx="57" cy="49" r="2.3" fill="#111827" />
            <path d="M46 64 Q50 66 54 64" stroke="#FFFFFF" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M32 37 L36 21 L64 21 L68 37 Z" fill="#334155" />
            <ellipse cx="50" cy="38" rx="29" ry="4.5" fill="#1E293B" />
            <rect x="34" y="32" width="32" height="3.5" fill="#F8FAFC" opacity="0.85" />
          </>
        );

      case 'hats-gavin':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#F97316" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E3A5F" />
            <path d="M42 72 L50 83 L58 72 Z" fill="#FFFFFF" />
            <circle cx="50" cy="52" r="19" fill={SKIN.peach} />
            <path d="M33 54 C34 69 42 74 50 74 C58 74 66 69 67 54 C62 61 56 62 50 62 C44 62 38 61 33 54 Z" fill="#3F2718" />
            <circle cx="43" cy="49" r="2.3" fill="#1E1B18" />
            <circle cx="57" cy="49" r="2.3" fill="#1E1B18" />
            <path d="M32 37 L36 21 L64 21 L68 37 Z" fill="#1E293B" />
            <ellipse cx="50" cy="38" rx="30" ry="4.8" fill="#0F172A" />
            <rect x="34" y="32" width="32" height="3.5" fill="#38BDF8" />
          </>
        );

      case 'hats-nora':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#8B5CF6" />
            <path d="M22 96 C25 77 36 72 50 72 C64 72 75 77 78 96 Z" fill="#1E293B" />
            <path d="M28 45 L72 45 L70 72 L30 72 Z" fill="#1E1B4B" />
            <circle cx="50" cy="52" r="18" fill={SKIN.light} />
            <circle cx="43" cy="51" r="2.3" fill="#1E1B4B" />
            <circle cx="57" cy="51" r="2.3" fill="#1E1B4B" />
            <path d="M45 61 Q50 65 55 61" stroke="#E11D48" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <ellipse cx="50" cy="38" rx="33" ry="6.5" fill="#312E81" />
            <path d="M32 37 C34 21 66 21 68 37 Z" fill="#1E1B4B" />
            <rect x="34" y="32" width="32" height="4" fill="#FACC15" />
          </>
        );

      case 'hats-jasper':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#3B82F6" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <path d="M27 50 C27 25 73 25 73 50" stroke="#0F172A" strokeWidth="5" fill="none" />
            <rect x="23" y="44" width="8" height="16" rx="4" fill="#E2E8F0" />
            <rect x="69" y="44" width="8" height="16" rx="4" fill="#E2E8F0" />
            <circle cx="50" cy="52" r="19" fill={SKIN.peach} />
            <path d="M32 42 C32 28 68 28 68 42 Z" fill="#334155" />
            <rect x="31" y="37" width="38" height="5" rx="2.5" fill="#0F172A" />
            <path d="M33 56 C34 69 42 74 50 74 C58 74 66 69 67 56 C62 62 56 63 50 63 C44 63 38 62 33 56 Z" fill="#451A03" />
            <circle cx="43" cy="50" r="2.3" fill="#111827" />
            <circle cx="57" cy="50" r="2.3" fill="#111827" />
          </>
        );

      case 'hats-maya':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#34D399" />
            <path d="M22 96 C25 77 36 72 50 72 C64 72 75 77 78 96 Z" fill="#1E293B" />
            <path d="M29 44 L71 44 L69 72 L31 72 Z" fill="#27272A" />
            <circle cx="50" cy="53" r="18" fill={SKIN.light} />
            <path d="M31 41 C31 22 69 22 69 41 Z" fill="#EF4444" />
            <rect x="29" y="37" width="42" height="7" rx="3.5" fill="#DC2626" />
            <circle cx="50" cy="21" r="5" fill="#EF4444" />
            <circle cx="42" cy="53" r="5.5" fill="none" stroke="#1E293B" strokeWidth="2.2" />
            <circle cx="58" cy="53" r="5.5" fill="none" stroke="#1E293B" strokeWidth="2.2" />
            <line x1="47.5" y1="53" x2="52.5" y2="53" stroke="#1E293B" strokeWidth="2" />
            <circle cx="42" cy="53" r="1.9" fill="#1E293B" />
            <circle cx="58" cy="53" r="1.9" fill="#1E293B" />
            <path d="M46 63 Q50 66 54 63" stroke="#E11D48" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'hats-oscar':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#65A30D" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#78350F" />
            <circle cx="50" cy="52" r="19" fill={SKIN.fair} />
            <path d="M31 40 C32 23 68 23 69 40 Z" fill="#166534" />
            <rect x="29" y="36" width="42" height="7" rx="3.5" fill="#14532D" />
            <path d="M32 54 C33 70 41 76 50 76 C59 76 67 70 68 54 C62 61 56 62 50 62 C44 62 38 61 32 54 Z" fill="#78350F" />
            <circle cx="42.5" cy="50" r="5.2" fill="none" stroke="#1E1B18" strokeWidth="2.2" />
            <circle cx="57.5" cy="50" r="5.2" fill="none" stroke="#1E1B18" strokeWidth="2.2" />
            <line x1="47.7" y1="50" x2="52.3" y2="50" stroke="#1E1B18" strokeWidth="2" />
            <circle cx="42.5" cy="50" r="1.9" fill="#1E1B18" />
            <circle cx="57.5" cy="50" r="1.9" fill="#1E1B18" />
          </>
        );

      // ============================================================
      // ROW 4: MODERN HIPSTER (CASUAL)
      // ============================================================
      case 'casual-jared':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#EAB308" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <circle cx="50" cy="50" r="19.5" fill={SKIN.fair} />
            <path d="M30 44 C29 24 55 18 69 30 C72 34 71 42 69 46 C64 36 53 33 35 37 Z" fill="#27272A" />
            <path d="M31 53 C32 69 41 75 50 75 C59 75 68 69 69 53 C63 60 56 61 50 61 C44 61 37 60 31 53 Z" fill="#27272A" />
            <circle cx="42.5" cy="48" r="2.3" fill="#18181B" />
            <circle cx="57.5" cy="48" r="2.3" fill="#18181B" />
            <path d="M46 64 Q50 66.5 54 64" stroke="#FFFFFF" strokeWidth="1.9" fill="none" strokeLinecap="round" />
          </>
        );

      case 'casual-oliver':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#3B82F6" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <circle cx="36" cy="31" r="11" fill="#1F2937" />
            <circle cx="50" cy="27" r="12" fill="#1F2937" />
            <circle cx="64" cy="31" r="11" fill="#1F2937" />
            <circle cx="31" cy="42" r="9" fill="#1F2937" />
            <circle cx="69" cy="42" r="9" fill="#1F2937" />
            <circle cx="50" cy="51" r="18.5" fill={SKIN.tan} />
            <path d="M32 54 C33 68 41 74 50 74 C59 74 67 68 68 54 C62 61 56 62 50 62 C44 62 38 61 32 54 Z" fill="#1F2937" />
            <circle cx="43" cy="49" r="2.3" fill="#111827" />
            <circle cx="57" cy="49" r="2.3" fill="#111827" />
            <path d="M46 64 Q50 66.5 54 64" stroke="#FFFFFF" strokeWidth="1.9" fill="none" strokeLinecap="round" />
          </>
        );

      case 'casual-vince':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#F87171" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <path d="M42 72 L50 84 L58 72 Z" fill="#FFFFFF" />
            <circle cx="50" cy="50" r="19" fill={SKIN.fair} />
            <path d="M30 44 C30 24 68 22 70 43 C64 34 45 32 32 39 Z" fill="#1E293B" />
            <rect x="33" y="44" width="14.5" height="9.5" rx="3.5" fill="#0F172A" />
            <rect x="52.5" y="44" width="14.5" height="9.5" rx="3.5" fill="#0F172A" />
            <line x1="47.5" y1="48" x2="52.5" y2="48" stroke="#0F172A" strokeWidth="2.5" />
            <path d="M42 60 Q50 56 58 60" stroke="#1E293B" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        );

      case 'casual-alex':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#8B5CF6" />
            <path d="M21 96 C24 77 36 72 50 72 C64 72 76 77 79 96 Z" fill="#E2E8F0" />
            <circle cx="50" cy="51" r="19" fill={SKIN.light} />
            <path d="M30 42 C29 22 60 18 71 31 C68 37 56 35 33 41 Z" fill="#FACC15" />
            <rect x="34" y="45" width="14" height="9" rx="3" fill="#1E293B" />
            <rect x="52" y="45" width="14" height="9" rx="3" fill="#1E293B" />
            <line x1="48" y1="49" x2="52" y2="49" stroke="#1E293B" strokeWidth="2.2" />
            <path d="M45 61 Q50 64.5 55 61" stroke="#B45309" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'casual-simon':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#22C55E" />
            <path d="M21 96 C24 77 36 72 50 72 C64 72 76 77 79 96 Z" fill="#FFFFFF" />
            <path d="M27 52 C26 24 74 24 73 52 C73 63 67 68 64 68 L36 68 C33 68 27 63 27 52 Z" fill="#78350F" />
            <circle cx="50" cy="50" r="18.5" fill={SKIN.fair} />
            <path d="M33 54 C34 68 42 73 50 73 C58 73 66 68 67 54 C62 60 56 61 50 61 C44 61 38 60 33 54 Z" fill="#78350F" />
            <circle cx="43" cy="48" r="2.3" fill="#1C1917" />
            <circle cx="57" cy="48" r="2.3" fill="#1C1917" />
          </>
        );

      case 'casual-leo':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#06B6D4" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <circle cx="50" cy="51" r="19" fill={SKIN.fair} />
            <path d="M31 44 L34 26 L44 31 L54 23 L62 30 L69 27 L69 44 C62 36 39 36 31 44 Z" fill="#1E293B" />
            <path d="M34 57 C36 68 43 72 50 72 C57 72 64 68 66 57 C61 62 55 63 50 63 C45 63 39 62 34 57 Z" fill="#334155" />
            <circle cx="43" cy="49" r="2.3" fill="#0F172A" />
            <circle cx="57" cy="49" r="2.3" fill="#0F172A" />
          </>
        );

      case 'casual-elena':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#A855F7" />
            <path d="M21 96 C25 77 36 72 50 72 C64 72 75 77 79 96 Z" fill="#FB7185" />
            <path d="M27 52 C27 23 73 23 73 52 L71 72 L29 72 Z" fill="#3F2718" />
            <circle cx="50" cy="51" r="18" fill={SKIN.light} />
            <path d="M33 42 C40 31 60 31 67 42 C60 36 40 36 33 42 Z" fill="#3F2718" />
            <circle cx="42.5" cy="51" r="5.3" fill="none" stroke="#1E293B" strokeWidth="2.1" />
            <circle cx="57.5" cy="51" r="5.3" fill="none" stroke="#1E293B" strokeWidth="2.1" />
            <line x1="47.8" y1="51" x2="52.2" y2="51" stroke="#1E293B" strokeWidth="1.9" />
            <circle cx="42.5" cy="51" r="1.9" fill="#1E293B" />
            <circle cx="57.5" cy="51" r="1.9" fill="#1E293B" />
            <path d="M46 61 Q50 64.5 54 61" stroke="#E11D48" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'casual-ray':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#F59E0B" />
            <path d="M20 96 C24 77 36 72 50 72 C64 72 76 77 80 96 Z" fill="#1E293B" />
            <path d="M27 42 L25 65 M32 34 L29 66 M37 29 L36 60 M63 29 L64 60 M68 34 L71 66 M73 42 L75 65" stroke="#1C1917" strokeWidth="6" strokeLinecap="round" />
            <circle cx="50" cy="36" r="16" fill="#1C1917" />
            <circle cx="50" cy="51" r="18.5" fill={SKIN.brown} />
            <circle cx="43" cy="49" r="2.3" fill="#111827" />
            <circle cx="57" cy="49" r="2.3" fill="#111827" />
            <path d="M43 59 Q50 56 57 59" stroke="#1C1917" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M46 63 Q50 66 54 63" stroke="#FFFFFF" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </>
        );

      // ============================================================
      // ROW 5: LINEAR LINE-ART
      // ============================================================
      case 'line-sarah':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#0F766E" />
            <path d="M24 96 C27 77 37 72 50 72 C63 72 73 77 76 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M30 47 C30 24 70 24 70 47 L71 71 L29 71 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M35 46 C35 33 65 33 65 46 C65 59 58 67 50 67 C42 67 35 59 35 46 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="43.5" cy="48" r="2" fill="#0F172A" />
            <circle cx="56.5" cy="48" r="2" fill="#0F172A" />
            <path d="M46 58 Q50 61 54 58" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'line-leo':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#6D28D9" />
            <path d="M23 96 C26 77 37 72 50 72 C63 72 74 77 77 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="50" cy="49" r="18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M32 45 C31 27 65 22 69 40 C61 35 43 35 32 45 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="43.5" cy="49" r="2" fill="#0F172A" />
            <circle cx="56.5" cy="49" r="2" fill="#0F172A" />
            <path d="M46 58 Q50 61 54 58" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'line-maya':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#E11D48" />
            <path d="M24 96 C27 78 37 73 50 73 C63 73 73 78 76 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M27 52 C26 24 74 24 73 52 C75 63 71 73 66 77 L34 77 C29 73 25 63 27 52 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <ellipse cx="50" cy="50" rx="15" ry="18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="44" cy="49" r="2" fill="#0F172A" />
            <circle cx="56" cy="49" r="2" fill="#0F172A" />
            <path d="M46 59 Q50 62 54 59" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'line-arthur':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#1E293B" />
            <path d="M22 96 C26 77 37 72 50 72 C63 72 74 77 78 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="50" cy="49" r="18.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M32 42 C32 25 68 25 68 42 C60 35 40 35 32 42 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M33 53 C34 67 42 72 50 72 C58 72 66 67 67 53 C61 59 55 60 50 60 C45 60 39 59 33 53 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="43.5" cy="48" r="2" fill="#0F172A" />
            <circle cx="56.5" cy="48" r="2" fill="#0F172A" />
            <path d="M45 63 Q50 65.5 55 63" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'line-zoe':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#D97706" />
            <path d="M24 96 C27 78 37 72 50 72 C63 72 73 78 76 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <g fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2">
              <circle cx="33" cy="36" r="10" />
              <circle cx="50" cy="29" r="11" />
              <circle cx="67" cy="36" r="10" />
              <circle cx="29" cy="51" r="9.5" />
              <circle cx="71" cy="51" r="9.5" />
            </g>
            <circle cx="50" cy="51" r="16.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="44" cy="50" r="2" fill="#0F172A" />
            <circle cx="56" cy="50" r="2" fill="#0F172A" />
            <path d="M46 59 Q50 62.5 54 59" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'line-sam':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#047857" />
            <path d="M23 96 C26 77 37 72 50 72 C63 72 74 77 77 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="50" cy="50" r="18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M31 45 L34 29 L43 34 L50 26 L58 34 L66 29 L69 45 C61 38 39 38 31 45 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="43.5" cy="50" r="2" fill="#0F172A" />
            <circle cx="56.5" cy="50" r="2" fill="#0F172A" />
            <path d="M46 59 Q50 62 54 59" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'line-emma':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#BE123C" />
            <path d="M24 96 C27 78 37 72 50 72 C63 72 73 78 76 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M29 49 C29 25 71 25 71 49 L69 65 L31 65 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="50" cy="51" r="15.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M35 42 L65 42" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="44" cy="51" r="2" fill="#0F172A" />
            <circle cx="56" cy="51" r="2" fill="#0F172A" />
            <path d="M46 59.5 Q50 62.5 54 59.5" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'line-david':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#1D4ED8" />
            <path d="M22 96 C26 77 37 72 50 72 C63 72 74 77 78 96 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="50" cy="51" r="18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M32 40 C33 23 67 23 68 40 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <rect x="30" y="36" width="40" height="6" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <circle cx="43" cy="51" r="5" fill="none" stroke="#0F172A" strokeWidth="2.2" />
            <circle cx="57" cy="51" r="5" fill="none" stroke="#0F172A" strokeWidth="2.2" />
            <line x1="48" y1="51" x2="52" y2="51" stroke="#0F172A" strokeWidth="2" />
            <path d="M42 61 Q50 67 58 61" stroke="#0F172A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        );

      // ============================================================
      // ROW 6: MINIMALIST PORTRAITS
      // ============================================================
      case 'portrait-malik':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#FACC15" />
            <rect x="31" y="27" width="38" height="16" rx="5" fill="#1E293B" />
            <rect x="32" y="38" width="36" height="36" rx="14" fill={SKIN.deep} />
            <circle cx="43" cy="53" r="2.6" fill="#0F172A" />
            <circle cx="57" cy="53" r="2.6" fill="#0F172A" />
            <path d="M45 63 Q50 66 55 63" stroke="#E2E8F0" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'portrait-liam':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#06B6D4" />
            <circle cx="50" cy="53" r="20" fill={SKIN.light} />
            <path d="M31 44 C32 25 68 25 69 44 Z" fill="#EA580C" />
            <rect x="29" y="40" width="42" height="7" rx="3.5" fill="#C2410C" />
            <path d="M31 55 C32 72 41 78 50 78 C59 78 68 72 69 55 C62 63 56 64 50 64 C44 64 38 63 31 55 Z" fill="#EA580C" />
            <circle cx="43" cy="53" r="2.5" fill="#1E293B" />
            <circle cx="57" cy="53" r="2.5" fill="#1E293B" />
            <path d="M46 66 Q50 69 54 66" stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'portrait-arthur':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#FB7185" />
            <rect x="31" y="35" width="38" height="40" rx="17" fill={SKIN.fair} />
            <path d="M29 44 C29 27 71 27 71 44 C64 38 36 38 29 44 Z" fill="#F1F5F9" />
            <circle cx="43" cy="52" r="2.5" fill="#1E293B" />
            <circle cx="57" cy="52" r="2.5" fill="#1E293B" />
            <path d="M40 62 Q50 57 60 62 Q55 66 50 64 Q45 66 40 62 Z" fill="#F1F5F9" />
          </>
        );

      case 'portrait-andre':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#EF4444" />
            <circle cx="50" cy="40" r="20" fill="#1E1B18" />
            <circle cx="50" cy="54" r="19" fill={SKIN.deep} />
            <circle cx="43" cy="52" r="2.6" fill="#0F172A" />
            <circle cx="57" cy="52" r="2.6" fill="#0F172A" />
            <path d="M44 62 Q50 67 56 62" stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        );

      case 'portrait-noah':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#3B82F6" />
            <circle cx="50" cy="53" r="20" fill={SKIN.light} />
            <path d="M30 47 C30 28 70 28 70 47 C62 39 41 39 30 47 Z" fill="#1E293B" />
            <circle cx="43" cy="53" r="2.6" fill="#0F172A" />
            <circle cx="57" cy="53" r="2.6" fill="#0F172A" />
            <path d="M44 63 Q50 68 56 63" stroke="#9A3412" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        );

      case 'portrait-owen':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#7C3AED" />
            <circle cx="29" cy="53" r="5" fill={SKIN.light} />
            <circle cx="71" cy="53" r="5" fill={SKIN.light} />
            <ellipse cx="50" cy="52" rx="20" ry="23" fill={SKIN.light} />
            <circle cx="43" cy="51" r="2.5" fill="#1E293B" />
            <circle cx="57" cy="51" r="2.5" fill="#1E293B" />
            <path d="M41 62 Q50 58 59 62" stroke="#D97706" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <path d="M46 68 Q50 71 54 68" stroke="#D97706" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        );

      case 'portrait-tariq':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#06B6D4" />
            <circle cx="50" cy="53" r="19.5" fill={SKIN.tan} />
            <path d="M31 44 C32 27 68 27 69 44 Z" fill="#334155" />
            <path d="M32 56 C34 71 42 76 50 76 C58 76 66 71 68 56 C62 63 56 64 50 64 C44 64 38 63 32 56 Z" fill="#1E293B" />
            <circle cx="43" cy="52" r="2.5" fill="#0F172A" />
            <circle cx="57" cy="52" r="2.5" fill="#0F172A" />
          </>
        );

      case 'portrait-lucas':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#FACC15" />
            <circle cx="50" cy="52" r="20" fill={SKIN.light} />
            <path d="M29 47 C29 27 71 27 71 47 C62 38 38 38 29 47 Z" fill="#EA580C" />
            <path d="M31 55 C33 70 42 76 50 76 C58 76 67 70 69 55 C62 62 56 63 50 63 C44 63 38 62 31 55 Z" fill="#EA580C" />
            <circle cx="43" cy="52" r="2.5" fill="#1E293B" />
            <circle cx="57" cy="52" r="2.5" fill="#1E293B" />
            <path d="M46 65 Q50 68 54 65" stroke="#FFFFFF" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );

      // ============================================================
      // ROW 7: MINIMALIST CHARACTERS
      // ============================================================
      case 'char-chloe':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#F97316" />
            <circle cx="33" cy="40" r="11" fill="#FDE047" />
            <circle cx="50" cy="33" r="12" fill="#FDE047" />
            <circle cx="67" cy="40" r="11" fill="#FDE047" />
            <circle cx="30" cy="55" r="10" fill="#FDE047" />
            <circle cx="70" cy="55" r="10" fill="#FDE047" />
            <circle cx="50" cy="54" r="18" fill={SKIN.light} />
            <circle cx="43.5" cy="53" r="2.5" fill="#1E293B" />
            <circle cx="56.5" cy="53" r="2.5" fill="#1E293B" />
            <path d="M44 62 Q50 67 56 62" stroke="#EA580C" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        );

      case 'char-ruby':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#7C3AED" />
            <circle cx="50" cy="24" r="9.5" fill="#DC2626" />
            <circle cx="50" cy="53" r="19.5" fill={SKIN.light} />
            <path d="M31 48 C32 30 68 30 69 48 C62 39 38 39 31 48 Z" fill="#DC2626" />
            <circle cx="43" cy="53" r="2.5" fill="#1E293B" />
            <circle cx="57" cy="53" r="2.5" fill="#1E293B" />
            <path d="M45 63 Q50 67 55 63" stroke="#E11D48" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'char-sofia':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#FB7185" />
            <path d="M27 56 C27 28 73 28 73 56 C73 68 65 75 50 75 C35 75 27 68 27 56 Z" fill="#1E293B" />
            <circle cx="50" cy="54" r="17.5" fill={SKIN.brown} />
            <circle cx="43.5" cy="53" r="2.5" fill="#0F172A" />
            <circle cx="56.5" cy="53" r="2.5" fill="#0F172A" />
            <path d="M45 62 Q50 66 55 62" stroke="#FFFFFF" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'char-zara':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#EA580C" />
            <path d="M25 56 C25 25 75 25 75 56 L73 84 L27 84 Z" fill="#FCA5A5" />
            <ellipse cx="50" cy="54" rx="16.5" ry="18.5" fill={SKIN.tan} />
            <circle cx="44" cy="52" r="2.4" fill="#1E293B" />
            <circle cx="56" cy="52" r="2.4" fill="#1E293B" />
            <path d="M45 62 Q50 65.5 55 62" stroke="#9A3412" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );

      case 'char-spot':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#06B6D4" />
            <ellipse cx="26" cy="51" rx="9" ry="16" transform="rotate(15 26 51)" fill="#EA580C" />
            <ellipse cx="74" cy="51" rx="9" ry="16" transform="rotate(-15 74 51)" fill="#EA580C" />
            <circle cx="50" cy="52" r="21" fill="#FFFFFF" />
            <circle cx="39" cy="45" r="8" fill="#F97316" />
            <circle cx="41" cy="47" r="2.8" fill="#1E293B" />
            <circle cx="59" cy="47" r="2.8" fill="#1E293B" />
            <ellipse cx="50" cy="57" rx="5" ry="3.5" fill="#1E293B" />
            <path d="M46 63 Q50 67 54 63" stroke="#EF4444" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </>
        );

      case 'char-mittens':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#38BDF8" />
            <polygon points="28,48 30,24 46,35" fill="#F97316" />
            <polygon points="72,48 70,24 54,35" fill="#F97316" />
            <circle cx="50" cy="54" r="21" fill="#FB923C" />
            <path d="M44 34 L46 42 M50 33 L50 42 M56 34 L54 42" stroke="#C2410C" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="42" cy="52" r="2.8" fill="#1E293B" />
            <circle cx="58" cy="52" r="2.8" fill="#1E293B" />
            <polygon points="50,57 46.5,61 53.5,61" fill="#F43F5E" />
            <path d="M25 58 L36 58 M25 63 L36 61 M75 58 L64 58 M75 63 L64 61" stroke="#FFF7ED" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );

      case 'char-bot':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#0891B2" />
            <line x1="50" y1="21" x2="50" y2="33" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="50" cy="19" r="4.5" fill="#FACC15" />
            <rect x="24" y="45" width="6" height="16" rx="3" fill="#EA580C" />
            <rect x="70" y="45" width="6" height="16" rx="3" fill="#EA580C" />
            <rect x="29" y="33" width="42" height="39" rx="11" fill="#FACC15" />
            <circle cx="41" cy="49" r="5" fill="#FFFFFF" />
            <circle cx="59" cy="49" r="5" fill="#FFFFFF" />
            <circle cx="41" cy="49" r="2.5" fill="#0F172A" />
            <circle cx="59" cy="49" r="2.5" fill="#0F172A" />
            <rect x="38" y="60" width="24" height="5" rx="2.5" fill="#0F172A" />
          </>
        );

      case 'char-jack':
        return (
          <>
            <circle cx="50" cy="50" r="50" fill="#6366F1" />
            <circle cx="50" cy="54" r="20" fill={SKIN.light} />
            <path d="M28 44 C30 27 70 27 72 44 Z" fill="#1E293B" />
            <line x1="31" y1="45" x2="69" y2="54" stroke="#0F172A" strokeWidth="3" />
            <circle cx="58" cy="52" r="6" fill="#0F172A" />
            <circle cx="41" cy="52" r="2.6" fill="#0F172A" />
            <path d="M44 63 Q51 67 57 62" stroke="#9A3412" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        );

      default:
        return null;
    }
  };

  const content = renderIllustration();
  if (!content) return null;

  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="geometricPrecision"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{content}</g>
    </svg>
  );
};

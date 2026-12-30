export type AvatarCategory =
  | 'Animals (Flat Vector)'
  | 'Animals (Clothed Mascots)'
  | 'Modern Hipster (Hats)'
  | 'Modern Hipster (Casual)'
  | 'Linear Line-Art'
  | 'Minimalist Portraits'
  | 'Minimalist Characters';

export interface ProfileAvatarOption {
  id: string;
  name: string;
  category: AvatarCategory;
  shortCategory: string;
  cx: number;
  cy: number;
  cropSize: number;
}

export const AVATAR_SPRITE_URL = '/assets/aistudio/image_bc7f4a3a.png';
export const AVATAR_SPRITE_WIDTH = 567;
export const AVATAR_SPRITE_HEIGHT = 717;

const COL_CX = [46.0, 112.3, 178.8, 245.3, 311.6, 378.2, 444.6, 511.0] as const;

interface RowSpec {
  category: AvatarCategory;
  shortCategory: string;
  prefix: string;
  cy: number;
  cropSize: number;
  names: readonly [string, string, string, string, string, string, string, string];
}

const ROW_SPECS: readonly RowSpec[] = [
  {
    category: 'Animals (Flat Vector)',
    shortCategory: 'Animals',
    prefix: 'animal',
    cy: 66.5,
    cropSize: 41.5,
    names: ['Bram', 'Clover', 'Pip', 'Otto', 'Milo', 'Miso', 'Elio', 'Finn'],
  },
  {
    category: 'Animals (Clothed Mascots)',
    shortCategory: 'Mascots',
    prefix: 'mascot',
    cy: 170.0,
    cropSize: 43.0,
    names: ['Max', 'Bruno', 'Leo', 'Rajah', 'Spots', 'Hoot', 'King', 'Buddy'],
  },
  {
    category: 'Modern Hipster (Hats)',
    shortCategory: 'Hats',
    prefix: 'hats',
    cy: 273.0,
    cropSize: 43.0,
    names: ['Chloe', 'Hugo', 'Felix', 'Gavin', 'Nora', 'Jasper', 'Maya', 'Oscar'],
  },
  {
    category: 'Modern Hipster (Casual)',
    shortCategory: 'Casual',
    prefix: 'casual',
    cy: 376.0,
    cropSize: 43.0,
    names: ['Jared', 'Oliver', 'Vince', 'Alex', 'Simon', 'Leo', 'Elena', 'Ray'],
  },
  {
    category: 'Linear Line-Art',
    shortCategory: 'Line-Art',
    prefix: 'line',
    cy: 477.0,
    cropSize: 42.0,
    names: ['Sarah', 'Leo', 'Maya', 'Arthur', 'Zoe', 'Sam', 'Emma', 'David'],
  },
  {
    category: 'Minimalist Portraits',
    shortCategory: 'Portraits',
    prefix: 'portrait',
    cy: 572.5,
    cropSize: 43.5,
    names: ['Malik', 'Liam', 'Arthur', 'Andre', 'Noah', 'Owen', 'Tariq', 'Lucas'],
  },
  {
    category: 'Minimalist Characters',
    shortCategory: 'Characters',
    prefix: 'char',
    cy: 672.5,
    cropSize: 43.5,
    names: ['Chloe', 'Ruby', 'Sofia', 'Zara', 'Spot', 'Mittens', 'Bot', 'Jack'],
  },
];

export const AVATAR_CATEGORIES: readonly { id: AvatarCategory; shortLabel: string }[] =
  ROW_SPECS.map((r) => ({ id: r.category, shortLabel: r.shortCategory }));

export const PROFILE_AVATARS: ProfileAvatarOption[] = ROW_SPECS.flatMap((row) =>
  row.names.map((name, colIndex) => ({
    id: `${row.prefix}-${name.toLowerCase()}`,
    name,
    category: row.category,
    shortCategory: row.shortCategory,
    cx: COL_CX[colIndex],
    cy: row.cy,
    cropSize: row.cropSize,
  }))
);

const AVATAR_MAP = new Map(PROFILE_AVATARS.map((a) => [a.id, a]));

export const DEFAULT_AVATAR_ID = 'hats-felix';

export function getAvatarById(avatarId?: string | null): ProfileAvatarOption | undefined {
  if (!avatarId) return undefined;
  return AVATAR_MAP.get(avatarId);
}

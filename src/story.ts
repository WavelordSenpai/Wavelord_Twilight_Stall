// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai

export const STORY = {
  title: 'WAVELORD: THE MIDNIGHT MARKET',
  subtitle:
    'A market that only appears at midnight. One empty stall. One recipe. You bring it back to life.',
  coverText:
    'In a town, there is a market that only appears at midnight. One stall is empty. Bring it back to life.',
  voiceNote:
    'My stall is yours now. The recipe is inside. If you bring it back to life, the whole market comes back.',
  recipePrompt: 'The secret is in the circle. Grow it to the right size.',
  recipeSecret: 'Secret: A pinch of kindness + a song while you cook.',
  recipeSolved: 'Math became cooking. You solved it.',
  endingA: {
    id: 'open' as const,
    code: 'Ending A',
    title: 'OPEN THE STALL',
    text: 'You cook. People come. Music plays. The market lives.',
    musicMood: 'Happy' as const,
    musicLabel: 'Joyful bustling melody',
  },
  endingB: {
    id: 'share' as const,
    code: 'Ending B',
    title: 'GIVE THE RECIPE AWAY',
    text: 'You share it. Everyone cooks. The market lives in every home.',
    musicMood: 'Tender' as const,
    musicLabel: 'Warm tender arpeggio',
  },
  credits:
    'Inspired by 12 open-source tools from @syntaix.ai Instagram carousel - AI Film Director. Tools: Wan 2.2, Manim, Blender MCP, Three.js, ComfyUI, FFmpeg, MoviePy, LosslessCut, WhisperX, Fish Speech, Chatterbox, AudioCraft. Slide 3/15 unknown - we say 12 of 13 confirmed, we do NOT guess it. This project is inspired, not a copy. Real tools need PC / Python / GPU. This studio is a FREE IN-BROWSER version of the IDEA.',
  privacyNote:
    'Nothing leaves your device. No upload. No account. No tracking. Your voice, your stall, your film stay on your phone. This is WAVELORD TECH.',
  shareText:
    'I built a midnight market film on my phone, free, no login - WAVELORD: THE MIDNIGHT MARKET by Viresh Singh / Wavelord',
  footer:
    "Built with appreciation, respect, and a desire to create with what's available now. - Viresh Singh / Wavelord",
  howItWorks: '1. Press START. 2. Build your stall. 3. Pick ending. Export.',
};

export const MENU_DISHES = ['Roti', 'Bake', 'Soup', 'Sweet Bread', 'Juice'] as const;
export type MenuDish = (typeof MENU_DISHES)[number];

export const RANDOM_STALL_NAMES = [
  'Golden Bowl',
  'Lantern Hearth',
  'Midnight Kettle',
  'Warm Ember',
  'Amber Ladle',
  'Quiet Table',
];

export const RANDOM_WISHES = [
  'May everyone find a warm meal tonight.',
  'Keep the lanterns glowing for late travelers.',
  'Good songs make every pot taste better.',
  'Share the bread, share the story.',
];

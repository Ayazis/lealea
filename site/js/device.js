// What kind of device are we playing on?

export const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

// the word for "use your hands" in texts: you click a mouse, but tap a screen
export const TAP_WORD = IS_TOUCH ? 'tik' : 'klik';

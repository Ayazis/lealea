// What is there before the world is: your saved game and the loading screen.
import { createLoading } from './loading.js';
import { createSaveGame } from './savegame.js';

export const overlay = document.getElementById('overlay');
export const saveGame = createSaveGame();
export const loading = createLoading(document.getElementById('loading'), overlay);

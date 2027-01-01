// Starts everything. First the small things you can use right away (your name,
// your saved games), and then the big one: the world itself, see main.js.
import { setupNameField } from './name.js';
import { createRestartButton } from './restart-button.js';
import { createLibrary } from './saves/library.js';
import { createSavesMenu } from './saves/menu.js';
import { loading, overlay, saveGame } from './session.js';

const library = createLibrary();
setupNameField(document.getElementById('name'), overlay.querySelector('.hello'), () => overlay.click());
createSavesMenu(document.getElementById('saves'), { button: document.getElementById('saves-button'), library, saveGame });
if (saveGame.exists) createRestartButton(document.getElementById('restart'), { library, saveGame });

try {
  await loading.show(0.03, '📦 De koffers uitpakken...');
  await import('./main.js');
} catch (error) {
  loading.failed();
  throw error;
}

import { createApp } from './app.js';
import { config } from './config.js';

createApp().listen(config.port, () => {
  console.log(`API du salon prête sur http://localhost:${config.port}`);
});

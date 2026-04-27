/**
 * App entry point — registers all Azure Function endpoints
 */

import { app } from '@azure/functions';

// Import function handlers (self-registering)
import './functions/analyze.js';
import './functions/library.js';
import './functions/libraryItem.js';
import './functions/compare.js';
import './functions/health.js';

app.setup({});

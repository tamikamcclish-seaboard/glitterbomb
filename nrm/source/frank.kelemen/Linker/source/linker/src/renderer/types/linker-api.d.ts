import type { LinkerAPI } from '../../shared/types';

declare global {
  interface Window {
    linkerAPI: LinkerAPI;
  }
}

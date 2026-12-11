/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API when it is not served from the same origin (e.g. a deployed backend). */
  readonly VITE_API_URL?: string;
}

/// <reference types="vite/client" />

// vue-tsc resolves single-file components itself, but plain TypeScript language
// servers cannot resolve `.vue` modules without a wildcard declaration.
declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent
  export default component
}

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string
  readonly VITE_PROXY_URL?: string
  readonly VITE_USER_URL?: string
  readonly VITE_DEV_USER?: string
  readonly VITE_CLINIC_TIME_ZONE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

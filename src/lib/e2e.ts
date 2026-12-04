/**
 * Dev panel + "DEV: ring again now" are shown in dev builds, and in E2E simulator builds
 * made with EXPO_PUBLIC_E2E=1 (Maestro CI, .github/workflows/ios-sim-e2e.yml). Store builds have neither.
 */
export const SHOW_DEV = __DEV__ || process.env.EXPO_PUBLIC_E2E === '1';

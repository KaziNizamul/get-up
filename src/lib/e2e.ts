/**
 * Dev panel + "DEV: ring again now" are shown in dev builds, and in E2E simulator builds
 * made with EXPO_PUBLIC_E2E=1 (Maestro CI, .github/workflows/ios-sim-e2e.yml).
 * In production builds SHOW_DEV is false, so those controls never render. They are gated off,
 * not removed: the DevTools component code is still in the bundle.
 */
export const SHOW_DEV = __DEV__ || process.env.EXPO_PUBLIC_E2E === '1';

/**
 * True only in E2E simulator builds (EXPO_PUBLIC_E2E=1). Used to expose test-only accessibility data
 * (the dismiss button's comeback line) that VoiceOver users should not hear in dev or store builds.
 */
export const IS_E2E = process.env.EXPO_PUBLIC_E2E === '1';

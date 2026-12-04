import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** iOS Reduce Motion: AccessibilityInfo.isReduceMotionEnabled() + reduceMotionChanged listener (NOTES.md). */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduce(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

/** Native driver where it exists (not on web). */
export const ND = process.env.EXPO_OS !== 'web';

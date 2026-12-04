import { Redirect } from 'expo-router';

import { useAlarms } from '@/lib/store';

export default function Index() {
  const { onboarded, alarms } = useAlarms();
  return <Redirect href={onboarded && alarms.some((a) => a.configured) ? '/home' : '/onboarding'} />;
}

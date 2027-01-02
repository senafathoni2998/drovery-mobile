import { profileApi } from '@/features/profile/services/profileApi';
import { useLoaded } from '@/hooks/useLoaded';

/** How much this customer ordered. `data` is undefined while it is not known, which is not zero. */
export const useUserStats = () => useLoaded(() => profileApi.getStats());

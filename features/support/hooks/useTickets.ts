import { ticketsApi } from '@/features/support/services/ticketsApi';
import { useLoaded } from '@/hooks/useLoaded';

/** The support tickets of this customer. `data` is undefined while they are not known. */
export const useTickets = () => useLoaded(() => ticketsApi.getTickets());

import { LaunchView } from '@/components/ui/LaunchView';

/**
 * Entry route. Renders nothing but the launch view: AuthGate in `app/_layout.tsx`
 * decides where to send you as soon as auth state is hydrated — tabs if you have a
 * session, login if you don't.
 *
 * This used to be `export { default } from './login'`, which made the sign-in form
 * the unconditional landing screen and discarded a valid session on every cold start.
 */
export default function Index() {
  return <LaunchView />;
}

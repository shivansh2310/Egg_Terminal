import { Markets } from '@/components/Markets';
import { Heading } from '@/components/ui';
export default function Watchlist() {
  return (
    <>
      <Heading title="Watchlist" subtitle="Starred NECC markets saved on this device · ₹ per 100 eggs" />
      <Markets saved />
    </>
  );
}

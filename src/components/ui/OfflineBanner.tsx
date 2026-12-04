import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-600 text-white px-4 py-2 text-sm font-medium flex items-center justify-center gap-2"
    >
      <WifiOff aria-hidden="true" className="w-4 h-4 shrink-0" />
      <span>
        You are currently offline. Cached screens remain readable, but server-dependent submissions and status updates require an internet connection.
      </span>
    </div>
  );
}

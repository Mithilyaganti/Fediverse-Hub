import { useState } from 'react';
import { Link2, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { ServerSelector } from '@/components/ServerSelector';
import { apiClient } from '@/lib/api';
import type { MastodonInstanceInfo } from '@/types/mastodon';

interface MastodonConnectFormProps {
  connectedInstances: string[];
  onConnected?: () => void;
}

export const MastodonConnectForm = ({ connectedInstances, onConnected }: MastodonConnectFormProps) => {
  const [instanceUrl, setInstanceUrl] = useState('');
  const [checking, setChecking] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const [instanceInfo, setInstanceInfo] = useState<MastodonInstanceInfo | null>(null);
  const [verifiedUrl, setVerifiedUrl] = useState('');

  const isAlreadyConnected = connectedInstances.some(
    url => url.replace(/^https?:\/\//, '').replace(/\/+$/, '') ===
           instanceUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')
  );

  const handleCheckInstance = async () => {
    if (!instanceUrl.trim()) return;

    setChecking(true);
    setError('');
    setInstanceInfo(null);

    try {
      const result = await apiClient.checkMastodonInstance(instanceUrl.trim());
      setInstanceInfo(result.instanceInfo);
      setVerifiedUrl(result.instanceUrl);
      setInstanceUrl(result.instanceUrl.replace(/^https?:\/\//, ''));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify instance');
    } finally {
      setChecking(false);
    }
  };

  const handleConnect = async () => {
    const urlToConnect = verifiedUrl || instanceUrl.trim();
    if (!urlToConnect) return;

    setConnecting(true);
    setError('');

    try {
      const result = await apiClient.connectMastodon(urlToConnect);
      onConnected?.();
      window.location.href = result.authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start connection');
      setConnecting(false);
    }
  };

  return (
    <div className="space-y-4">
      <ServerSelector
        selectedServer={instanceUrl.replace(/^https?:\/\//, '')}
        onServerSelect={(server) => {
          setInstanceUrl(server);
          setInstanceInfo(null);
          setVerifiedUrl('');
          setError('');
        }}
      />

      <Card className="p-4 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="instanceUrl">Mastodon instance</Label>
          <Input
            id="instanceUrl"
            placeholder="mastodon.social"
            value={instanceUrl}
            onChange={(e) => {
              setInstanceUrl(e.target.value);
              setInstanceInfo(null);
              setVerifiedUrl('');
              setError('');
            }}
            disabled={connecting}
          />
          <p className="text-xs text-muted-foreground">
            Enter your instance domain (e.g. mastodon.social) or pick one above.
          </p>
        </div>

        {error && (
          <div className="flex items-start space-x-2 text-sm text-destructive bg-destructive/10 p-3 rounded-md">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {instanceInfo && (
          <div className="flex items-start space-x-2 text-sm bg-green-500/10 text-green-700 dark:text-green-400 p-3 rounded-md">
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{instanceInfo.title}</p>
              <p className="text-xs opacity-80">Mastodon {instanceInfo.version}</p>
            </div>
          </div>
        )}

        {isAlreadyConnected && (
          <p className="text-sm text-muted-foreground">
            This instance is already connected to your account.
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCheckInstance}
            disabled={!instanceUrl.trim() || checking || connecting}
          >
            {checking ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Checking...
              </>
            ) : (
              'Verify Instance'
            )}
          </Button>

          <Button
            type="button"
            onClick={handleConnect}
            disabled={!instanceUrl.trim() || connecting || isAlreadyConnected}
          >
            {connecting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Redirecting...
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4 mr-2" />
                Connect with Mastodon
              </>
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
};

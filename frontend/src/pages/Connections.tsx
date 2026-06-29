import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Trash2, LogIn, RefreshCw } from 'lucide-react';
import { Header } from '@/components/Header';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { MastodonConnectForm } from '@/components/MastodonConnectForm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import type { MastodonConnection } from '@/types/mastodon';

const Connections = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [connections, setConnections] = useState<MastodonConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadConnections = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiClient.getMastodonConnections();
      setConnections(result.connections);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load connections');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    loadConnections();
  }, [isAuthenticated, loadConnections]);

  const handleDisconnect = async (instanceUrl: string) => {
    setDisconnecting(instanceUrl);
    setError('');
    try {
      await apiClient.disconnectMastodon(instanceUrl);
      await loadConnections();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disconnect');
    } finally {
      setDisconnecting(null);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex justify-center items-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="max-w-2xl mx-auto p-4">
          <Card className="p-8 text-center space-y-4">
            <h1 className="text-2xl font-bold text-foreground">Connected Accounts</h1>
            <p className="text-muted-foreground">Sign in to connect your Mastodon accounts.</p>
            <Button onClick={() => navigate('/login')}>
              <LogIn className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="py-6">
        <div className="max-w-2xl mx-auto space-y-6 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Connected Accounts</h1>
              <p className="text-muted-foreground mt-1">
                Link Mastodon instances to aggregate posts into your FediStream feed.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={loadConnections} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {error && (
            <Card className="p-4 text-sm text-destructive bg-destructive/10 border-destructive/20">
              {error}
            </Card>
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Your connections</h2>
            {loading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : connections.length === 0 ? (
              <Card className="p-6 text-center text-muted-foreground">
                No Mastodon accounts connected yet. Add one below to get started.
              </Card>
            ) : (
              <div className="space-y-3">
                {connections.map((connection) => (
                  <Card key={connection.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <Globe className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {connection.instanceUrl.replace(/^https?:\/\//, '')}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          @{connection.remoteUserId}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Connected {new Date(connection.connectedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={connection.status === 'active' ? 'default' : 'secondary'}>
                        {connection.status}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDisconnect(connection.instanceUrl)}
                        disabled={disconnecting === connection.instanceUrl}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Add Mastodon account</h2>
            <MastodonConnectForm
              connectedInstances={connections.map(c => c.instanceUrl)}
              onConnected={loadConnections}
            />
          </section>
        </div>
      </main>
    </div>
  );
};

export default Connections;

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Home, RefreshCw } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';

const MastodonOAuthSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState('');

  const instance = searchParams.get('instance') || '';
  const username = searchParams.get('username') || '';
  const displayName = searchParams.get('display_name') || username;

  const instanceHost = instance.replace(/^https?:\/\//, '');

  useEffect(() => {
    if (!isAuthenticated) return;

    const autoRefresh = async () => {
      setRefreshing(true);
      try {
        await apiClient.refreshFeed();
        setRefreshMessage('Your feed is being updated with posts from your new connection.');
      } catch {
        setRefreshMessage('Account connected. Visit the feed and click Refresh to load posts.');
      } finally {
        setRefreshing(false);
      }
    };

    autoRefresh();
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="py-6">
        <div className="max-w-lg mx-auto p-4">
          <Card className="p-8 text-center space-y-6">
            <div className="flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">Mastodon connected!</h1>
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">{displayName}</span>
                {' '}(@{username}) on{' '}
                <span className="font-medium text-foreground">{instanceHost}</span>
                {' '}is now linked to FediStream.
              </p>
            </div>

            {refreshing && (
              <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Fetching your timeline...
              </p>
            )}

            {refreshMessage && !refreshing && (
              <p className="text-sm text-muted-foreground">{refreshMessage}</p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={() => navigate('/')}>
                <Home className="h-4 w-4 mr-2" />
                Go to Feed
              </Button>
              <Button variant="outline" onClick={() => navigate('/connections')}>
                Manage Connections
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default MastodonOAuthSuccess;

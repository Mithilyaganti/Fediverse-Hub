import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Activity } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { ProfileButton } from './ProfileButton';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';

export const Header = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [connectionCount, setConnectionCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setConnectionCount(0);
      return;
    }

    apiClient.getFeedSources()
      .then(sources => setConnectionCount(sources.total_connections))
      .catch(() => setConnectionCount(0));
  }, [isAuthenticated]);

  const isConnected = isAuthenticated && connectionCount > 0;

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center space-x-4">
          <ProfileButton />
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Users className="h-8 w-8 text-primary" />
              <Activity className="h-4 w-4 text-accent absolute -top-1 -right-1" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">FediStream</h1>
              <p className="text-xs text-muted-foreground">Federated Social Aggregator</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={() => isAuthenticated && navigate('/connections')}
            className={`flex items-center space-x-2 ${isAuthenticated ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
            disabled={!isAuthenticated}
          >
            <div className="text-sm text-muted-foreground">
              {!isAuthenticated
                ? 'Not signed in'
                : isConnected
                  ? `${connectionCount} account${connectionCount === 1 ? '' : 's'} connected`
                  : 'No accounts connected'}
            </div>
            <div
              className={`h-2 w-2 rounded-full ${
                isConnected ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'
              }`}
            />
          </button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};

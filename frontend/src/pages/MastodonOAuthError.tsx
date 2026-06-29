import { useSearchParams, useNavigate } from 'react-router-dom';
import { XCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'You declined authorization on Mastodon.',
  missing_parameters: 'The authorization response was incomplete.',
  invalid_state: 'The authorization session expired or was invalid. Please try again.',
  callback_failed: 'Something went wrong while completing the connection.',
};

const MastodonOAuthError = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const errorCode = searchParams.get('error') || 'unknown';
  const description = searchParams.get('description') || '';
  const friendlyMessage = ERROR_MESSAGES[errorCode] || 'Could not connect your Mastodon account.';

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="py-6">
        <div className="max-w-lg mx-auto p-4">
          <Card className="p-8 text-center space-y-6">
            <div className="flex justify-center">
              <XCircle className="h-16 w-16 text-destructive" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">Connection failed</h1>
              <p className="text-muted-foreground">{friendlyMessage}</p>
              {description && description !== friendlyMessage && (
                <p className="text-sm text-muted-foreground/80">{description}</p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={() => navigate('/connections')}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              <Button variant="outline" onClick={() => navigate('/')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Feed
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default MastodonOAuthError;

export interface MastodonConnection {
  id: string;
  instanceUrl: string;
  remoteUserId: string;
  status: 'active' | 'expired';
  connectedAt: string;
  updatedAt: string;
}

export interface MastodonConnectResponse {
  message: string;
  authUrl: string;
  instanceUrl: string;
  state: string;
  instructions: string;
}

export interface MastodonInstanceInfo {
  title: string;
  description: string;
  version: string;
  languages: string[];
  registrations: boolean;
}

export interface MastodonCheckInstanceResponse {
  message: string;
  instanceUrl: string;
  instanceInfo: MastodonInstanceInfo;
}

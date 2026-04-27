import { useState } from 'react';
import { MsalProvider, AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from '@azure/msal-react';
import { PublicClientApplication } from '@azure/msal-browser';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { msalConfig, loginRequest } from '@/auth/msal-config';
import { setMsalInstance } from '@/lib/api-client';
import { Layout } from '@/components/layout';
import { ProjectSidebar } from '@/components/project-sidebar';
import { TaskForm } from '@/components/task-form';
import { TaskList } from '@/components/task-list';
import { Button } from '@/components/ui/button';
import { CheckSquare } from 'lucide-react';

const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === 'true';

let msalInstance: PublicClientApplication | null = null;
if (!DEV_AUTH_BYPASS) {
  msalInstance = new PublicClientApplication(msalConfig);
  setMsalInstance(msalInstance);
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function LoginPage() {
  const { instance } = useMsal();
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center space-y-6">
        <CheckSquare className="h-16 w-16 text-primary mx-auto" />
        <h1 className="text-3xl font-bold">My Kewl App</h1>
        <p className="text-muted-foreground">Your personal task manager</p>
        <Button size="lg" onClick={() => instance.loginRedirect(loginRequest)}>
          Sign in with Microsoft
        </Button>
      </div>
    </div>
  );
}

function AuthenticatedApp() {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  return (
    <Layout
      sidebar={
        <ProjectSidebar
          selectedProjectId={selectedProjectId}
          onSelectProject={setSelectedProjectId}
        />
      }
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <TaskForm defaultProjectId={selectedProjectId} />
        <TaskList projectId={selectedProjectId} />
      </div>
    </Layout>
  );
}

export default function App() {
  // In dev bypass mode, skip MSAL entirely
  if (DEV_AUTH_BYPASS) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthenticatedApp />
      </QueryClientProvider>
    );
  }

  return (
    <MsalProvider instance={msalInstance!}>
      <QueryClientProvider client={queryClient}>
        <AuthenticatedTemplate>
          <AuthenticatedApp />
        </AuthenticatedTemplate>
        <UnauthenticatedTemplate>
          <LoginPage />
        </UnauthenticatedTemplate>
      </QueryClientProvider>
    </MsalProvider>
  );
}

import { useMsal } from '@azure/msal-react';
import { Button } from '@/components/ui/button';
import { LogOut, CheckSquare } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
}

export function Layout({ children, sidebar }: LayoutProps) {
  const { instance, accounts } = useMsal();
  const name = accounts[0]?.name ?? 'User';

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      {sidebar && (
        <aside className="w-64 border-r bg-muted/40 p-4 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <CheckSquare className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold">My Kewl App</span>
          </div>
          <div className="flex-1 overflow-y-auto">{sidebar}</div>
        </aside>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="border-b px-6 py-3 flex items-center justify-between bg-background">
          <h1 className="text-xl font-semibold">Tasks</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{name}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => instance.logoutRedirect()}
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}

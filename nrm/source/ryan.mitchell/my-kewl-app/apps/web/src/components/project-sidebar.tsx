import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FolderOpen, Plus, Trash2, Inbox } from 'lucide-react';
import { useState } from 'react';

interface ProjectSidebarProps {
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
}

export function ProjectSidebar({ selectedProjectId, onSelectProject }: ProjectSidebarProps) {
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState('');

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => projectsApi.create({ name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setNewName('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: projectsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onSelectProject(null);
    },
  });

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase text-muted-foreground mb-2">Projects</p>

      <button
        className={`w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent ${
          selectedProjectId === null ? 'bg-accent font-medium' : ''
        }`}
        onClick={() => onSelectProject(null)}
      >
        <Inbox className="h-4 w-4" />
        All Tasks
      </button>

      {(projects as Array<{ id: string; name: string; taskCount: number }>).map((p) => (
        <div
          key={p.id}
          className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent cursor-pointer ${
            selectedProjectId === p.id ? 'bg-accent font-medium' : ''
          }`}
          onClick={() => onSelectProject(p.id)}
        >
          <FolderOpen className="h-4 w-4" />
          <span className="flex-1 truncate">{p.name}</span>
          <span className="text-xs text-muted-foreground">{p.taskCount}</span>
          <button
            className="hidden group-hover:block"
            onClick={(e) => {
              e.stopPropagation();
              deleteMutation.mutate(p.id);
            }}
          >
            <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
          </button>
        </div>
      ))}

      <form
        className="flex gap-1 mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (newName.trim()) createMutation.mutate(newName.trim());
        }}
      >
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New project..."
          className="h-8 text-xs"
        />
        <Button type="submit" size="sm" variant="ghost" className="h-8 w-8 p-0">
          <Plus className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

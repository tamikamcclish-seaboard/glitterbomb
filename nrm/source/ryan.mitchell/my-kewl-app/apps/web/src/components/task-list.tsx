import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '@/lib/api-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Check, Trash2, Circle, Search } from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string | null;
  dueDate: string | null;
  notes: string | null;
  project: { id: string; name: string } | null;
  tags: { id: string; name: string }[];
}

interface TaskListProps {
  projectId: string | null;
}

export function TaskList({ projectId }: TaskListProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');

  const params: Record<string, string> = {};
  if (projectId) params.projectId = projectId;
  if (search) params.search = search;
  if (statusFilter) params.status = statusFilter;
  if (priorityFilter) params.priority = priorityFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', params],
    queryFn: () => tasksApi.list(params),
  });

  const toggleMutation = useMutation({
    mutationFn: tasksApi.toggle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: tasksApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const tasks = (data?.data ?? []) as Task[];

  const priorityColor = (p: string | null) => {
    if (p === 'HIGH') return 'destructive' as const;
    if (p === 'MEDIUM') return 'default' as const;
    return 'secondary' as const;
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-32">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="TODO">To Do</SelectItem>
              <SelectItem value="DONE">Done</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-32">
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Task list */}
      {isLoading ? (
        <p className="text-muted-foreground text-sm py-8 text-center">Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <p className="text-muted-foreground text-sm py-8 text-center">
          No tasks yet. Add one above!
        </p>
      ) : (
        <ul className="space-y-2">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex items-center gap-3 rounded-lg border bg-card p-3 group hover:shadow-sm transition-shadow"
            >
              <button
                onClick={() => toggleMutation.mutate(task.id)}
                className="shrink-0"
                aria-label={task.status === 'DONE' ? 'Mark incomplete' : 'Mark complete'}
              >
                {task.status === 'DONE' ? (
                  <Check className="h-5 w-5 text-primary" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </button>

              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    task.status === 'DONE' ? 'line-through text-muted-foreground' : ''
                  }`}
                >
                  {task.title}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  {task.priority && (
                    <Badge variant={priorityColor(task.priority)} className="text-[10px]">
                      {task.priority}
                    </Badge>
                  )}
                  {task.project && (
                    <Badge variant="outline" className="text-[10px]">
                      {task.project.name}
                    </Badge>
                  )}
                  {task.tags.map((t) => (
                    <Badge key={t.id} variant="secondary" className="text-[10px]">
                      {t.name}
                    </Badge>
                  ))}
                  {task.dueDate && (
                    <span className="text-[10px] text-muted-foreground">
                      Due {format(new Date(task.dueDate), 'MMM d')}
                    </span>
                  )}
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="opacity-0 group-hover:opacity-100 shrink-0"
                onClick={() => deleteMutation.mutate(task.id)}
                aria-label="Delete task"
              >
                <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

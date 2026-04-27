import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { CreateTaskInput } from '@my-kewl-app/shared';
import { tasksApi, projectsApi } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus } from 'lucide-react';

// Form-specific schema that handles empty strings from HTML inputs
const emptyToUndefined = z.literal('').transform(() => undefined);

const taskFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(500),
  notes: z.string().max(5000).optional().or(emptyToUndefined),
  dueDate: z.string().datetime().optional().or(emptyToUndefined),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW']).optional().or(emptyToUndefined),
  projectId: z.string().uuid().optional().or(emptyToUndefined),
});

interface TaskFormProps {
  defaultProjectId?: string | null;
  onCreated?: () => void;
}

export function TaskForm({ defaultProjectId, onCreated }: TaskFormProps) {
  const queryClient = useQueryClient();

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.list,
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<CreateTaskInput>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      priority: undefined,
      dueDate: undefined,
      projectId: defaultProjectId ?? undefined,
    },
  });

  const onSubmit = (data: CreateTaskInput) => {
    mutation.mutate(data);
  };

  const mutation = useMutation({
    mutationFn: tasksApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      reset();
      onCreated?.();
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4"
    >
      <div className="flex-1 min-w-[200px]">
        <Label htmlFor="title">Task</Label>
        <Input
          id="title"
          placeholder="What needs to be done?"
          {...register('title')}
          className={errors.title ? 'border-destructive' : ''}
        />
      </div>

      <div className="w-36">
        <Label htmlFor="priority">Priority</Label>
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <Select value={field.value ?? ''} onValueChange={field.onChange}>
              <SelectTrigger id="priority">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <div className="w-40">
        <Label htmlFor="dueDate">Due date</Label>
        <Input id="dueDate" type="date" {...register('dueDate')} />
      </div>

      <div className="w-44">
        <Label htmlFor="projectId">Project</Label>
        <Controller
          control={control}
          name="projectId"
          render={({ field }) => (
            <Select value={field.value ?? ''} onValueChange={field.onChange}>
              <SelectTrigger id="projectId">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                {(projects as Array<{ id: string; name: string }>).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <Button type="submit" disabled={mutation.isPending}>
        <Plus className="h-4 w-4 mr-1" />
        Add
      </Button>
    </form>
  );
}

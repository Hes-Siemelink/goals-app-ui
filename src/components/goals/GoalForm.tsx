import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { GoalPriority, GoalState } from '@/types'

export interface GoalFormData {
  title: string
  description: string
  priority: GoalPriority
  assignee: string
  state?: GoalState
}

interface GoalFormProps {
  initialData?: GoalFormData
  showState?: boolean
  onSubmit: (data: GoalFormData) => void
  isPending: boolean
  submitLabel: string
}

export function GoalForm({
  initialData,
  showState = false,
  onSubmit,
  isPending,
  submitLabel,
}: GoalFormProps) {
  const navigate = useNavigate()
  const [title, setTitle] = useState(initialData?.title ?? '')
  const [description, setDescription] = useState(initialData?.description ?? '')
  const [priority, setPriority] = useState<GoalPriority>(
    initialData?.priority ?? 'medium',
  )
  const [assignee, setAssignee] = useState(initialData?.assignee ?? '')
  const [state, setState] = useState<GoalState>(initialData?.state ?? 'todo')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      assignee: assignee.trim(),
      ...(showState ? { state } : {}),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="title" className="text-sm leading-none font-medium">
          Title
        </label>
        <Input
          id="title"
          placeholder="What do you want to achieve?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="description"
          className="text-sm leading-none font-medium"
        >
          Description
        </label>
        <Textarea
          id="description"
          placeholder="Add details about this goal..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm leading-none font-medium">Priority</label>
          <Select
            value={priority}
            onValueChange={(v) => setPriority(v as GoalPriority)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {showState && (
          <div className="space-y-2">
            <label className="text-sm leading-none font-medium">State</label>
            <Select
              value={state}
              onValueChange={(v) => setState(v as GoalState)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todo">To Do</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className={`space-y-2 ${showState ? 'col-span-2' : ''}`}>
          <label
            htmlFor="assignee"
            className="text-sm leading-none font-medium"
          >
            Assignee
          </label>
          <Input
            id="assignee"
            placeholder="Who is responsible?"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={isPending || !title.trim()}>
          {isPending ? 'Saving...' : submitLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate({ to: '/' })}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}

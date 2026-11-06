import { SignalHigh, SignalLow, SignalMedium } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Task } from '../../types/domain';
import { useMessages } from '../../i18n/language-context';
import { taskMessages } from './task-messages';

const priorities = {
  low: { icon: SignalLow, tone: 'neutral' },
  medium: { icon: SignalMedium, tone: 'warning' },
  high: { icon: SignalHigh, tone: 'danger' },
} as const;
export function PriorityBadge({ task }: { task: Task }) {
  const t = useMessages(taskMessages);
  if (task.priority === 'none') return null;
  const { icon, tone } = priorities[task.priority];
  return (
    <StatusBadge
      icon={icon}
      tone={task.status === 'open' ? tone : 'neutral'}
      className={`priority-label priority-${task.priority}`}
    >
      {t.priorityLabel[task.priority]}
    </StatusBadge>
  );
}

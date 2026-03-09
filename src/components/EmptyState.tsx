import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
}

export function EmptyState({ icon: Icon, message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <Icon className="h-16 w-16 text-muted-foreground/20 mb-4" />
      <p className="text-sm text-muted-foreground" dir="rtl">{message}</p>
    </div>
  );
}

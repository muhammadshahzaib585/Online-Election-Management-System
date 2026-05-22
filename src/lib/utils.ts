import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { supabase } from './supabase';

// Tailwind CSS class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format date-time nicely
export function formatDateTime(dateString: string | Date) {
  const d = new Date(dateString);
  return d.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// Mask secret voter ID (e.g. POLL-A-0001 -> ****-0001)
export function maskSecretId(code: string) {
  if (!code) return '';
  const parts = code.split('-');
  if (parts.length < 3) return '****';
  return `****-${parts[2]}`;
}

// Format duration into countdown
export function getDurationRemaining(endTimeString: string) {
  const end = new Date(endTimeString).getTime();
  const now = Date.now();
  const diff = end - now;

  if (diff <= 0) return 'Ended';

  const secs = Math.floor(diff / 1000) % 60;
  const mins = Math.floor(diff / (1000 * 60)) % 60;
  const hours = Math.floor(diff / (1000 * 60 * 60)) % 24;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days > 0) {
    return `${days}d ${hours}h ${mins}m`;
  }
  if (hours > 0) {
    return `${hours}h ${mins}m ${secs}s`;
  }
  return `${mins}m ${secs}s`;
}

// Direct client audit logging helper
export async function logAudit(
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: any = {}
) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const actorId = session?.user?.id || null;

    const { error } = await supabase
      .from('audit_logs')
      .insert({
        actor_id: actorId,
        action,
        entity_type: entityType,
        entity_id: entityId,
        metadata
      });

    if (error) {
      console.error('Audit Log failed:', error);
    }
  } catch (err) {
    console.error('Error logging audit:', err);
  }
}

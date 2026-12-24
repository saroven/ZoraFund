/** Local-timezone YYYY-MM-DD for "today" (toISOString() would use UTC). */
export function todayYMD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateInput(dateString: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  return new Date(dateString);
}

export function formatDate(dateString: string): string {
  if (!dateString) return '—';
  try {
    const date = parseDateInput(dateString);
    if (isNaN(date.getTime())) {
      return dateString;
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return '—';
  try {
    const date = parseDateInput(dateString);
    if (isNaN(date.getTime())) {
      return dateString;
    }
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return dateString;
  }
}

export function formatRelativeTime(dateString: string): string {
  if (!dateString) return '—';
  try {
    const date = parseDateInput(dateString);
    if (isNaN(date.getTime())) return dateString;
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    // Future dates
    if (diffSeconds < 0) {
      const futureSeconds = Math.abs(diffSeconds);
      if (futureSeconds < 60) {
        return 'In a moment';
      }
      const futureMinutes = Math.floor(futureSeconds / 60);
      if (futureMinutes < 60) {
        return `In ${futureMinutes}m`;
      }
      const futureHours = Math.floor(futureMinutes / 60);
      if (futureHours < 24) {
        return `In ${futureHours}h`;
      }
      const futureDays = Math.floor(futureHours / 24);
      if (futureDays < 7) {
        return `In ${futureDays}d`;
      }
      return formatDate(dateString);
    }

    // Past dates
    if (diffSeconds < 60) {
      return 'Just now';
    }
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) {
      return `${diffMinutes}m ago`;
    }
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) {
      return `${diffDays}d ago`;
    }
    return formatDate(dateString);
  } catch {
    return dateString;
  }
}

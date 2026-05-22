import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  is_read: boolean;
  type: string;
  created_at: string;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: (userId: string) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: (userId: string) => Promise<void>;
  addNotification: (userId: string, title: string, body: string, type: string) => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,

  fetchNotifications: async (userId) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      const unread = data.filter((n: any) => !n.is_read).length;
      set({ notifications: data as Notification[], unreadCount: unread, loading: false });
    } else {
      set({ loading: false });
    }
  },

  markAsRead: async (id) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    if (!error) {
      const list = get().notifications.map(n => n.id === id ? { ...n, is_read: true } : n);
      const unread = list.filter(n => !n.is_read).length;
      set({ notifications: list, unreadCount: unread });
    }
  },

  markAllAsRead: async (userId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId);

    if (!error) {
      const list = get().notifications.map(n => ({ ...n, is_read: true }));
      set({ notifications: list, unreadCount: 0 });
    }
  },

  addNotification: async (userId, title, body, type) => {
    const { data, error } = await supabase
      .from('notifications')
      .insert({ user_id: userId, title, body, type, is_read: false });

    if (!error && data) {
      // In Supabase, if data returns, prepend it
      const newNotif = Array.isArray(data) ? data[0] : data;
      const list = [newNotif, ...get().notifications];
      set({ notifications: list, unreadCount: get().unreadCount + 1 });
    } else {
      // If data is empty (or mock doesn't return full row), just fetch again
      get().fetchNotifications(userId);
    }
  }
}));

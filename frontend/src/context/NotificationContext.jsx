import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useSocket } from './SocketContext';

const NotificationContext = createContext(null);

function playAlertBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch {
    // Ignore autoplay restriction silently
  }
}

export function NotificationProvider({ children }) {
  const { socket } = useSocket() || {};
  const [notifications, setNotifications] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('canteen_sound_alerts') !== 'false');

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('canteen_sound_alerts', String(next));
      return next;
    });
  }, []);

  const pushNotification = useCallback(
    (entry) => {
      const item = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        read: false,
        ...entry,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 40));
      if (soundEnabled) playAlertBeep();
    },
    [soundEnabled]
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  useEffect(() => {
    if (!socket) return undefined;

    const onCreated = (order) => {
      pushNotification({
        type: 'order',
        title: `New Order #${order.orderNumber || ''}`.trim(),
        message: `${order.customerName || 'Customer'} placed a ${order.priority || 'NORMAL'} order`,
      });
    };

    const onUpdated = (order) => {
      pushNotification({
        type: 'status',
        title: `Order #${order.orderNumber || ''} ${order.status}`,
        message: `Stage moved to ${order.status}`,
      });
    };

    const onPayment = (pay) => {
      pushNotification({
        type: 'payment',
        title: `Payment ${pay.status}`,
        message: `Order payment updated (${pay.method || 'Counter'})`,
      });
    };

    const onLowStock = (item) => {
      pushNotification({
        type: 'inventory',
        title: `Low Stock Alert: ${item.name}`,
        message: `${item.currentStock} ${item.unit} left (Min ${item.minStock} ${item.unit})`,
      });
    };

    socket.on('order:created', onCreated);
    socket.on('order:updated', onUpdated);
    socket.on('payment:updated', onPayment);
    socket.on('inventory:low_stock', onLowStock);

    return () => {
      socket.off('order:created', onCreated);
      socket.off('order:updated', onUpdated);
      socket.off('payment:updated', onPayment);
      socket.off('inventory:low_stock', onLowStock);
    };
  }, [socket, pushNotification]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        soundEnabled,
        toggleSound,
        pushNotification,
        markAllRead,
        clearNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);

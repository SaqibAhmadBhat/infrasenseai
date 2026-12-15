import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || '';

export function useWebSocket(user) {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastPothole, setLastPothole] = useState(null);
  const [lastSensorData, setLastSensorData] = useState(null);
  const [lastAlert, setLastAlert] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const listenersRef = useRef({});

  useEffect(() => {
    const handleLocal = (e) => {
      setNotifications(prev => [e.detail, ...prev].slice(0, 20));
      setLastAlert(e.detail);
    };
    window.addEventListener('localNotification', handleLocal);

    if (!WS_URL) {
      let active = true;
      const pollTelemetry = async () => {
        try {
          const res = await fetch('/api/thingspeak/last');
          if (!res.ok) return;
          const payload = await res.json();
          if (!active) return;
          setIsConnected(true);
          const entry = payload?.data;
          if (entry && entry.field1 !== undefined) {
            const val = parseFloat(entry.field1) || 0;
            const sensorPayload = {
              source: val > 1 ? 'esp32' : 'ai_camera',
              vibrationLevel: val > 1 ? val : Math.round(val * 100),
              confidence: val <= 1 ? val : Math.min(val / 100, 1),
              potholeDetected: parseInt(entry.field2 || '0', 10) === 1,
              timestamp: entry.created_at || new Date().toISOString(),
            };
            setLastSensorData(sensorPayload);
            if (listenersRef.current.onSensorData) {
              listenersRef.current.onSensorData(sensorPayload);
            }
          }
        } catch {
          if (active) setIsConnected(false);
        }
      };
      pollTelemetry();
      const timer = setInterval(pollTelemetry, 15000);
      return () => {
        active = false;
        clearInterval(timer);
        window.removeEventListener('localNotification', handleLocal);
      };
    }

    const socket = io(WS_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 WebSocket connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      setIsConnected(false);
    });

    socket.on('newPothole', (data) => {
      if (user?.role === 'user') return;

      if (user && !user.superadmin) {
        if (user.state && data.state && user.state !== data.state) return;
        if (user.district && data.district && user.district !== data.district) return;
      }
      setLastPothole(data);
      if (listenersRef.current.onNewPothole) {
        listenersRef.current.onNewPothole(data);
      }
    });

    socket.on('potholeUpdated', (data) => {
      if (user && !user.superadmin) {
        if (user.state && data.state && user.state !== data.state) return;
        if (user.district && data.district && user.district !== data.district) return;
      }
      if (listenersRef.current.onPotholeUpdated) {
        listenersRef.current.onPotholeUpdated(data);
      }
    });

    socket.on('sensorData', (data) => {
      if (user && !user.superadmin && data.state && data.district) {
        if (user.state !== data.state) return;
        if (user.district !== data.district) return;
      }
      setLastSensorData(data);
      if (listenersRef.current.onSensorData) {
        listenersRef.current.onSensorData(data);
      }
    });

    socket.on('newAlert', (data) => {
      if (user?.role === 'user') return;

      if (user && !user.superadmin) {
         const p = data.pothole || data;
         if (user.state && p.state && user.state !== p.state) return;
         if (user.district && p.district && user.district !== p.district) return;
      }
      setLastAlert(data);
      setNotifications(prev => [data, ...prev].slice(0, 20));
      if (listenersRef.current.onNewAlert) {
        listenersRef.current.onNewAlert(data);
      }
    });

    socket.on('notification', (data) => {
      if (user?.role === 'user') return;
      setNotifications(prev => [data, ...prev].slice(0, 20));
    });

    return () => {
      socket.disconnect();
      window.removeEventListener('localNotification', handleLocal);
    };
  }, [user]);

  const on = useCallback((event, callback) => {
    listenersRef.current[event] = callback;
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    isConnected,
    lastPothole,
    lastSensorData,
    lastAlert,
    notifications,
    clearNotifications,
    on,
    socket: socketRef.current,
  };
}

import { useEffect, useRef, useState } from "react";
import { websocketUrl } from "../services/api";

export function useBackendWS(onEvent) {
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    let socket = null;
    let retryTimer = null;
    let closedByEffect = false;
    let attempts = 0;

    const connect = () => {
      socket = new WebSocket(websocketUrl());
      socket.addEventListener("open", () => {
        attempts = 0;
        setConnected(true);
      });
      socket.addEventListener("message", (message) => {
        try {
          const event = JSON.parse(message.data);
          setLastEvent(event);
          callbackRef.current?.(event);
        } catch {}
      });
      socket.addEventListener("close", () => {
        setConnected(false);
        if (!closedByEffect) {
          const delay = Math.min(10000, 700 * 2 ** attempts++);
          retryTimer = setTimeout(connect, delay);
        }
      });
      socket.addEventListener("error", () => socket?.close());
    };

    connect();
    return () => {
      closedByEffect = true;
      clearTimeout(retryTimer);
      socket?.close();
    };
  }, []);

  return { connected, lastEvent };
}

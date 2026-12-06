import { useCallback, useEffect, useRef, useState } from 'react';
import { sensorService } from '../services/sensorService';
import { parseSerialSensorLine } from '../utils/serialParser';

interface SerialPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

interface NavigatorWithSerial extends Navigator {
  serial?: {
    requestPort: () => Promise<SerialPortLike>;
  };
}

interface DocumentWithPolicy extends Document {
  featurePolicy?: { allowsFeature?: (feature: string) => boolean };
  permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
}

function detectSerialPolicyBlock(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as DocumentWithPolicy;
  try {
    if (typeof doc.permissionsPolicy?.allowsFeature === 'function') {
      if (!doc.permissionsPolicy.allowsFeature('serial')) return true;
    }
    if (typeof doc.featurePolicy?.allowsFeature === 'function') {
      if (!doc.featurePolicy.allowsFeature('serial')) return true;
    }
  } catch {
    // ignore policy inspection errors
  }
  return false;
}

export function useSerialSensor() {
  const [supported] = useState<boolean>(
    () => typeof navigator !== 'undefined' && 'serial' in navigator
  );
  const [policyBlocked, setPolicyBlocked] = useState<boolean>(() =>
    detectSerialPolicyBlock()
  );
  const [connected, setConnected] = useState<boolean>(false);
  const [connecting, setConnecting] = useState<boolean>(false);
  const [baudRate, setBaudRate] = useState<number>(9600);
  const [serialError, setSerialError] = useState<string | null>(null);
  const [recentLines, setRecentLines] = useState<string[]>([]);
  const [lastParsedSummary, setLastParsedSummary] = useState<string | null>(null);

  const portRef = useRef<SerialPortLike | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const keepReadingRef = useRef<boolean>(false);

  const disconnectSerial = useCallback(async () => {
    keepReadingRef.current = false;
    try {
      await readerRef.current?.cancel();
    } catch {
      // ignore cancel errors
    }
    readerRef.current = null;
    try {
      await portRef.current?.close();
    } catch {
      // ignore close errors
    }
    portRef.current = null;
    setConnected(false);
    try {
      await sensorService.disconnectHardware('USB Serial disconnected');
    } catch {
      // ignore backend notify error
    }
  }, []);

  const sendSerialCommand = useCallback(async (command: string) => {
    const port = portRef.current;
    if (!port?.writable) return;
    try {
      const writer = port.writable.getWriter();
      const encoder = new TextEncoder();
      await writer.write(encoder.encode(`${command.trim()}\n`));
      writer.releaseLock();
    } catch {
      // ignore write failure
    }
  }, []);

  const connectSerial = useCallback(async () => {
    setSerialError(null);
    const nav = navigator as NavigatorWithSerial;
    if (!nav.serial) {
      setSerialError(
        'Web Serial API is not supported in this browser. Use Chrome or Edge on desktop, or send Wi-Fi HTTP packets from an ESP8266/ESP32.'
      );
      return;
    }

    if (detectSerialPolicyBlock()) {
      setPolicyBlocked(true);
      setSerialError(
        'USB Serial is blocked inside this embedded preview iframe by browser Permissions Policy. Click "Open in New Tab" below to connect your USB sensor directly, or use the Local Python USB Bridge.'
      );
      return;
    }

    setConnecting(true);
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate });
      portRef.current = port;
      keepReadingRef.current = true;
      setConnected(true);
      setConnecting(false);

      const decoder = new TextDecoder();
      let buffer = '';

      if (!port.readable) {
        setSerialError('Serial port opened, but readable stream is unavailable.');
        return;
      }

      const reader = port.readable.getReader();
      readerRef.current = reader;

      while (keepReadingRef.current) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const trimmed = rawLine.trim();
            if (!trimmed) continue;
            setRecentLines((prev) => [trimmed, ...prev].slice(0, 8));

            const parsed = parseSerialSensorLine(trimmed);
            if (parsed) {
              setLastParsedSummary(
                `PIR: ${parsed.pir} · LDR: ${parsed.ldr}${parsed.lamp ? ` · Lamp: ${parsed.lamp}` : ''}`
              );
              void sensorService.pushHardwareTelemetry(parsed).catch(() => {
                // avoid crashing serial loop on transient network glitch
              });
            }
          }
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to open USB serial port';
      const lower = message.toLowerCase();
      const isPolicyError =
        lower.includes('permissions policy') ||
        lower.includes('disallowed') ||
        (err instanceof DOMException && err.name === 'SecurityError');

      if (isPolicyError) {
        setPolicyBlocked(true);
        setSerialError(
          'USB Serial is blocked inside this embedded preview iframe by browser Permissions Policy. Click "Open in New Tab" below to connect your USB sensor directly, or use the Local Python USB Bridge.'
        );
      } else if (!lower.includes('no port selected')) {
        setSerialError(message);
      }
      setConnected(false);
    } finally {
      setConnecting(false);
    }
  }, [baudRate]);

  useEffect(() => {
    return () => {
      keepReadingRef.current = false;
      void readerRef.current?.cancel().catch(() => undefined);
      void portRef.current?.close().catch(() => undefined);
    };
  }, []);

  return {
    supported,
    policyBlocked,
    connected,
    connecting,
    baudRate,
    setBaudRate,
    serialError,
    recentLines,
    lastParsedSummary,
    connectSerial,
    disconnectSerial,
    sendSerialCommand,
  };
}

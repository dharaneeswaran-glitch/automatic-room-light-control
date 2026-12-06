import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSerialSensorLine } from './serialParser';

test('parseSerialSensorLine parses JSON hardware payloads', () => {
  const res = parseSerialSensorLine('{"pir":1,"ldr":245,"lamp":"ON"}');
  assert.deepEqual(res, {
    pir: 1,
    ldr: 245,
    lamp: 'ON',
    wifiRssi: undefined,
    transport: 'USB_SERIAL',
  });
});

test('parseSerialSensorLine parses key-value serial output', () => {
  const res = parseSerialSensorLine('PIR:1, LDR:610, LAMP:OFF');
  assert.deepEqual(res, {
    pir: 1,
    ldr: 610,
    lamp: 'OFF',
    transport: 'USB_SERIAL',
  });
});

test('parseSerialSensorLine parses bare PIR digital values with fallback LDR', () => {
  const res = parseSerialSensorLine('1', 300);
  assert.deepEqual(res, {
    pir: 1,
    ldr: 300,
    transport: 'USB_SERIAL',
  });
});

test('parseSerialSensorLine ignores unrelated debug lines', () => {
  assert.equal(parseSerialSensorLine('Booting ESP32...'), null);
});

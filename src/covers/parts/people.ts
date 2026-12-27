import type { Scene } from '../draw';

/** Someone who sits on the ground in a wide coat, seen as a dark shape. */
export const person = (c: Scene['c'], x: number, y: number, s: number, colour: string) => {
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(x - s * 0.42, y);
  c.quadraticCurveTo(x - s * 0.36, y - s * 0.62, x, y - s * 0.68);
  c.quadraticCurveTo(x + s * 0.36, y - s * 0.62, x + s * 0.42, y);
  c.fill();
  c.beginPath();
  c.arc(x, y - s * 0.82, s * 0.17, 0, 7);
  c.fill();
};

/** Someone who stands with a lantern on one side: -1 left, 1 right. */
export const walker = (c: Scene['c'], x: number, y: number, s: number, colour: string, side: number) => {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y - s * 0.9, s * 0.1, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(x - s * 0.13, y - s * 0.78);
  c.lineTo(x + s * 0.13, y - s * 0.78);
  c.lineTo(x + s * 0.2, y - s * 0.18);
  c.lineTo(x + s * 0.09, y);
  c.lineTo(x - s * 0.09, y);
  c.lineTo(x - s * 0.2, y - s * 0.18);
  c.fill();
  c.strokeStyle = colour;
  c.lineWidth = s * 0.05;
  c.beginPath();
  c.moveTo(x + side * s * 0.1, y - s * 0.7);
  c.lineTo(x + side * s * 0.34, y - s * 0.62);
  c.lineTo(x + side * s * 0.34, y - s * 0.5);
  c.stroke();
  c.fillStyle = '#ffe7a8';
  c.fillRect(x + side * s * 0.34 - s * 0.05, y - s * 0.5, s * 0.1, s * 0.14);
};

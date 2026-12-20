import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { BrowserMultiFormatOneDReader } from '@zxing/browser';
const formats = [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A];
const reader = new BrowserMultiFormatOneDReader(new Map([[DecodeHintType.POSSIBLE_FORMATS, formats]]));
export function decode(source: HTMLVideoElement | HTMLImageElement, canvas: HTMLCanvasElement) {
  const video = source instanceof HTMLVideoElement;
  const width = video ? source.videoWidth : source.naturalWidth,
    height = video ? source.videoHeight : source.naturalHeight;
  if (!width || !height) return '';
  const scale = Math.min(1, (video ? 960 : 1800) / Math.max(width, height));
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  try {
    return reader.decodeFromCanvas(canvas).getText();
  } catch {
    return '';
  }
}

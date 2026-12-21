import { renderSVG } from 'uqr';

export function generateQrSvg(url: string): string {
  return renderSVG(url, {
    ecc: 'H',
    border: 2,
  });
}

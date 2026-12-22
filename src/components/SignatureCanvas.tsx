import { useEffect, useRef } from 'react';
import SignaturePad from 'signature_pad';
import { RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SignatureCanvasProps {
  value: string;
  onChange: (dataUri: string) => void;
  height?: number;
  label?: string;
}

export function SignatureCanvas({
  value,
  onChange,
  height = 200,
  label = 'Tanda Tangan Digital',
}: SignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const padRef = useRef<SignaturePad | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pad = new SignaturePad(canvas, {
      backgroundColor: 'rgba(255, 255, 255, 0)',
      penColor: '#0f172a',
      minWidth: 1.2,
      maxWidth: 2.8,
    });
    padRef.current = pad;

    const resizeCanvas = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const data = pad.toData();
      const width = canvas.offsetWidth || 320;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(ratio, ratio);
      }
      pad.clear();
      if (data.length > 0) {
        pad.fromData(data);
      } else if (value) {
        pad.fromDataURL(value).catch(() => { });
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => resizeCanvas())
        : null;
    observer?.observe(canvas);

    const handleEnd = () => {
      if (pad.isEmpty()) {
        onChange('');
      } else {
        onChange(pad.toDataURL('image/png'));
      }
    };

    pad.addEventListener('endStroke', handleEnd);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      pad.removeEventListener('endStroke', handleEnd);
      pad.off();
    };
  }, [height]);

  useEffect(() => {
    if (!value && padRef.current && !padRef.current.isEmpty()) {
      padRef.current.clear();
    }
  }, [value]);

  const handleUndo = () => {
    const pad = padRef.current;
    if (!pad) return;
    const data = pad.toData();
    if (data.length > 0) {
      data.pop();
      pad.fromData(data);
      onChange(pad.isEmpty() ? '' : pad.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    const pad = padRef.current;
    if (!pad) return;
    pad.clear();
    onChange('');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">
          {label} <span className="text-destructive">*</span>
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleUndo}
            className="min-h-12 min-w-12 px-4 text-xs rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Urungkan
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            className="min-h-12 min-w-12 px-4 text-xs rounded-lg text-destructive hover:text-destructive cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus
          </Button>
        </div>
      </div>

      <div className="relative rounded-lg border border-dashed border-input bg-card overflow-hidden">
        <canvas
          ref={canvasRef}
          style={{ height: `${height}px`, touchAction: 'none' }}
          className="w-full block cursor-crosshair"
        />
        {!value && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
            Goreskan tanda tangan di area ini
          </div>
        )}
      </div>
    </div>
  );
}

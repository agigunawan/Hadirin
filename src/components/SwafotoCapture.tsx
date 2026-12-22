import { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface SwafotoCaptureProps {
  value: string;
  onChange: (dataUri: string) => void;
  required?: boolean;
}

export function SwafotoCapture({
  value,
  onChange,
  required = false,
}: SwafotoCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [liveOpen, setLiveOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraLoading(false);
    setLiveOpen(false);
  };

  useEffect(() => stopCamera, []);

  const startCamera = async () => {
    setCameraError('');
    setCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });
      streamRef.current = stream;
      setLiveOpen(true);
      setCameraLoading(false);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Izin kamera ditolak atau tidak tersedia.'
      );
      setCameraLoading(false);
      setLiveOpen(false);
    }
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      onChange(canvas.toDataURL('image/jpeg', 0.75));
    }
    stopCamera();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          onChange(canvas.toDataURL('image/jpeg', 0.75));
        }
        stopCamera();
      };
      img.src = String(ev.target?.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-foreground">
        Swafoto bukti kehadiran {required && <span className="text-destructive">*</span>}
      </div>

      {cameraError && (
        <p className="text-xs text-destructive font-medium">{cameraError}</p>
      )}

      {cameraLoading && (
        <div className="space-y-2 rounded-lg border border-border p-3 bg-card">
          <Skeleton className="w-full h-48" />
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Menyiapkan kamera...</span>
          </div>
        </div>
      )}

      {liveOpen && (
        <div className="space-y-3 rounded-lg border border-border p-3 bg-slate-950">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full rounded-md max-h-64 object-cover"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              size="lg"
              onClick={captureFromVideo}
              className="flex-1 cursor-pointer"
            >
              Ambil Foto
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={stopCamera}
              className="cursor-pointer"
            >
              Batal
            </Button>
          </div>
        </div>
      )}

      {value && (
        <div className="relative rounded-lg overflow-hidden border border-border bg-muted/40">
          <img
            src={value}
            alt="Pratinjau swafoto"
            className="w-full max-h-64 object-contain mx-auto"
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => onChange('')}
            className="absolute top-3 right-3 min-h-12 min-w-12 px-3.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Ulangi
          </Button>
        </div>
      )}

      {!liveOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={startCamera}
            className="font-medium cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Kamera Langsung
          </Button>

          <label className="min-h-12 rounded-lg border border-border bg-card hover:bg-muted/70 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Pilih / Kamera HP
            <input
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>
      )}
    </div>
  );
}

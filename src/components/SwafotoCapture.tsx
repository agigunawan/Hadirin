import { useEffect, useRef, useState } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
  const [cameraError, setCameraError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setLiveOpen(false);
  };

  useEffect(() => stopCamera, []);

  const startCamera = async () => {
    setCameraError('');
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
      <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
        Swafoto (Selfie Bukti Kehadiran){' '}
        {required && <span className="text-rose-500">*</span>}
      </div>

      {cameraError && (
        <p className="text-xs text-rose-600 font-medium">{cameraError}</p>
      )}

      {liveOpen && (
        <div className="space-y-3 rounded-2xl border border-slate-200 p-3 bg-slate-950">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full rounded-xl max-h-64 object-cover"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={captureFromVideo}
              className="flex-1 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
            >
              Ambil Foto
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={stopCamera}
              className="h-12 rounded-xl cursor-pointer"
            >
              Batal
            </Button>
          </div>
        </div>
      )}

      {value && (
        <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
          <img
            src={value}
            alt="Preview Swafoto"
            className="w-full max-h-64 object-contain mx-auto"
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => onChange('')}
            className="absolute top-3 right-3 h-9 rounded-xl cursor-pointer"
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Ulangi
          </Button>
        </div>
      )}

      {!liveOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={startCamera}
            className="h-12 rounded-xl font-semibold cursor-pointer"
          >
            <Camera className="w-4 h-4 mr-2" />
            Kamera Langsung
          </Button>

          <label className="h-12 rounded-xl border border-input bg-background hover:bg-accent hover:text-accent-foreground px-4 inline-flex items-center justify-center text-sm font-semibold cursor-pointer transition-colors">
            <Upload className="w-4 h-4 mr-2" />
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

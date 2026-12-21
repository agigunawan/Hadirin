import { useState } from 'react';
import { Star } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import type { IkmRating } from '@/lib/enums';

interface SurveyFormProps {
  token: string;
  attendeeId: string;
  attendeeName: string;
  error?: string | null;
}

const RATINGS: Array<{
  value: IkmRating;
  label: string;
  subtitle: string;
  emoji: string;
  activeClass: string;
}> = [
  {
    value: 'SANGAT_BAIK',
    label: 'Sangat Baik',
    subtitle: 'Sangat memuaskan',
    emoji: '🌟',
    activeClass: 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/30',
  },
  {
    value: 'BAIK',
    label: 'Baik',
    subtitle: 'Sesuai ekspektasi',
    emoji: '👍',
    activeClass: 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/30',
  },
  {
    value: 'CUKUP',
    label: 'Cukup',
    subtitle: 'Perlu perbaikan',
    emoji: '😐',
    activeClass: 'border-sky-500 bg-sky-50/80 ring-2 ring-sky-500/30',
  },
  {
    value: 'KURANG',
    label: 'Kurang',
    subtitle: 'Tidak memuaskan',
    emoji: '👎',
    activeClass: 'border-rose-500 bg-rose-50/80 ring-2 ring-rose-500/30',
  },
];

export function SurveyForm({
  token,
  attendeeId,
  attendeeName,
  error,
}: SurveyFormProps) {
  const [selected, setSelected] = useState<IkmRating>('SANGAT_BAIK');

  return (
    <Card className="rounded-3xl shadow-xl border-slate-200/80 text-center">
      <CardContent className="p-6 md:p-8">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4 shadow-md shadow-amber-500/20">
          <Star className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Survei Kepuasan Pelayanan (IKM)
        </h2>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          Terima kasih Bapak/Ibu <span className="font-bold text-slate-700">{attendeeName}</span>.
          Mohon luangkan 10 detik untuk menilai kualitas pelaksanaan kegiatan ini.
        </p>

        {error && (
          <Alert variant="destructive" className="mt-4 rounded-2xl bg-rose-50 border-rose-200 text-rose-800 text-left">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form
          method="POST"
          action={`/presensi/${encodeURIComponent(token)}/survey/${encodeURIComponent(attendeeId)}`}
          className="mt-8 space-y-6 text-left"
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 text-center">
              Bagaimana Tingkat Kepuasan Anda? <span className="text-rose-500">*</span>
            </div>
            <input type="hidden" name="rating" value={selected} />
            <div className="grid grid-cols-2 gap-3">
              {RATINGS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setSelected(item.value)}
                  className={`p-4 rounded-2xl border text-center transition-all cursor-pointer min-h-24 ${
                    selected === item.value
                      ? item.activeClass
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="text-3xl mb-1">{item.emoji}</div>
                  <div className="text-xs font-extrabold text-slate-800">{item.label}</div>
                  <div className="text-[10px] text-slate-400">{item.subtitle}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="feedback"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Kritik, Saran & Masukan (Opsional)
            </label>
            <Textarea
              id="feedback"
              name="feedback"
              rows={3}
              placeholder="Tuliskan masukan untuk peningkatan kualitas kegiatan selanjutnya..."
              className="rounded-2xl text-base"
            />
          </div>

          <Button
            type="submit"
            className="w-full h-14 rounded-2xl text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/25 cursor-pointer"
          >
            Simpan Evaluasi
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

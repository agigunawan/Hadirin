import { useCallback, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import type { IkmRating } from '@/lib/enums';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

interface SurveyFormProps {
  token: string;
  attendeeId: string;
  attendeeName: string;
  error?: string | null;
}

const RATINGS: Array<{
  value: IkmRating;
  score: string;
  label: string;
  subtitle: string;
  activeClass: string;
}> = [
  {
    value: 'SANGAT_BAIK',
    score: '4',
    label: 'Sangat Baik',
    subtitle: 'Sangat memuaskan',
    activeClass: 'border-primary bg-accent text-accent-foreground ring-2 ring-primary/20',
  },
  {
    value: 'BAIK',
    score: '3',
    label: 'Baik',
    subtitle: 'Sesuai ekspektasi',
    activeClass: 'border-primary bg-accent/60 text-foreground ring-2 ring-primary/20',
  },
  {
    value: 'CUKUP',
    score: '2',
    label: 'Cukup',
    subtitle: 'Perlu perbaikan',
    activeClass: 'border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-500/20',
  },
  {
    value: 'KURANG',
    score: '1',
    label: 'Kurang',
    subtitle: 'Tidak memuaskan',
    activeClass: 'border-destructive bg-red-50 text-red-950 ring-2 ring-destructive/20',
  },
];

export function SurveyForm({
  token,
  attendeeId,
  attendeeName,
  error,
}: SurveyFormProps) {
  const [selected, setSelected] = useState<IkmRating>('SANGAT_BAIK');
  const [submitting, setSubmitting] = useState(false);

  const resetSubmitting = useCallback(() => setSubmitting(false), []);
  usePageshowReset(resetSubmitting);

  return (
    <Card className="rounded-xl border-border bg-card py-0">
      <CardContent className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 border-b border-border pb-5">
          <div className="text-xs font-semibold text-primary">Langkah 2 dari 2</div>
          <h2 className="text-xl font-extrabold text-foreground tracking-tight">
            Evaluasi IKM Kegiatan
          </h2>
          <p className="text-sm text-muted-foreground">
            Terima kasih <span className="font-semibold text-foreground">{attendeeName}</span>.
            Berikan penilaian singkat Anda terhadap pelaksanaan kegiatan ini.
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form
          method="POST"
          action={`/presensi/${encodeURIComponent(token)}/survey/${encodeURIComponent(attendeeId)}`}
          onSubmit={() => setSubmitting(true)}
          className="space-y-6"
        >
          <div>
            <div className="text-sm font-medium text-foreground mb-3">
              Tingkat kepuasan pelayanan <span className="text-destructive">*</span>
            </div>
            <input type="hidden" name="rating" value={selected} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RATINGS.map((item) => {
                const isSelected = selected === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setSelected(item.value)}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer min-h-16 flex items-center gap-3.5 ${
                      isSelected
                        ? item.activeClass
                        : 'border-border bg-card hover:bg-muted/60'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-md font-mono text-sm font-bold flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-card border-current/20'
                          : 'bg-muted border-border text-foreground'
                      }`}
                    >
                      {item.score}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">{item.label}</div>
                      <div className="text-xs text-muted-foreground">{item.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="feedback"
              className="block text-sm font-medium text-foreground"
            >
              Kritik, saran, dan masukan (opsional)
            </label>
            <Textarea
              id="feedback"
              name="feedback"
              rows={3}
              placeholder="Tuliskan masukan untuk peningkatan kualitas kegiatan berikutnya"
              className="text-base"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="w-full font-semibold cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Menyimpan Evaluasi...' : 'Simpan Evaluasi IKM'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

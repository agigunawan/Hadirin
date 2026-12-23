import { useCallback, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { usePageshowReset } from '@/lib/use-pageshow-reset';

interface SurveyFormProps {
  token: string;
  attendeeId: string;
  attendeeName: string;
  error?: string | null;
}

export function SurveyForm({
  token,
  attendeeId,
  attendeeName,
  error,
}: SurveyFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const resetSubmitting = useCallback(() => setSubmitting(false), []);
  usePageshowReset(resetSubmitting);

  return (
    <Card className="rounded-xl border-border bg-card py-0">
      <CardContent className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 border-b border-border pb-5">
          <div className="text-xs font-semibold text-primary">Langkah 2 dari 2</div>
          <h2 className="text-xl font-extrabold text-foreground tracking-tight">
            Evaluasi Kegiatan
          </h2>
          <p className="text-sm text-muted-foreground">
            Terima kasih <span className="font-semibold text-foreground">{attendeeName}</span>.
            Tuliskan kritik, saran, atau masukan Anda terhadap pelaksanaan kegiatan ini.
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-800/60 dark:text-red-200">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form
          method="POST"
          action={`/presensi/${encodeURIComponent(token)}/survey/${encodeURIComponent(attendeeId)}`}
          onSubmit={() => setSubmitting(true)}
          className="space-y-6"
        >
          <div className="space-y-2">
            <label
              htmlFor="feedback"
              className="block text-sm font-medium text-foreground"
            >
              Kritik, saran, dan masukan <span className="text-destructive">*</span>
            </label>
            <Textarea
              id="feedback"
              name="feedback"
              rows={4}
              required
              maxLength={1000}
              placeholder="Tuliskan masukan untuk peningkatan kualitas kegiatan berikutnya"
              className="text-base"
            />
          </div>

          <div className="space-y-3">
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="w-full font-semibold cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Menyimpan Evaluasi...' : 'Simpan Evaluasi Kegiatan'}
            </Button>
            <div className="text-center">
              <a
                href={`/presensi/${encodeURIComponent(token)}/success/${encodeURIComponent(attendeeId)}`}
                className="text-xs font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                Lewati evaluasi &amp; selesaikan presensi
              </a>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

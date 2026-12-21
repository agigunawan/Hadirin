<?php

declare(strict_types=1);

namespace App\Actions\Events;

use App\Enums\EventStatus;
use App\Models\Event;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\CollisionDetectionService;
use App\Services\QrTokenService;
use Illuminate\Support\Facades\DB;

final class ApproveEventAction
{
    public function __construct(
        private readonly CollisionDetectionService $collisionService,
        private readonly QrTokenService $qrTokenService,
        private readonly AuditLogService $auditLogService,
    ) {}

    public function execute(Event $event, User $actor): Event
    {
        return DB::transaction(function () use ($event, $actor) {
            $lockedEvent = Event::whereKey($event->id)->lockForUpdate()->firstOrFail();

            if ($lockedEvent->status !== EventStatus::PENDING) {
                throw new \RuntimeException('Hanya agenda berstatus Menunggu Verifikasi yang dapat disetujui.');
            }

            if ($this->collisionService->hasCollision(
                roomId: $lockedEvent->room_id,
                eventDate: $lockedEvent->event_date->toDateString(),
                startMinutes: $lockedEvent->start_minutes,
                endMinutes: $lockedEvent->end_minutes,
                ignoreEventId: $lockedEvent->id,
                onlyApproved: true,
            )) {
                throw new \RuntimeException('Tidak dapat menyetujui agenda. Terdeteksi bentrok jadwal dengan agenda yang sudah disetujui pada ruangan ini.');
            }

            $lockedEvent->status = EventStatus::APPROVED;
            $lockedEvent->rejection_note = null;
            if (empty($lockedEvent->qr_token)) {
                $lockedEvent->qr_token = $this->qrTokenService->generateToken();
            }
            $lockedEvent->save();

            $this->auditLogService->log(
                action: 'APPROVE_KEGIATAN',
                detail: "Super Admin {$actor->name} menyetujui kegiatan '{$lockedEvent->title}' (ID: {$lockedEvent->id})",
                username: $actor->username
            );

            return $lockedEvent;
        });
    }
}

<?php

declare(strict_types=1);

namespace App\Livewire;

use App\Enums\EventStatus;
use App\Models\Event;
use App\Services\AuditLogService;
use Livewire\Attributes\Locked;
use Livewire\Component;

final class EventStatusToggle extends Component
{
    #[Locked]
    public Event $event;

    public bool $isOpen;

    public function mount(Event $event): void
    {
        $this->authorizeToggle();
        $this->event = $event;
        $this->isOpen = $event->status === EventStatus::APPROVED;
    }

    public function toggleStatus(): void
    {
        $this->authorizeToggle();

        if (! in_array($this->event->status, [EventStatus::APPROVED, EventStatus::CLOSED], true)) {
            abort(422, 'Status agenda ini tidak dapat diubah.');
        }

        $newStatus = $this->event->status === EventStatus::APPROVED
            ? EventStatus::CLOSED
            : EventStatus::APPROVED;

        $this->event->status = $newStatus;
        $this->event->save();

        $this->isOpen = $this->event->status === EventStatus::APPROVED;

        app(AuditLogService::class)->log(
            action: 'TOGGLE_STATUS',
            detail: "Status presensi kegiatan '{$this->event->title}' diubah menjadi {$newStatus->label()}"
        );

        $this->dispatch('event-status-updated', status: $newStatus->value);
    }

    private function authorizeToggle(): void
    {
        $user = auth()->user();
        if (! $user || ! $user->isSuperAdmin()) {
            abort(403, 'Hanya Super Admin yang dapat mengubah status agenda.');
        }
    }

    public function render()
    {
        return view('livewire.event-status-toggle');
    }
}

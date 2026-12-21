<?php

declare(strict_types=1);

namespace App\Livewire;

use App\Enums\EventStatus;
use App\Models\Event;
use Livewire\Attributes\Locked;
use Livewire\Component;

final class LiveCounter extends Component
{
    #[Locked]
    public string $eventId;

    public bool $showList = false;

    public function mount(string $eventId): void
    {
        $this->eventId = $eventId;
    }

    public function openList(): void
    {
        $this->showList = true;
    }

    public function closeList(): void
    {
        $this->showList = false;
    }

    public function render()
    {
        $event = Event::withCount('attendees')->findOrFail($this->eventId);
        abort_unless($event->status === EventStatus::APPROVED, 403);

        // Only fetch attendee names when the modal is open to keep 5s polling lightweight.
        $attendees = $this->showList
            ? $event->attendees()
                ->select(['id', 'full_name', 'agency', 'position', 'created_at'])
                ->orderByDesc('created_at')
                ->get()
            : collect();

        return view('livewire.live-counter', [
            'count' => $event->attendees_count,
            'event' => $event,
            'attendees' => $attendees,
        ]);
    }
}

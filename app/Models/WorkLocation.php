<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

final class WorkLocation extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'name',
        'code',
        'type',
        'latitude',
        'longitude',
        'radius_meters',
        'address',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'radius_meters' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function typeLabel(): string
    {
        return match (strtoupper((string) $this->type)) {
            'KANTOR_INDUK' => 'Kantor Induk Utama',
            'WILKER' => 'Wilayah Kerja (Wilker)',
            'POS_PELAYANAN' => 'Pos Pelayanan Pelabuhan',
            default => 'Pos / Lokasi Kerja',
        };
    }

    public function typeBadgeClass(): string
    {
        return match (strtoupper((string) $this->type)) {
            'KANTOR_INDUK' => 'bg-emerald-50 text-emerald-800 border-emerald-200',
            'WILKER' => 'bg-brand-50 text-brand-800 border-brand-200',
            'POS_PELAYANAN' => 'bg-sky-50 text-sky-800 border-sky-200',
            default => 'bg-slate-50 text-slate-800 border-slate-200',
        };
    }

    public function googleMapsUrl(): string
    {
        return "https://www.google.com/maps?q={$this->latitude},{$this->longitude}";
    }
}

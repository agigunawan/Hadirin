<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\WorkLocation;
use Illuminate\Database\Seeder;

final class WorkLocationSeeder extends Seeder
{
    public function run(): void
    {
        $locations = [
            [
                'name' => 'Kantor Induk BBKK Tanjung Priok',
                'code' => 'KANTOR_INDUK',
                'type' => 'KANTOR_INDUK',
                'latitude' => -6.1058291,
                'longitude' => 106.8837125,
                'radius_meters' => 50,
                'address' => 'Jl. Nusantara No. 2, Pelabuhan Tanjung Priok, Jakarta Utara 14310',
                'is_active' => true,
            ],
            [
                'name' => 'Wilayah Kerja (Wilker) Pelabuhan Sunda Kelapa',
                'code' => 'WILKER_SUNDA_KELAPA',
                'type' => 'WILKER',
                'latitude' => -6.1245000,
                'longitude' => 106.8086000,
                'radius_meters' => 50,
                'address' => 'Kawasan Pelabuhan Sunda Kelapa, Jakarta Utara',
                'is_active' => true,
            ],
            [
                'name' => 'Wilayah Kerja (Wilker) Pelabuhan Marunda',
                'code' => 'WILKER_MARUNDA',
                'type' => 'WILKER',
                'latitude' => -6.0967000,
                'longitude' => 106.9628000,
                'radius_meters' => 50,
                'address' => 'Kawasan Pelabuhan Marunda, Cilincing, Jakarta Utara',
                'is_active' => true,
            ],
            [
                'name' => 'Pos Pelayanan Kalibaru',
                'code' => 'POS_KALIBARU',
                'type' => 'POS_PELAYANAN',
                'latitude' => -6.1082000,
                'longitude' => 106.9142000,
                'radius_meters' => 50,
                'address' => 'Terminal Kalibaru / New Priok, Cilincing, Jakarta Utara',
                'is_active' => true,
            ],
            [
                'name' => 'Wilayah Kerja (Wilker) Kepulauan Seribu',
                'code' => 'WILKER_PULAU_SERIBU',
                'type' => 'WILKER',
                'latitude' => -5.9789000,
                'longitude' => 106.7042000,
                'radius_meters' => 50,
                'address' => 'Pos Pelayanan Karantina Kesehatan Pulau Untung Jawa / Pramuka, Kepulauan Seribu',
                'is_active' => true,
            ],
        ];

        foreach ($locations as $loc) {
            WorkLocation::firstOrCreate(
                ['code' => $loc['code']],
                $loc
            );
        }
    }
}

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Rekapitulasi Daftar Hadir - {{ $event->title }}</title>
    @php
        $colCount = count($columns);
        $isUltraDense = $colCount >= 13;
        $isDense = $colCount >= 9 && $colCount < 13;
        $cellFontSize = $isUltraDense ? '6.2pt' : ($isDense ? '6.8pt' : '7.5pt');
        $headFontSize = $isUltraDense ? '5.8pt' : ($isDense ? '6.4pt' : '7.2pt');
        $cellPadding = $isUltraDense ? '3px 3px' : ($isDense ? '4px 4px' : '5px 6px');
        $headPadding = $isUltraDense ? '5px 3px' : ($isDense ? '5px 4px' : '6px 5px');
        $sigMaxW = $isUltraDense ? '54px' : ($isDense ? '68px' : '86px');
        $sigMaxH = $isUltraDense ? '24px' : '28px';
        $fotoMaxW = $isUltraDense ? '42px' : '48px';
        $fotoMaxH = $isUltraDense ? '32px' : '36px';
    @endphp
    <style>
        @page {
            size: a4 landscape;
            margin: 10mm 8mm 12mm 8mm;
        }

        body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 8.5pt;
            color: #0f172a;
            line-height: 1.25;
            margin: 0;
            padding: 0;
        }

        .header {
            text-align: center;
            margin-bottom: 12px;
            border-bottom: 2px solid #047857;
            padding-bottom: 8px;
        }

        .header .agency-name {
            font-size: 12pt;
            font-weight: bold;
            color: #064e3b;
            letter-spacing: 0.5px;
            margin: 0;
            text-transform: uppercase;
        }

        .header .doc-title {
            font-size: 10.5pt;
            font-weight: bold;
            color: #1e293b;
            margin: 2px 0 6px 0;
            letter-spacing: 0.3px;
            text-transform: uppercase;
        }

        .header .event-meta {
            font-size: 8.5pt;
            color: #334155;
            margin: 2px 0;
        }

        .event-meta strong {
            color: #0f172a;
        }

        table.data-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
            table-layout: fixed;
        }

        table.data-table th,
        table.data-table td {
            border: 1px solid #94a3b8;
            padding: {{ $cellPadding }};
            font-size: {{ $cellFontSize }};
            vertical-align: middle;
            line-height: 1.25;
        }

        table.data-table td {
            word-wrap: break-word;
            overflow-wrap: break-word;
        }

        table.data-table th {
            background-color: #047857;
            color: #ffffff;
            font-weight: bold;
            text-align: center;
            font-size: {{ $headFontSize }};
            padding: {{ $headPadding }};
            letter-spacing: 0.1px;
            line-height: 1.2;
        }

        table.data-table tr:nth-child(even) {
            background-color: #f8fafc;
        }

        .text-center {
            text-align: center;
        }

        .text-left {
            text-align: left;
        }

        .text-right {
            text-align: right;
        }

        .nowrap {
            white-space: nowrap;
        }

        .sig-image {
            max-height: {{ $sigMaxH }};
            max-width: {{ $sigMaxW }};
            width: auto;
            height: auto;
            display: inline-block;
            vertical-align: middle;
        }

        .swafoto-image {
            max-height: {{ $fotoMaxH }};
            max-width: {{ $fotoMaxW }};
            display: inline-block;
            vertical-align: middle;
            border: 1px solid #cbd5e1;
        }

        .pengesahan-table {
            width: 100%;
            margin-top: 18px;
            border-collapse: collapse;
            page-break-inside: avoid;
        }

        .pengesahan-table td {
            border: none;
            padding: 0;
            vertical-align: top;
        }

        .pengesahan-box {
            text-align: center;
            width: 260px;
            font-size: 8.5pt;
            margin-left: auto;
            margin-right: 0;
        }

        .pengesahan-date {
            margin-bottom: 2px;
        }

        .pengesahan-role {
            font-weight: bold;
            margin-bottom: 4px;
            color: #0f172a;
        }

        .pengesahan-sig-table {
            width: 100%;
            border-collapse: collapse;
        }

        .pengesahan-sig-cell {
            height: 60px;
            text-align: center;
            vertical-align: middle;
            padding: 2px 0;
        }

        .pengesahan-sig-image {
            max-height: 52px;
            max-width: 165px;
            width: auto;
            height: auto;
        }

        .pengesahan-name {
            font-weight: bold;
            text-decoration: underline;
            margin-top: 4px;
            color: #0f172a;
        }

        .pengesahan-nip {
            font-size: 8pt;
            color: #334155;
            margin-top: 2px;
        }
    </style>
</head>
<body>

    <div class="header">
        <div class="agency-name">BALAI BESAR KEKARANTINAAN KESEHATAN TANJUNG PRIOK</div>
        <div class="doc-title">REKAPITULASI DAFTAR HADIR PERTEMUAN</div>
        <div class="event-meta">
            <strong>Kegiatan:</strong> {{ $event->title }}
        </div>
        <div class="event-meta">
            <strong>Tanggal:</strong> {{ $event->event_date?->translatedFormat('d F Y') ?? '-' }}
            &nbsp;|&nbsp;
            <strong>Waktu:</strong> {{ $event->formatted_time }}
            &nbsp;|&nbsp;
            <strong>Ruang:</strong> {{ $event->room?->name ?? '-' }}
        </div>
    </div>

    <table class="data-table">
        <colgroup>
            @foreach($columns as $col)
                <col style="width: {{ $col['width_pct'] ?? round(100 / max($colCount, 1), 2) }}%;">
            @endforeach
        </colgroup>
        <thead>
            <tr>
                @foreach($columns as $col)
                    <th style="width: {{ $col['width_pct'] ?? round(100 / max($colCount, 1), 2) }}%;">{{ $col['heading'] }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @forelse($rows as $row)
                <tr>
                    @foreach($columns as $col)
                        @php
                            $colId = $col['id'];
                            $val = $row[$colId] ?? '-';
                        @endphp

                        @if($colId === 'no')
                            <td class="text-center">{{ $val }}</td>
                        @elseif($colId === 'swafoto')
                            <td class="text-center" style="padding: 2px; height: {{ $isUltraDense ? '36px' : '40px' }}; vertical-align: middle;">
                                @if(!empty($val) && str_starts_with($val, 'data:image'))
                                    <img src="{{ $val }}" alt="Swafoto" class="swafoto-image">
                                @else
                                    <span style="color: #94a3b8;">-</span>
                                @endif
                            </td>
                        @elseif($colId === 'signature')
                            <td class="text-center" style="padding: 2px 3px; height: {{ $isUltraDense ? '30px' : '34px' }}; vertical-align: middle;">
                                @if(!empty($val) && str_starts_with($val, 'data:image'))
                                    <img src="{{ $val }}" alt="TTD" class="sig-image">
                                @else
                                    <span style="color: #94a3b8;">-</span>
                                @endif
                            </td>
                        @elseif($colId === 'waktu')
                            @php
                                $waktuParts = explode(' ', (string) $val, 2);
                            @endphp
                            <td class="text-center">
                                @if(count($waktuParts) === 2)
                                    {{ $waktuParts[0] }}<br>{{ $waktuParts[1] }}
                                @else
                                    {{ $val }}
                                @endif
                            </td>
                        @elseif($colId === 'coordinates')
                            @php
                                $coordParts = array_map('trim', explode(',', (string) $val, 2));
                            @endphp
                            <td class="text-center">
                                @if(count($coordParts) === 2)
                                    {{ $coordParts[0] }},<br>{{ $coordParts[1] }}
                                @else
                                    {{ $val }}
                                @endif
                            </td>
                        @elseif(in_array($colId, ['nip_or_id', 'phone', 'bank_account_no', 'gender']))
                            <td class="text-center">{{ $val }}</td>
                        @else
                            <td class="text-left">{{ $val }}</td>
                        @endif
                    @endforeach
                </tr>
            @empty
                <tr>
                    <td colspan="{{ count($columns) }}" class="text-center" style="padding: 18px; color: #64748b; font-style: italic;">
                        Belum ada data peserta yang terdaftar pada kegiatan ini.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <!-- Pengesahan Pimpinan Kedinasan -->
    <table class="pengesahan-table">
        <tr>
            <td style="width: 60%;"></td>
            <td style="width: 40%;">
                <div class="pengesahan-box">
                    <div class="pengesahan-date">{{ $pimpinan['date_text'] ?? ('Jakarta, ' . ($event->event_date?->translatedFormat('d F Y') ?? now()->translatedFormat('d F Y'))) }}</div>
                    <div class="pengesahan-role">{{ $pimpinan['position'] }}</div>

                    <table class="pengesahan-sig-table">
                        <tr>
                            <td class="pengesahan-sig-cell" style="height: 60px; text-align: center; vertical-align: middle; padding: 2px 0;">
                                @if(!empty($pimpinan['signature']) && str_starts_with($pimpinan['signature'], 'data:image'))
                                    <img src="{{ $pimpinan['signature'] }}" alt="TTD Pengesahan" class="pengesahan-sig-image">
                                @endif
                            </td>
                        </tr>
                    </table>

                    <div class="pengesahan-name">{{ $pimpinan['name'] ?: '....................................' }}</div>
                    <div class="pengesahan-nip">NIP. {{ $pimpinan['nip'] ?: '........................' }}</div>
                </div>
            </td>
        </tr>
    </table>

</body>
</html>

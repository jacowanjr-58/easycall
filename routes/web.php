<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use App\Models\Group;

Route::get('/', function () {
    return view('app');
});

// SPA catchall route
Route::get('/{any}', function () {
    return view('app');
})->where('any', '.*');

// ICS Feed (public read-only)
Route::get('/groups/{group}/calendar.ics', function (Group $group) {
    $assignments = $group->assignments()
        ->with(['role', 'provider'])
        ->whereBetween('start_at', [now()->subMonths(3), now()->addYears(2)])
        ->orderBy('start_at')->get();

    $lines = [
        'BEGIN:VCALENDAR',
        'PRODID:-//EasyCall//Schedule 1.0//EN',
        'VERSION:2.0',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
    ];

    foreach ($assignments as $a) {
        $uid = $a->uid ?: Str::uuid()."@easycall.local";
        if (!$a->uid) { $a->uid = $uid; $a->saveQuietly(); }
        $dtStart = $a->start_at->clone()->utc()->format('Ymd\THis\Z');
        $dtEnd   = $a->end_at->clone()->utc()->format('Ymd\THis\Z');
        $summary = $a->role->name . ': ' . $a->provider->name;
        $desc    = "Group: {$group->name}\\nSource: {$a->source}";
        $lines = array_merge($lines, [
            'BEGIN:VEVENT',
            "UID:$uid",
            'DTSTAMP:'.now()->utc()->format('Ymd\THis\Z'),
            "DTSTART:$dtStart",
            "DTEND:$dtEnd",
            'SUMMARY:'.addcslashes($summary, ',;'),
            'DESCRIPTION:'.addcslashes($desc, ',;'),
            'END:VEVENT',
        ]);
    }

    $lines[] = 'END:VCALENDAR';
    return response(implode("\r\n", $lines), 200, [
        'Content-Type' => 'text/calendar; charset=utf-8',
        'Content-Disposition' => 'inline; filename="easycall.ics"',
    ]);
});

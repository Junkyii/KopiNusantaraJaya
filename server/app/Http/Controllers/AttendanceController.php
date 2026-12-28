<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\AuditLog;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        abort_if($user->role === 'manager', 403, 'Data absensi hanya dapat dilihat oleh HR.');

        return Attendance::with(['employee.department'])
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->orderByDesc('attendance_date')
            ->orderByDesc('attendance_time')
            ->limit(100)
            ->get();
    }

    public function store(Request $request)
    {
        $user = $request->user();
        abort_unless($user->employee_id, 422, 'Akun tidak terhubung dengan data pegawai.');

        $data = $request->validate([
            'attendance_date' => 'required|date',
            'attendance_time' => 'required|string|max:10',
            'outlet' => 'required|string|max:120',
            'note' => 'nullable|string|max:255',
        ]);

        $attendance = Attendance::create([
            'employee_id' => $user->employee_id,
            'attendance_date' => $data['attendance_date'],
            'attendance_time' => $data['attendance_time'],
            'outlet' => $data['outlet'],
            'note' => $data['note'] ?? null,
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'attendance.create',
            'target_type' => 'Attendance',
            'target_id' => $attendance->id,
            'details' => $data,
        ]);

        return response()->json($attendance->load('employee'), 201);
    }

    public function destroy(Request $request, Attendance $attendance)
    {
        abort_unless($request->user()->role === 'hrd', 403, 'Hanya HR yang dapat menghapus data absensi.');
        $attendance->delete();
        return response()->noContent();
    }
}

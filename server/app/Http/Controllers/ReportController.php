<?php

namespace App\Http\Controllers;

use App\Models\KpiAssignment;
use App\Models\Period;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function rekap(Request $request)
    {
        $periodId = $request->query('period');
        $period = $periodId ? Period::findOrFail($periodId) : Period::latest('id')->first();
        if (! $period) return response()->json(['message' => 'Belum ada periode.'], 404);
        $user = $request->user();
        $rows = KpiAssignment::where('period_id', $period->id)
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->with(['employee.department', 'kpi'])
            ->get()
            ->groupBy('employee_id')
            ->map(function ($group) {
                $total = $group->sum('score');
                $weights = $group->sum('weight');
                return [
                    'employee' => $group->first()->employee->only(['id', 'name', 'employee_code', 'position']) + ['department' => $group->first()->employee->department?->name ?? ''],
                    'total_score' => round($total, 2),
                    'grade' => $total >= 90 ? 'A' : ($total >= 75 ? 'B' : ($total >= 60 ? 'C' : 'D')),
                    'weight_sum' => $weights,
                    'kpi_count' => $group->count(),
                ];
            });
        $rows = $rows->sortByDesc('total_score')->values();
        $outlets = KpiAssignment::where('period_id', $period->id)
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->join('employees', 'employees.id', '=', 'kpi_assignments.employee_id')
            ->join('departments', 'departments.id', '=', 'employees.department_id')
            ->select('departments.name', DB::raw('AVG(kpi_assignments.score) as average'))
            ->groupBy('departments.id', 'departments.name')->get()
            ->map(fn ($row) => ['name' => $row->name, 'average' => round((float) $row->average, 1), 'status' => round((float) $row->average) >= 75 ? 'Stabil' : 'Naik']);
        $distribution = ['A' => 0, 'B' => 0, 'C' => 0, 'D' => 0];
        foreach ($rows as $row) $distribution[$row['grade']]++;
        return response()->json(['period' => $period, 'rows' => $rows, 'outlets' => $outlets, 'distribution' => $distribution, 'provisional' => $period->status !== 'CLOSED']);
    }
}

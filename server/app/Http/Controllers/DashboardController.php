<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\KpiAssignment;
use App\Models\Period;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $period = Period::where('status', 'ACTIVE')->latest('id')->first() ?? Period::latest('id')->first();
        if (! $period) {
            return response()->json(['period' => null, 'message' => 'Belum ada periode.']);
        }
        $scope = $this->scopeQuery($user, $period->id);

        $employees = $scope->count('employees.id');
        $scopeAssignments = KpiAssignment::where('period_id', $period->id)
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id));
        $withAssignment = (clone $scopeAssignments)->whereNotNull('actual_value')->distinct('employee_id')->count('employee_id');
        $pendingReview = (clone $scopeAssignments)->whereIn('status', ['SUBMITTED', 'REVIEWED'])->count();

        // Group assignments per employee: prefer active period, fallback to latest scored period for previous employees
        $activeGroups = (clone $scopeAssignments)
            ->with(['employee.department', 'kpi'])
            ->get()
            ->groupBy('employee_id');

        $previousGroups = KpiAssignment::where('period_id', '!=', $period->id)
            ->whereNotNull('score')
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->with(['employee.department', 'kpi'])
            ->orderByDesc('period_id')
            ->get()
            ->groupBy('employee_id');

        $mergedGroups = $activeGroups->isNotEmpty()
            ? $activeGroups->union($previousGroups->map(function ($rows) {
                $latestPeriodId = $rows->first()->period_id;
                return $rows->where('period_id', $latestPeriodId)->values();
            }))
            : $previousGroups->map(function ($rows) {
                $latestPeriodId = $rows->first()->period_id;
                return $rows->where('period_id', $latestPeriodId)->values();
            });

        $grades = ['A' => 0, 'B' => 0, 'C' => 0, 'D' => 0];
        $team = $mergedGroups
            ->map(function ($group) use (&$grades) {
                $total = round($group->sum('score'), 1);
                $employee = $group->first()->employee;
                if (! $employee) {
                    return null;
                }
                $statuses = $group->pluck('status')->unique()->count();
                $status = $group->count() === $statuses
                    ? $group->first()->status
                    : ($group->contains(fn ($a) => in_array($a->status, ['SUBMITTED', 'REVIEWED'])) ? 'MIXED' : 'DRAFT');
                $grade = $total >= 90 ? 'A' : ($total >= 75 ? 'B' : ($total >= 60 ? 'C' : 'D'));
                if ($group->contains(fn ($a) => $a->score !== null)) {
                    $grades[$grade]++;
                }
                return [
                    'employee' => $employee->only(['id', 'name', 'position', 'employee_code']) + ['department' => $employee->department?->name ?? ''],
                    'total_score' => $total,
                    'grade' => $grade,
                    'status' => $status,
                    'kpi_count' => $group->count(),
                    'assignments' => $group->map(fn ($a) => [
                        'id' => $a->id,
                        'kpi_name' => $a->kpi?->name ?? 'KPI',
                        'status' => $a->status,
                        'score' => $a->score,
                        'note' => $a->note,
                    ])->values(),
                ];
            })
            ->filter()
            ->values();

        $scoredTotals = $team->filter(fn ($row) => $row['total_score'] > 0)->pluck('total_score');
        $avgScore = $scoredTotals->isNotEmpty() ? round((float) $scoredTotals->avg(), 1) : 0;

        $feedbacks = KpiAssignment::where('period_id', $period->id)
            ->whereNotNull('note')
            ->where('note', '!=', '')
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->with(['employee', 'kpi'])
            ->orderByDesc('updated_at')
            ->limit(10)
            ->get()
            ->map(fn ($a) => [
                'assignment_id' => $a->id,
                'employee_id' => $a->employee_id,
                'employee_name' => $a->employee?->name ?? '',
                'kpi_name' => $a->kpi?->name ?? 'KPI',
                'note' => $a->note,
                'status' => $a->status,
                'updated_at' => $a->updated_at,
            ])->values();

        $todos = KpiAssignment::where('period_id', $period->id)
            ->where('status', 'SUBMITTED')
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->with(['employee', 'kpi'])
            ->limit(5)
            ->get()
            ->map(fn ($a) => [
                'label' => 'Review realisasi ' . $a->employee?->name,
                'meta' => $a->kpi?->name . ' · menunggu review',
                'assignment_id' => $a->id,
            ])->values();

        return response()->json([
            'period' => $period,
            'summary' => [
                'total' => $employees,
                'filled' => $withAssignment,
                'pending_review' => $pendingReview,
                'average_score' => round((float) $avgScore, 1),
            ],
            'distribution' => $grades,
            'team' => $team,
            'todos' => $todos,
            'feedbacks' => $feedbacks,
        ]);
    }

    private function scopeQuery($user, int $periodId)
    {
        return match ($user->role) {
            'manager' => Employee::where('manager_id', $user->employee_id),
            'employee' => Employee::where('id', $user->employee_id),
            default => Employee::query(),
        };
    }
}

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
        $withAssignment = $scopeAssignments->whereNotNull('actual_value')->distinct('employee_id')->count('employee_id');
        $pendingReview = $scopeAssignments->whereIn('status', ['SUBMITTED', 'REVIEWED'])->count();
        $avgScore = $scopeAssignments->whereNotNull('score')->avg('score');

        $grades = ['A' => 0, 'B' => 0, 'C' => 0, 'D' => 0];
        $scores = $scopeAssignments->whereNotNull('score')
            ->select('employee_id', DB::raw('SUM(score) as total_score'))
            ->groupBy('employee_id')
            ->get();
        foreach ($scores as $score) {
            $grade = $score->total_score >= 90 ? 'A' : ($score->total_score >= 75 ? 'B' : ($score->total_score >= 60 ? 'C' : 'D'));
            $grades[$grade]++;
        }

        $team = KpiAssignment::where('period_id', $period->id)
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->with(['employee.department', 'kpi'])
            ->get()
            ->groupBy('employee_id')
            ->map(function ($group, $employeeId) {
                $total = round($group->sum('score'), 1);
                $employee = $group->first()->employee;
                $statuses = $group->pluck('status')->unique()->count();
                $status = $group->count() === $statuses
                    ? $group->first()->status
                    : ($group->contains(fn ($a) => in_array($a->status, ['SUBMITTED', 'REVIEWED'])) ? 'MIXED' : 'DRAFT');
                $grade = $total >= 90 ? 'A' : ($total >= 75 ? 'B' : ($total >= 60 ? 'C' : 'D'));
                return [
                    'employee' => $employee?->only(['id', 'name', 'position', 'employee_code']) + ['department' => $employee?->department?->name ?? ''],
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
            })->values();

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

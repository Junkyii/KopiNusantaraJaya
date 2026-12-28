<?php

namespace App\Http\Controllers;

use App\Models\KpiAssignment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class KpiAssignmentController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        return KpiAssignment::with(['employee','kpi','period'])
            ->when($request->period_id, fn ($q, $v) => $q->where('period_id', $v))
            ->when($request->employee_id, fn ($q, $v) => $q->where('employee_id', $v))
            ->when($user->role === 'employee', fn ($q) => $q->where('employee_id', $user->employee_id))
            ->when($user->role === 'manager', fn ($q) => $q->whereHas('employee', fn ($e) => $e->where('manager_id', $user->employee_id)))
            ->paginate(min((int) $request->query('per_page', 50), 200));
    }
    public function store(Request $request) {
        abort_unless(in_array($request->user()->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa menetapkan target.');
        $data = $request->validate(['employee_id'=>'required|exists:employees,id','period_id'=>'required|exists:periods,id','kpi_id'=>'required|exists:kpis,id','target_value'=>'required|numeric|min:0.01','weight'=>'required|numeric|min:0.01|max:100']);
        if ($request->user()->role === 'manager') {
            abort_unless((int) $request->user()->employee_id === (int) \App\Models\Employee::whereKey($data['employee_id'])->value('manager_id'), 403, 'Target hanya bisa dibuat untuk anggota tim sendiri.');
        }
        $used = (float) KpiAssignment::where('employee_id', $data['employee_id'])->where('period_id', $data['period_id'])->sum('weight');
        if ($used + $data['weight'] > 100.0001) {
            return response()->json(['message' => 'Total bobot melebihi 100%. Sisa bobot: '.round(100 - $used, 1).'%.'], 422);
        }
        $assignment = KpiAssignment::create($data);
        \App\Models\AuditLog::create(['user_id' => $request->user()->id, 'action' => 'assignment.create', 'target_type' => 'KpiAssignment', 'target_id' => $assignment->id, 'details' => $data]);
        return response()->json($assignment, 201);
    }
    public function show(KpiAssignment $assignment) { return $assignment->load(['employee','kpi','period','attachments']); }
    public function update(Request $request, KpiAssignment $assignment) {
        $user = $request->user();
        $data=$request->validate(['actual_value'=>'sometimes|numeric|min:0','note'=>'nullable|string|max:1000','status'=>'sometimes|in:DRAFT,SUBMITTED,REVIEWED,APPROVED']);
        if (array_key_exists('note', $data) && trim((string) $data['note']) === '') {
            $data['note'] = null;
        }
        $onlyNote = array_keys($data) === ['note'] && in_array($user->role, ['hrd', 'manager']);
        abort_if($assignment->status === 'APPROVED' && ! $onlyNote, 422, 'Assignment approved tidak bisa diubah.');
        if ($user->role === 'employee') {
            abort_unless((int) $assignment->employee_id === (int) $user->employee_id, 403, 'Pegawai hanya bisa mengubah KPI sendiri.');
            if (($data['status'] ?? null) === 'SUBMITTED') {
                abort_unless(array_key_exists('actual_value', $data) || $assignment->actual_value !== null, 422, 'Isi realisasi sebelum mengirim untuk review.');
            }
            if (array_key_exists('status', $data)) {
                abort_unless(in_array($data['status'], ['SUBMITTED', 'DRAFT']), 403, 'Pegawai hanya bisa mengubah status ke SUBMITTED atau DRAFT.');
            }
            abort_unless(in_array($assignment->status, ['DRAFT', 'SUBMITTED']), 403, 'Realisasi yang sudah direview tidak bisa diubah pegawai.');
        } elseif ($user->role === 'manager') {
            abort_unless((int) $assignment->employee?->manager_id === (int) $user->employee_id, 403, 'Supervisor hanya bisa mereview anggota tim sendiri.');
            if (array_key_exists('status', $data)) {
                abort_unless(in_array($data['status'], ['REVIEWED', 'APPROVED', 'DRAFT']), 403, 'Status tidak valid untuk supervisor.');
            }
        }
        if (array_key_exists('actual_value',$data)) {
            $cap = (float) $assignment->period->capping_percent;
            $raw = $assignment->kpi->kpi_type === 'MINIMIZE'
                ? ($data['actual_value'] == 0 ? $cap : $assignment->target_value / $data['actual_value'] * 100)
                : ($data['actual_value'] / $assignment->target_value * 100);
            $capped = min($raw, $cap);
            $data['score'] = round($capped * ($assignment->weight / 100), 2);
        }
        $before = $assignment->only(['actual_value', 'score', 'status']);
        $assignment->update($data);
        \App\Models\AuditLog::create(['user_id' => $user->id, 'action' => 'assignment.update', 'target_type' => 'KpiAssignment', 'target_id' => $assignment->id, 'details' => ['before' => $before, 'after' => $assignment->fresh()->only(['actual_value', 'score', 'status'])]]);
        return $assignment->fresh(['employee','kpi','period']);
    }
    public function destroy(Request $request, KpiAssignment $assignment) {
        abort_unless($request->user()->role === 'hrd' || ($request->user()->role === 'manager' && (int) $assignment->employee?->manager_id === (int) $request->user()->employee_id), 403, 'Tidak punya akses menghapus target ini.');
        abort_if($assignment->status !== 'DRAFT', 422, 'Only DRAFT assignments can be deleted.');
        $assignment->delete();
        return response()->noContent();
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Kpi;
use Illuminate\Http\Request;

class KpiController extends Controller
{
    public function index(Request $request) { return Kpi::when(! $request->boolean('all'), fn ($q) => $q->where('is_active', true))->when($request->search, fn($q,$s)=>$q->where(fn($x)=>$x->where('name','like',"%$s%")->orWhere('code','like',"%$s%")))->paginate(min((int) $request->query('per_page', 20), 200)); }
    public function store(Request $request) {
        abort_unless(in_array($request->user()->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa menambah indikator.');
        $data = $request->validate(['code'=>'required|unique:kpis,code','name'=>'required','unit'=>'required','kpi_type'=>'required|in:MAXIMIZE,MINIMIZE','default_target'=>'required|numeric|min:0.01','default_weight'=>'required|numeric|min:0.01|max:100','category'=>'nullable|string','frequency'=>'nullable|string']);
        \App\Models\AuditLog::create(['user_id' => $request->user()->id, 'action' => 'kpi.create', 'target_type' => 'Kpi', 'target_id' => null, 'details' => $data]);
        return response()->json(Kpi::create($data), 201);
    }
    public function show(Kpi $kpi) { return $kpi; }
    public function update(Request $request, Kpi $kpi) {
        abort_unless(in_array($request->user()->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa mengubah indikator.');
        $data = $request->validate(['name'=>'sometimes|required','unit'=>'sometimes|required','default_target'=>'sometimes|numeric|min:0.01','default_weight'=>'sometimes|numeric|min:0.01|max:100','category'=>'sometimes|nullable|string','frequency'=>'sometimes|nullable|string','is_active'=>'sometimes|boolean']);
        $kpi->update($data);
        \App\Models\AuditLog::create(['user_id' => $request->user()->id, 'action' => 'kpi.update', 'target_type' => 'Kpi', 'target_id' => $kpi->id, 'details' => $data]);
        return $kpi;
    }
    public function destroy(Request $request, Kpi $kpi) {
        abort_unless(in_array($request->user()->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa menghapus indikator.');
        abort_if($kpi->assignments()->exists(), 422, 'Indikator sudah dipakai pada penilaian, gunakan tombol Nonaktifkan.');
        \App\Models\AuditLog::create(['user_id' => $request->user()->id, 'action' => 'kpi.delete', 'target_type' => 'Kpi', 'target_id' => $kpi->id, 'details' => ['code' => $kpi->code, 'name' => $kpi->name]]);
        $kpi->delete();
        return response()->noContent();
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Period;
use Illuminate\Http\Request;

class PeriodController extends Controller
{
    public function index() { return Period::latest()->paginate(20); }
    public function store(Request $request) { abort_unless(in_array($request->user()->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa membuat periode.'); return Period::create($request->validate(['name'=>'required','type'=>'required|in:MONTHLY,QUARTERLY,ANNUAL','start_date'=>'required|date','end_date'=>'required|date|after_or_equal:start_date','deadline_input'=>'required|date','deadline_review'=>'required|date'])); }
    public function show(Period $period) { return $period->load('assignments.employee','assignments.kpi'); }
    public function update(Request $request, Period $period) { abort_unless(in_array($request->user()->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa mengubah periode.'); $period->update($request->validate(['name'=>'sometimes|required','status'=>'sometimes|in:DRAFT,ACTIVE,REVIEW,CLOSED','capping_percent'=>'sometimes|numeric|min:0|max:300'])); return $period; }
    public function destroy(Request $request, Period $period) {
        abort_unless(in_array($request->user()->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa menghapus periode.');
        abort_if($period->status !== 'DRAFT', 422, 'Hanya periode DRAFT yang bisa dihapus.');
        $period->delete();
        return response()->noContent();
    }
}

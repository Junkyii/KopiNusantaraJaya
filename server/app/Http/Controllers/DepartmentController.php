<?php

namespace App\Http\Controllers;

use App\Models\Department;
use Illuminate\Http\Request;

class DepartmentController extends Controller
{
    public function index() { return Department::withCount('employees')->orderBy('name')->get(); }
    public function store(Request $request) { $data = $request->validate(['name' => 'required', 'code' => 'required|unique:departments,code']); return Department::create($data); }
    public function update(Request $request, Department $department) { return $department->update($request->validate(['name' => 'sometimes|required', 'code' => 'sometimes|required'])); }
    public function destroy(Department $department) { abort_if($department->employees()->count(), 422, 'Divisi masih punya karyawan.'); $department->delete(); return response()->noContent(); }
}
